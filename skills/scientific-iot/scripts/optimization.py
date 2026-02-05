#!/usr/bin/env python3
"""
Multi-objective Optimization for ESP Pump Operations
Based on PyMOO concepts

Provides:
- Pump parameter optimization
- Energy efficiency optimization
- Production vs cost trade-offs
- Constraint handling
"""

import json
import sys
from typing import List, Dict, Any, Optional, Tuple
from datetime import datetime

try:
    import numpy as np
    from scipy.optimize import minimize, differential_evolution
except ImportError as e:
    print(json.dumps({
        "error": f"Missing dependency: {e}",
        "install": "pip install numpy scipy"
    }))
    sys.exit(1)


class PumpOptimizer:
    """
    Multi-objective optimization for ESP pump operations.
    """

    def __init__(self):
        # Default pump parameters
        self.default_bounds = {
            "vsd_frequency": (35, 65),  # Hz
            "flow_rate": (200, 600),    # BPD
            "pip": (100, 300),          # PSI
            "motor_current": (30, 80)   # Amps
        }

        # Efficiency curves (simplified)
        self.optimal_frequency = 55.0
        self.max_efficiency = 0.75

    def optimize_single_pump(
        self,
        current_params: Dict[str, float],
        objective: str = "efficiency",
        constraints: Optional[Dict] = None,
        bounds: Optional[Dict] = None
    ) -> Dict[str, Any]:
        """
        Optimize single pump parameters for given objective.

        Args:
            current_params: Current operating parameters
            objective: Optimization objective (efficiency, production, cost)
            constraints: Operating constraints
            bounds: Parameter bounds

        Returns:
            Optimized parameters and metrics
        """
        bounds = bounds or self.default_bounds

        # Define objective function
        if objective == "efficiency":
            def obj_func(x):
                return -self._efficiency_function(x, bounds)
        elif objective == "production":
            def obj_func(x):
                return -self._production_function(x, bounds)
        elif objective == "cost":
            def obj_func(x):
                return self._cost_function(x, bounds)
        else:
            return {"error": f"Unknown objective: {objective}"}

        # Parameter order: vsd_frequency, flow_rate, pip
        x0 = [
            current_params.get("vsd_frequency", 55),
            current_params.get("flow_rate", 400),
            current_params.get("pip", 200)
        ]

        param_bounds = [
            bounds.get("vsd_frequency", (35, 65)),
            bounds.get("flow_rate", (200, 600)),
            bounds.get("pip", (100, 300))
        ]

        # Constraint functions
        constraint_funcs = []
        if constraints:
            if "max_current" in constraints:
                constraint_funcs.append({
                    'type': 'ineq',
                    'fun': lambda x: constraints["max_current"] - self._estimate_current(x)
                })
            if "min_flow" in constraints:
                constraint_funcs.append({
                    'type': 'ineq',
                    'fun': lambda x: x[1] - constraints["min_flow"]
                })

        # Run optimization
        result = minimize(
            obj_func,
            x0,
            method='SLSQP',
            bounds=param_bounds,
            constraints=constraint_funcs if constraint_funcs else None
        )

        optimal_params = {
            "vsd_frequency": float(result.x[0]),
            "flow_rate": float(result.x[1]),
            "pip": float(result.x[2])
        }

        # Calculate metrics at optimal point
        optimal_efficiency = self._efficiency_function(result.x, bounds)
        optimal_production = self._production_function(result.x, bounds)
        optimal_cost = self._cost_function(result.x, bounds)

        # Compare with current
        current_x = [
            current_params.get("vsd_frequency", 55),
            current_params.get("flow_rate", 400),
            current_params.get("pip", 200)
        ]
        current_efficiency = self._efficiency_function(current_x, bounds)
        current_production = self._production_function(current_x, bounds)
        current_cost = self._cost_function(current_x, bounds)

        return {
            "objective": objective,
            "optimization_success": result.success,
            "current_parameters": current_params,
            "optimal_parameters": optimal_params,
            "improvements": {
                "efficiency": {
                    "current": float(current_efficiency),
                    "optimal": float(optimal_efficiency),
                    "improvement_pct": float((optimal_efficiency - current_efficiency) / current_efficiency * 100)
                    if current_efficiency > 0 else 0
                },
                "production": {
                    "current": float(current_production),
                    "optimal": float(optimal_production),
                    "improvement_pct": float((optimal_production - current_production) / current_production * 100)
                    if current_production > 0 else 0
                },
                "cost": {
                    "current": float(current_cost),
                    "optimal": float(optimal_cost),
                    "reduction_pct": float((current_cost - optimal_cost) / current_cost * 100)
                    if current_cost > 0 else 0
                }
            },
            "recommendations": self._generate_recommendations(current_params, optimal_params)
        }

    def pareto_optimization(
        self,
        current_params: Dict[str, float],
        objectives: List[str] = ["efficiency", "production"],
        n_points: int = 20,
        bounds: Optional[Dict] = None
    ) -> Dict[str, Any]:
        """
        Multi-objective Pareto optimization.

        Args:
            current_params: Current parameters
            objectives: List of objectives to optimize
            n_points: Number of Pareto points
            bounds: Parameter bounds

        Returns:
            Pareto front and trade-off analysis
        """
        bounds = bounds or self.default_bounds

        # Generate Pareto front using weighted sum approach
        pareto_points = []
        weights = np.linspace(0, 1, n_points)

        param_bounds = [
            bounds.get("vsd_frequency", (35, 65)),
            bounds.get("flow_rate", (200, 600)),
            bounds.get("pip", (100, 300))
        ]

        for w in weights:
            def combined_obj(x):
                obj1 = -self._efficiency_function(x, bounds)
                obj2 = -self._production_function(x, bounds)
                return w * obj1 + (1 - w) * obj2

            x0 = [55, 400, 200]
            result = minimize(combined_obj, x0, method='SLSQP', bounds=param_bounds)

            if result.success:
                efficiency = self._efficiency_function(result.x, bounds)
                production = self._production_function(result.x, bounds)
                cost = self._cost_function(result.x, bounds)

                pareto_points.append({
                    "weight": float(w),
                    "parameters": {
                        "vsd_frequency": float(result.x[0]),
                        "flow_rate": float(result.x[1]),
                        "pip": float(result.x[2])
                    },
                    "objectives": {
                        "efficiency": float(efficiency),
                        "production": float(production),
                        "cost": float(cost)
                    }
                })

        # Find knee point (best trade-off)
        knee_idx = self._find_knee_point(pareto_points, objectives)

        return {
            "objectives": objectives,
            "pareto_front": pareto_points,
            "knee_point": pareto_points[knee_idx] if knee_idx is not None else None,
            "trade_off_analysis": {
                "efficiency_production_correlation": self._calculate_correlation(
                    pareto_points, "efficiency", "production"
                ),
                "marginal_rates": self._calculate_marginal_rates(pareto_points, objectives)
            },
            "recommendation": f"Optimal trade-off at weight={pareto_points[knee_idx]['weight']:.2f}"
            if knee_idx is not None else "Could not determine optimal trade-off"
        }

    def sensitivity_analysis(
        self,
        base_params: Dict[str, float],
        parameter: str = "vsd_frequency",
        variation_pct: float = 20.0,
        n_points: int = 11
    ) -> Dict[str, Any]:
        """
        Analyze sensitivity of objectives to parameter changes.

        Args:
            base_params: Base operating parameters
            parameter: Parameter to vary
            variation_pct: Percentage variation range
            n_points: Number of evaluation points

        Returns:
            Sensitivity analysis results
        """
        bounds = self.default_bounds

        base_value = base_params.get(parameter, 50)
        variation = base_value * variation_pct / 100

        param_values = np.linspace(
            max(bounds.get(parameter, (0, 100))[0], base_value - variation),
            min(bounds.get(parameter, (0, 100))[1], base_value + variation),
            n_points
        )

        results = []
        for val in param_values:
            test_params = base_params.copy()
            test_params[parameter] = val

            x = [
                test_params.get("vsd_frequency", 55),
                test_params.get("flow_rate", 400),
                test_params.get("pip", 200)
            ]

            results.append({
                parameter: float(val),
                "efficiency": float(self._efficiency_function(x, bounds)),
                "production": float(self._production_function(x, bounds)),
                "cost": float(self._cost_function(x, bounds))
            })

        # Calculate sensitivities (derivatives)
        df_efficiency = np.gradient(
            [r["efficiency"] for r in results],
            param_values
        )
        df_production = np.gradient(
            [r["production"] for r in results],
            param_values
        )

        return {
            "parameter": parameter,
            "base_value": float(base_value),
            "variation_pct": variation_pct,
            "sensitivity_curve": results,
            "sensitivities": {
                "efficiency": {
                    "mean_sensitivity": float(np.mean(np.abs(df_efficiency))),
                    "max_sensitivity": float(np.max(np.abs(df_efficiency))),
                    "optimal_value": float(param_values[np.argmax([r["efficiency"] for r in results])])
                },
                "production": {
                    "mean_sensitivity": float(np.mean(np.abs(df_production))),
                    "max_sensitivity": float(np.max(np.abs(df_production))),
                    "optimal_value": float(param_values[np.argmax([r["production"] for r in results])])
                }
            },
            "recommendations": self._sensitivity_recommendations(
                parameter, df_efficiency, df_production, param_values
            )
        }

    def fleet_optimization(
        self,
        pumps: List[Dict[str, Any]],
        total_production_target: float,
        max_total_power: Optional[float] = None
    ) -> Dict[str, Any]:
        """
        Optimize across multiple pumps to meet production target.

        Args:
            pumps: List of pump data with current params and capabilities
            total_production_target: Required total production (BPD)
            max_total_power: Maximum total power consumption (kW)

        Returns:
            Fleet-wide optimization results
        """
        n_pumps = len(pumps)
        if n_pumps == 0:
            return {"error": "No pumps provided"}

        bounds = self.default_bounds

        # Optimize each pump individually first
        individual_results = []
        for i, pump in enumerate(pumps):
            params = pump.get("parameters", {})
            result = self.optimize_single_pump(
                params,
                objective="efficiency",
                bounds=pump.get("bounds", bounds)
            )
            individual_results.append({
                "pump_id": pump.get("id", f"pump_{i}"),
                "optimal_params": result["optimal_parameters"],
                "efficiency": result["improvements"]["efficiency"]["optimal"],
                "production": result["improvements"]["production"]["optimal"],
                "cost": result["improvements"]["cost"]["optimal"]
            })

        # Calculate total potential production
        total_potential = sum(r["production"] for r in individual_results)

        # Allocate production across pumps
        if total_potential < total_production_target:
            allocation_strategy = "MAX_PRODUCTION"
            allocations = individual_results
        else:
            allocation_strategy = "EFFICIENCY_WEIGHTED"
            # Weight by efficiency
            total_efficiency = sum(r["efficiency"] for r in individual_results)
            allocations = []
            for r in individual_results:
                share = r["efficiency"] / total_efficiency if total_efficiency > 0 else 1/n_pumps
                target = total_production_target * share
                allocations.append({
                    **r,
                    "allocated_production": float(target)
                })

        # Summary metrics
        total_allocated = sum(a.get("allocated_production", a["production"]) for a in allocations)
        avg_efficiency = np.mean([a["efficiency"] for a in allocations])
        total_cost = sum(a["cost"] for a in allocations)

        return {
            "fleet_size": n_pumps,
            "production_target": total_production_target,
            "allocation_strategy": allocation_strategy,
            "pump_allocations": allocations,
            "fleet_summary": {
                "total_production": float(total_allocated),
                "target_achievement_pct": float(total_allocated / total_production_target * 100)
                if total_production_target > 0 else 0,
                "average_efficiency": float(avg_efficiency),
                "total_cost": float(total_cost)
            },
            "recommendations": [
                f"Production target: {total_production_target} BPD",
                f"Expected production: {total_allocated:.0f} BPD",
                f"Average fleet efficiency: {avg_efficiency:.1%}"
            ]
        }

    def _efficiency_function(self, x: List[float], bounds: Dict) -> float:
        """Calculate efficiency from parameters."""
        vsd_freq, flow_rate, pip = x

        # Efficiency curve based on VSD frequency
        freq_efficiency = 1 - 0.01 * (vsd_freq - self.optimal_frequency) ** 2

        # Flow efficiency (optimal around 400 BPD)
        flow_efficiency = 1 - 0.0001 * (flow_rate - 400) ** 2

        # PIP efficiency (higher PIP = higher efficiency)
        pip_efficiency = min(1.0, pip / 250)

        return self.max_efficiency * freq_efficiency * flow_efficiency * pip_efficiency

    def _production_function(self, x: List[float], bounds: Dict) -> float:
        """Calculate production from parameters."""
        vsd_freq, flow_rate, pip = x

        # Production proportional to flow rate and frequency
        base_production = flow_rate * (vsd_freq / 60)

        # PIP effect on production
        pip_factor = min(1.2, max(0.8, pip / 200))

        return base_production * pip_factor

    def _cost_function(self, x: List[float], bounds: Dict) -> float:
        """Calculate operating cost from parameters."""
        vsd_freq, flow_rate, pip = x

        # Power consumption (kW)
        power = 0.5 * vsd_freq * (flow_rate / 400) * (pip / 200)

        # Energy cost ($0.10/kWh)
        energy_cost = power * 0.10 * 24  # Daily cost

        # Wear cost (higher frequency = more wear)
        wear_cost = (vsd_freq / 60) ** 2 * 10

        return energy_cost + wear_cost

    def _estimate_current(self, x: List[float]) -> float:
        """Estimate motor current from parameters."""
        vsd_freq, flow_rate, pip = x
        return 40 * (vsd_freq / 60) * (flow_rate / 400) * (pip / 200)

    def _find_knee_point(
        self,
        pareto_points: List[Dict],
        objectives: List[str]
    ) -> Optional[int]:
        """Find knee point on Pareto front."""
        if len(pareto_points) < 3:
            return 0

        # Use maximum curvature method
        obj1 = [p["objectives"][objectives[0]] for p in pareto_points]
        obj2 = [p["objectives"][objectives[1]] for p in pareto_points]

        # Normalize
        obj1_norm = (np.array(obj1) - min(obj1)) / (max(obj1) - min(obj1) + 1e-10)
        obj2_norm = (np.array(obj2) - min(obj2)) / (max(obj2) - min(obj2) + 1e-10)

        # Calculate curvature
        curvature = []
        for i in range(1, len(pareto_points) - 1):
            dx1 = obj1_norm[i] - obj1_norm[i-1]
            dx2 = obj1_norm[i+1] - obj1_norm[i]
            dy1 = obj2_norm[i] - obj2_norm[i-1]
            dy2 = obj2_norm[i+1] - obj2_norm[i]

            # Angle change
            angle = np.abs(np.arctan2(dy2, dx2) - np.arctan2(dy1, dx1))
            curvature.append(angle)

        if curvature:
            return np.argmax(curvature) + 1
        return len(pareto_points) // 2

    def _calculate_correlation(
        self,
        pareto_points: List[Dict],
        obj1: str,
        obj2: str
    ) -> float:
        """Calculate correlation between objectives."""
        v1 = [p["objectives"][obj1] for p in pareto_points]
        v2 = [p["objectives"][obj2] for p in pareto_points]
        return float(np.corrcoef(v1, v2)[0, 1])

    def _calculate_marginal_rates(
        self,
        pareto_points: List[Dict],
        objectives: List[str]
    ) -> Dict[str, float]:
        """Calculate marginal rates of substitution."""
        if len(pareto_points) < 2 or len(objectives) < 2:
            return {}

        obj1 = [p["objectives"][objectives[0]] for p in pareto_points]
        obj2 = [p["objectives"][objectives[1]] for p in pareto_points]

        rates = np.diff(obj2) / (np.diff(obj1) + 1e-10)

        return {
            "mean_marginal_rate": float(np.mean(np.abs(rates))),
            "min_marginal_rate": float(np.min(np.abs(rates))),
            "max_marginal_rate": float(np.max(np.abs(rates)))
        }

    def _generate_recommendations(
        self,
        current: Dict[str, float],
        optimal: Dict[str, float]
    ) -> List[str]:
        """Generate recommendations based on optimization results."""
        recs = []

        freq_diff = optimal.get("vsd_frequency", 55) - current.get("vsd_frequency", 55)
        if abs(freq_diff) > 2:
            direction = "Increase" if freq_diff > 0 else "Decrease"
            recs.append(f"{direction} VSD frequency by {abs(freq_diff):.1f} Hz")

        flow_diff = optimal.get("flow_rate", 400) - current.get("flow_rate", 400)
        if abs(flow_diff) > 20:
            direction = "Increase" if flow_diff > 0 else "Decrease"
            recs.append(f"{direction} flow rate target by {abs(flow_diff):.0f} BPD")

        pip_diff = optimal.get("pip", 200) - current.get("pip", 200)
        if abs(pip_diff) > 10:
            direction = "Increase" if pip_diff > 0 else "Decrease"
            recs.append(f"{direction} PIP setpoint by {abs(pip_diff):.0f} PSI")

        return recs if recs else ["Current parameters are near optimal"]

    def _sensitivity_recommendations(
        self,
        parameter: str,
        df_eff: np.ndarray,
        df_prod: np.ndarray,
        values: np.ndarray
    ) -> List[str]:
        """Generate sensitivity-based recommendations."""
        recs = []

        # High sensitivity region
        max_eff_idx = np.argmax(np.abs(df_eff))
        max_prod_idx = np.argmax(np.abs(df_prod))

        recs.append(f"Highest efficiency sensitivity at {parameter}={values[max_eff_idx]:.1f}")
        recs.append(f"Highest production sensitivity at {parameter}={values[max_prod_idx]:.1f}")

        # Operating recommendation
        opt_eff_val = values[np.argmax(df_eff < 0) if np.any(df_eff < 0) else -1]
        recs.append(f"For maximum efficiency, operate near {parameter}={opt_eff_val:.1f}")

        return recs


def main():
    """CLI interface for optimization."""
    if len(sys.argv) < 2:
        print(json.dumps({
            "error": "Usage: optimization.py <method> [options]",
            "methods": ["single", "pareto", "sensitivity", "fleet"]
        }))
        sys.exit(1)

    method = sys.argv[1]
    optimizer = PumpOptimizer()

    # Read data from stdin
    input_data = json.loads(sys.stdin.read())

    if method == "single":
        result = optimizer.optimize_single_pump(
            current_params=input_data.get("parameters", {}),
            objective=input_data.get("objective", "efficiency"),
            constraints=input_data.get("constraints"),
            bounds=input_data.get("bounds")
        )
    elif method == "pareto":
        result = optimizer.pareto_optimization(
            current_params=input_data.get("parameters", {}),
            objectives=input_data.get("objectives", ["efficiency", "production"]),
            n_points=input_data.get("n_points", 20),
            bounds=input_data.get("bounds")
        )
    elif method == "sensitivity":
        result = optimizer.sensitivity_analysis(
            base_params=input_data.get("parameters", {}),
            parameter=input_data.get("parameter", "vsd_frequency"),
            variation_pct=input_data.get("variation_pct", 20.0),
            n_points=input_data.get("n_points", 11)
        )
    elif method == "fleet":
        result = optimizer.fleet_optimization(
            pumps=input_data.get("pumps", []),
            total_production_target=input_data.get("production_target", 1000),
            max_total_power=input_data.get("max_power")
        )
    else:
        result = {"error": f"Unknown method: {method}"}

    result["timestamp"] = datetime.now().isoformat()
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
