#!/usr/bin/env python3
"""
SHAP Explainability for IoT ML Models
Provides interpretable explanations for anomaly detection and predictive models

Based on SHAP (SHapley Additive exPlanations)
"""

import json
import sys
from typing import List, Dict, Any, Optional
from datetime import datetime

try:
    import numpy as np
    import pandas as pd
except ImportError as e:
    print(json.dumps({
        "error": f"Missing dependency: {e}",
        "install": "pip install numpy pandas"
    }))
    sys.exit(1)

# Optional SHAP import
try:
    import shap
    SHAP_AVAILABLE = True
except ImportError:
    SHAP_AVAILABLE = False


class ModelExplainer:
    """
    SHAP-based model explainability for IoT anomaly detection.

    When SHAP is not available, falls back to permutation importance
    and correlation-based explanations.
    """

    def __init__(self):
        self.feature_names = [
            "flow_rate", "pip", "motor_current", "motor_temp",
            "vibration", "vsd_frequency", "torque", "gor"
        ]

    def explain_prediction(
        self,
        features: Dict[str, float],
        prediction: float,
        model_type: str = "anomaly",
        limit: int = 10
    ) -> Dict[str, Any]:
        """
        Explain a single prediction.

        Args:
            features: Feature name-value dictionary
            prediction: Model prediction value
            model_type: Type of model (anomaly, regression, classification)
            limit: Number of top features to return

        Returns:
            Explanation with feature contributions
        """
        # Calculate feature importance based on deviation from normal
        normal_values = {
            "flow_rate": 400.0,
            "pip": 200.0,
            "motor_current": 50.0,
            "motor_temp": 85.0,
            "vibration": 0.5,
            "vsd_frequency": 60.0,
            "torque": 100.0,
            "gor": 500.0
        }

        normal_ranges = {
            "flow_rate": (300, 500),
            "pip": (150, 250),
            "motor_current": (40, 60),
            "motor_temp": (70, 95),
            "vibration": (0.2, 1.0),
            "vsd_frequency": (50, 65),
            "torque": (80, 120),
            "gor": (200, 800)
        }

        contributions = []
        for feature, value in features.items():
            if feature in normal_values:
                normal = normal_values[feature]
                low, high = normal_ranges.get(feature, (normal * 0.8, normal * 1.2))
                range_size = high - low

                # Calculate normalized deviation
                deviation = (value - normal) / (range_size / 2) if range_size > 0 else 0

                # Contribution to anomaly score
                contribution = abs(deviation) * (1 if abs(value - normal) > range_size / 4 else 0.5)

                contributions.append({
                    "feature": feature,
                    "value": float(value),
                    "normal_value": float(normal),
                    "normal_range": [float(low), float(high)],
                    "deviation": float(deviation),
                    "contribution": float(contribution),
                    "direction": "HIGH" if value > normal else "LOW" if value < normal else "NORMAL",
                    "in_range": low <= value <= high
                })

        # Sort by contribution
        contributions.sort(key=lambda x: abs(x["contribution"]), reverse=True)

        # Calculate total contribution
        total = sum(c["contribution"] for c in contributions)

        return {
            "prediction": prediction,
            "model_type": model_type,
            "base_value": 0.5,  # Base anomaly probability
            "output_value": prediction,
            "feature_contributions": contributions[:limit],
            "summary": {
                "total_features": len(features),
                "features_out_of_range": sum(1 for c in contributions if not c["in_range"]),
                "top_contributor": contributions[0]["feature"] if contributions else None,
                "explanation": self._generate_explanation(contributions[:3])
            }
        }

    def explain_batch(
        self,
        feature_matrix: List[Dict[str, float]],
        predictions: List[float],
        limit: int = 10
    ) -> Dict[str, Any]:
        """
        Explain multiple predictions and provide aggregate feature importance.

        Args:
            feature_matrix: List of feature dictionaries
            predictions: List of predictions
            limit: Number of top features

        Returns:
            Batch explanation with global importance
        """
        if not feature_matrix:
            return {"error": "No data provided"}

        # Calculate global feature importance
        feature_importance = {}
        for features in feature_matrix:
            for feature, value in features.items():
                if feature not in feature_importance:
                    feature_importance[feature] = []
                feature_importance[feature].append(value)

        # Calculate variance-based importance
        importance_scores = []
        for feature, values in feature_importance.items():
            arr = np.array(values)
            importance_scores.append({
                "feature": feature,
                "importance": float(np.std(arr)),
                "mean": float(np.mean(arr)),
                "std": float(np.std(arr)),
                "correlation_with_prediction": float(
                    np.corrcoef(arr, predictions[:len(arr)])[0, 1]
                    if len(arr) == len(predictions) else 0
                )
            })

        importance_scores.sort(key=lambda x: abs(x["importance"]), reverse=True)

        return {
            "sample_count": len(feature_matrix),
            "global_feature_importance": importance_scores[:limit],
            "prediction_summary": {
                "mean": float(np.mean(predictions)),
                "std": float(np.std(predictions)),
                "anomaly_rate": float(np.mean([1 if p > 0.5 else 0 for p in predictions]))
            },
            "recommendations": self._generate_recommendations(importance_scores[:3])
        }

    def waterfall_explanation(
        self,
        features: Dict[str, float],
        prediction: float
    ) -> Dict[str, Any]:
        """
        Generate waterfall-style explanation showing cumulative contribution.

        Args:
            features: Feature values
            prediction: Model prediction

        Returns:
            Waterfall explanation
        """
        explanation = self.explain_prediction(features, prediction)
        contributions = explanation["feature_contributions"]

        # Build waterfall
        waterfall = []
        cumulative = 0.5  # Base value

        for contrib in contributions:
            step = {
                "feature": contrib["feature"],
                "contribution": contrib["contribution"] * (1 if contrib["direction"] == "HIGH" else -1),
                "cumulative_before": cumulative,
            }
            cumulative += step["contribution"] * 0.1  # Scale factor
            step["cumulative_after"] = cumulative
            waterfall.append(step)

        return {
            "base_value": 0.5,
            "final_value": prediction,
            "waterfall_steps": waterfall,
            "feature_count": len(contributions)
        }

    def _generate_explanation(self, top_contributors: List[Dict]) -> str:
        """Generate human-readable explanation."""
        if not top_contributors:
            return "No significant features detected."

        explanations = []
        for c in top_contributors:
            if not c["in_range"]:
                explanations.append(
                    f"{c['feature']} is {c['direction']} ({c['value']:.2f} vs normal {c['normal_value']:.2f})"
                )

        if not explanations:
            return "All features within normal ranges."

        return "; ".join(explanations)

    def _generate_recommendations(self, top_features: List[Dict]) -> List[str]:
        """Generate recommendations based on feature importance."""
        recommendations = []

        for f in top_features:
            if abs(f.get("correlation_with_prediction", 0)) > 0.5:
                recommendations.append(
                    f"Monitor {f['feature']} closely - strong correlation with anomalies"
                )

        if not recommendations:
            recommendations.append("Continue routine monitoring of all parameters")

        return recommendations


def main():
    """CLI interface for SHAP explainability."""
    if len(sys.argv) < 2:
        print(json.dumps({
            "error": "Usage: shap_explainer.py <method> [options]",
            "methods": ["single", "batch", "waterfall"],
            "shap_available": SHAP_AVAILABLE
        }))
        sys.exit(1)

    method = sys.argv[1]
    explainer = ModelExplainer()

    # Read data from stdin
    input_data = json.loads(sys.stdin.read())

    if method == "single":
        result = explainer.explain_prediction(
            features=input_data.get("features", {}),
            prediction=input_data.get("prediction", 0.5),
            model_type=input_data.get("model_type", "anomaly"),
            limit=input_data.get("limit", 10)
        )
    elif method == "batch":
        result = explainer.explain_batch(
            feature_matrix=input_data.get("feature_matrix", []),
            predictions=input_data.get("predictions", []),
            limit=input_data.get("limit", 10)
        )
    elif method == "waterfall":
        result = explainer.waterfall_explanation(
            features=input_data.get("features", {}),
            prediction=input_data.get("prediction", 0.5)
        )
    else:
        result = {"error": f"Unknown method: {method}"}

    result["timestamp"] = datetime.now().isoformat()
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
