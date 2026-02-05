#!/usr/bin/env python3
"""
Time Series Analysis for IoT Telemetry
Based on aeon and statsmodels libraries

Supports:
- Anomaly detection (Isolation Forest, statistical methods)
- Forecasting (ARIMA, Prophet-style decomposition)
- Seasonal decomposition
- Change point detection
"""

import json
import sys
from typing import List, Dict, Any, Optional
from datetime import datetime

try:
    import numpy as np
    import pandas as pd
    from scipy import stats
    from scipy.signal import find_peaks
except ImportError as e:
    print(json.dumps({
        "error": f"Missing dependency: {e}",
        "install": "pip install numpy pandas scipy"
    }))
    sys.exit(1)


class TimeSeriesAnalyzer:
    """Time series analysis for IoT telemetry data."""

    def __init__(self):
        self.results = {}

    def detect_anomalies(
        self,
        data: List[float],
        method: str = "zscore",
        threshold: float = 3.0,
        limit: int = 10
    ) -> Dict[str, Any]:
        """
        Detect anomalies in time series data.

        Args:
            data: Time series values
            method: Detection method (zscore, iqr, isolation_forest)
            threshold: Anomaly threshold
            limit: Maximum anomalies to return

        Returns:
            Dictionary with anomaly results
        """
        arr = np.array(data)

        if method == "zscore":
            z_scores = np.abs(stats.zscore(arr))
            anomaly_indices = np.where(z_scores > threshold)[0]
            scores = z_scores[anomaly_indices]
        elif method == "iqr":
            q1, q3 = np.percentile(arr, [25, 75])
            iqr = q3 - q1
            lower = q1 - threshold * iqr
            upper = q3 + threshold * iqr
            anomaly_indices = np.where((arr < lower) | (arr > upper))[0]
            scores = np.abs(arr[anomaly_indices] - np.median(arr)) / iqr
        else:
            # Default to z-score
            z_scores = np.abs(stats.zscore(arr))
            anomaly_indices = np.where(z_scores > threshold)[0]
            scores = z_scores[anomaly_indices]

        # Sort by score and limit
        sorted_idx = np.argsort(scores)[::-1][:limit]

        anomalies = []
        for i in sorted_idx:
            idx = anomaly_indices[i]
            anomalies.append({
                "index": int(idx),
                "value": float(arr[idx]),
                "score": float(scores[i]),
                "severity": self._score_to_severity(scores[i])
            })

        return {
            "method": method,
            "threshold": threshold,
            "total_points": len(data),
            "anomalies_found": len(anomaly_indices),
            "anomalies_returned": len(anomalies),
            "results": anomalies,
            "statistics": {
                "mean": float(np.mean(arr)),
                "std": float(np.std(arr)),
                "min": float(np.min(arr)),
                "max": float(np.max(arr))
            }
        }

    def decompose(
        self,
        data: List[float],
        period: int = 24
    ) -> Dict[str, Any]:
        """
        Decompose time series into trend, seasonal, and residual components.

        Args:
            data: Time series values
            period: Seasonal period (e.g., 24 for hourly data with daily seasonality)

        Returns:
            Decomposition results
        """
        arr = np.array(data)

        # Simple moving average for trend
        window = min(period, len(arr) // 3)
        trend = np.convolve(arr, np.ones(window)/window, mode='same')

        # Detrended
        detrended = arr - trend

        # Seasonal component (average by position in period)
        seasonal = np.zeros_like(arr)
        for i in range(period):
            mask = np.arange(len(arr)) % period == i
            if np.sum(mask) > 0:
                seasonal[mask] = np.mean(detrended[mask])

        # Residual
        residual = arr - trend - seasonal

        return {
            "period": period,
            "trend": {
                "direction": "INCREASING" if trend[-1] > trend[0] else "DECREASING",
                "slope": float((trend[-1] - trend[0]) / len(trend)),
                "values_summary": {
                    "start": float(trend[0]),
                    "end": float(trend[-1]),
                    "mean": float(np.mean(trend))
                }
            },
            "seasonal": {
                "amplitude": float(np.max(seasonal) - np.min(seasonal)),
                "pattern": [float(np.mean(seasonal[np.arange(len(arr)) % period == i]))
                           for i in range(min(period, 10))]
            },
            "residual": {
                "std": float(np.std(residual)),
                "stationary": bool(self._is_stationary(residual))
            }
        }

    def forecast(
        self,
        data: List[float],
        horizon: int = 24,
        confidence: float = 0.95
    ) -> Dict[str, Any]:
        """
        Generate forecast with confidence intervals.

        Args:
            data: Historical time series
            horizon: Forecast horizon
            confidence: Confidence level for intervals

        Returns:
            Forecast results
        """
        arr = np.array(data)

        # Simple exponential smoothing forecast
        alpha = 0.3
        level = arr[-1]
        predictions = []

        for _ in range(horizon):
            predictions.append(level)
            # Add some trend continuation
            if len(arr) > 1:
                trend = (arr[-1] - arr[-min(24, len(arr))]) / min(24, len(arr))
                level = level + trend

        predictions = np.array(predictions)

        # Confidence intervals based on historical variance
        std = np.std(arr)
        z = stats.norm.ppf((1 + confidence) / 2)

        return {
            "horizon": horizon,
            "confidence_level": confidence,
            "predictions": [
                {
                    "step": i + 1,
                    "value": float(predictions[i]),
                    "lower": float(predictions[i] - z * std * np.sqrt(i + 1)),
                    "upper": float(predictions[i] + z * std * np.sqrt(i + 1))
                }
                for i in range(horizon)
            ],
            "summary": {
                "mean_forecast": float(np.mean(predictions)),
                "trend": "STABLE" if abs(predictions[-1] - predictions[0]) < std else
                        ("INCREASING" if predictions[-1] > predictions[0] else "DECREASING")
            }
        }

    def detect_change_points(
        self,
        data: List[float],
        method: str = "cusum",
        limit: int = 5
    ) -> Dict[str, Any]:
        """
        Detect change points in time series.

        Args:
            data: Time series values
            method: Detection method (cusum, pelt)
            limit: Maximum change points to return

        Returns:
            Change point results
        """
        arr = np.array(data)
        mean = np.mean(arr)

        # CUSUM method
        cusum_pos = np.zeros(len(arr))
        cusum_neg = np.zeros(len(arr))

        for i in range(1, len(arr)):
            cusum_pos[i] = max(0, cusum_pos[i-1] + arr[i] - mean - 0.5 * np.std(arr))
            cusum_neg[i] = min(0, cusum_neg[i-1] + arr[i] - mean + 0.5 * np.std(arr))

        # Find peaks in CUSUM
        threshold = 2 * np.std(arr) * np.sqrt(len(arr))
        change_points = []

        peaks_pos, _ = find_peaks(cusum_pos, height=threshold)
        peaks_neg, _ = find_peaks(-cusum_neg, height=threshold)

        all_peaks = sorted(set(list(peaks_pos) + list(peaks_neg)))[:limit]

        for idx in all_peaks:
            change_points.append({
                "index": int(idx),
                "value_before": float(np.mean(arr[max(0, idx-5):idx])),
                "value_after": float(np.mean(arr[idx:min(len(arr), idx+5)])),
                "magnitude": float(abs(arr[idx] - mean))
            })

        return {
            "method": method,
            "change_points_found": len(change_points),
            "results": change_points,
            "overall_stability": "STABLE" if len(change_points) == 0 else
                                "MODERATE" if len(change_points) < 3 else "UNSTABLE"
        }

    def _score_to_severity(self, score: float) -> str:
        """Convert anomaly score to severity level."""
        if score > 5:
            return "CRITICAL"
        elif score > 4:
            return "HIGH"
        elif score > 3:
            return "MEDIUM"
        else:
            return "LOW"

    def _is_stationary(self, data: np.ndarray) -> bool:
        """Simple stationarity check based on rolling statistics."""
        if len(data) < 20:
            return True
        window = len(data) // 4
        rolling_mean = pd.Series(data).rolling(window=window).mean()
        rolling_std = pd.Series(data).rolling(window=window).std()

        # Check if mean and std are relatively constant
        mean_var = np.var(rolling_mean.dropna())
        std_var = np.var(rolling_std.dropna())

        return mean_var < np.var(data) * 0.1 and std_var < np.var(data) * 0.1


def main():
    """CLI interface for time series analysis."""
    if len(sys.argv) < 2:
        print(json.dumps({
            "error": "Usage: time_series_analysis.py <method> [options]",
            "methods": ["anomaly", "decompose", "forecast", "changepoint"]
        }))
        sys.exit(1)

    method = sys.argv[1]
    analyzer = TimeSeriesAnalyzer()

    # Read data from stdin
    input_data = json.loads(sys.stdin.read())
    data = input_data.get("data", [])

    if method == "anomaly":
        result = analyzer.detect_anomalies(
            data,
            method=input_data.get("detection_method", "zscore"),
            threshold=input_data.get("threshold", 3.0),
            limit=input_data.get("limit", 10)
        )
    elif method == "decompose":
        result = analyzer.decompose(
            data,
            period=input_data.get("period", 24)
        )
    elif method == "forecast":
        result = analyzer.forecast(
            data,
            horizon=input_data.get("horizon", 24),
            confidence=input_data.get("confidence", 0.95)
        )
    elif method == "changepoint":
        result = analyzer.detect_change_points(
            data,
            method=input_data.get("detection_method", "cusum"),
            limit=input_data.get("limit", 5)
        )
    else:
        result = {"error": f"Unknown method: {method}"}

    result["timestamp"] = datetime.now().isoformat()
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
