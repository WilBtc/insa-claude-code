# Scientific IoT Skills for INSA Alkhorayef Platform

**Version**: 1.0.0
**Purpose**: Scientific computing skills optimized for Industrial IoT telemetry analysis
**Target**: ESP (Electric Submersible Pump) diagnostics and predictive maintenance

## Overview

This skill bundle provides Claude with scientific computing capabilities specifically tailored for the INSA IoT Alkhorayef platform. These skills enable advanced analytics, time-series analysis, machine learning interpretability, and simulation capabilities.

## Skills Included

### 1. Time Series Analysis (aeon)
- Telemetry pattern recognition
- Seasonal decomposition
- Change point detection
- Anomaly detection in time series

### 2. Bayesian Modeling (PyMC)
- Uncertainty quantification
- Probabilistic predictions
- Bayesian parameter estimation
- Credible intervals for diagnostics

### 3. ML Interpretability (SHAP)
- Explain anomaly detection decisions
- Feature importance for diagnostics
- Model debugging
- Regulatory compliance reporting

### 4. Survival Analysis (scikit-survival)
- Remaining Useful Life (RUL) estimation
- Failure probability curves
- Hazard rate analysis
- Maintenance scheduling optimization

### 5. Signal Processing (scipy-signal)
- Vibration analysis
- FFT for frequency domain
- Filter design
- Peak detection

### 6. Multi-objective Optimization (PyMOO)
- Pump parameter optimization
- Energy efficiency vs production trade-offs
- Pareto frontier analysis
- Constraint handling

### 7. Discrete Event Simulation (SimPy)
- Pump behavior simulation
- Maintenance scenario modeling
- What-if analysis
- Training data generation

### 8. Statistical Modeling (statsmodels)
- Regression analysis
- ARIMA forecasting
- Hypothesis testing
- Statistical process control

### 9. Graph Analysis (NetworkX)
- Equipment relationship mapping
- Failure propagation analysis
- Dependency graphs
- Root cause tracing

### 10. Large-scale Data Processing (Polars)
- Fast DataFrame operations
- Lazy evaluation for big data
- Memory-efficient processing
- Historical telemetry analysis

## Usage Examples

### Time Series Anomaly Detection
```python
from aeon.anomaly_detection import IsolationForest
from aeon.transformations import TSFreshFeatureExtractor

# Extract features from telemetry
extractor = TSFreshFeatureExtractor()
features = extractor.fit_transform(telemetry_data)

# Detect anomalies
detector = IsolationForest()
anomalies = detector.fit_predict(features)
```

### Bayesian Pump Health Estimation
```python
import pymc as pm

with pm.Model() as pump_health_model:
    # Prior for degradation rate
    degradation_rate = pm.Normal('degradation', mu=0.01, sigma=0.005)

    # Likelihood based on telemetry
    health = pm.Normal('health',
                       mu=100 - degradation_rate * days_in_service,
                       sigma=5,
                       observed=efficiency_readings)

    # Posterior sampling
    trace = pm.sample(1000)
```

### SHAP Explainability
```python
import shap

# Explain anomaly detection model
explainer = shap.TreeExplainer(anomaly_model)
shap_values = explainer.shap_values(telemetry_features)

# Which features caused this anomaly?
shap.waterfall_plot(shap_values[anomaly_index])
```

### Remaining Useful Life
```python
from sksurv.ensemble import RandomSurvivalForest
from sksurv.util import Surv

# Prepare survival data
y = Surv.from_dataframe('failure', 'time_to_failure', equipment_data)

# Train RUL model
rsf = RandomSurvivalForest(n_estimators=100)
rsf.fit(X_train, y_train)

# Predict survival function for active pumps
survival_funcs = rsf.predict_survival_function(X_active)
```

## Integration with INSA Platform

### API Integration Points
- `/api/v1/ml/analyze` - Enhanced with scientific analysis
- `/api/v1/analytics/anomalies` - SHAP explanations
- `/api/v1/ml/predictions` - Bayesian uncertainty bounds

### Database Integration
- TimescaleDB continuous aggregates for feature engineering
- Redis caching for model predictions
- PostgreSQL for analysis results

### Real-time Pipeline
```
Telemetry → Feature Extraction → Model Inference → Explanation → Alert
    ↓              ↓                   ↓               ↓          ↓
 TimescaleDB   aeon/scipy         sklearn/PyMC      SHAP      WebSocket
```

## Requirements

```txt
# Core Scientific Stack
numpy>=1.26.0
scipy>=1.11.0
pandas>=2.1.0

# Time Series
aeon>=0.7.0
statsmodels>=0.14.0

# Machine Learning
scikit-learn>=1.5.0
scikit-survival>=0.22.0
shap>=0.44.0

# Bayesian
pymc>=5.10.0
arviz>=0.17.0

# Optimization
pymoo>=0.6.0

# Simulation
simpy>=4.1.0

# Graph Analysis
networkx>=3.2.0

# Data Processing
polars>=0.20.0

# Signal Processing (included in scipy)
```

## Context Optimization

All skills follow the progressive disclosure pattern:

1. **Summary** (100-500 tokens): Key metrics, anomaly count, top features
2. **Details** (1-5k tokens): Full analysis with visualizations
3. **Raw Data** (on request): Complete results for export

## Best Practices

1. **Start with Summary**: Always request summary first
2. **Cache Results**: Use Redis for repeated analysis
3. **Batch Processing**: Group similar analyses
4. **Incremental Updates**: Use continuous aggregates
5. **Explain Decisions**: Always provide SHAP values for anomalies

---

**Maintained by**: INSA Automation Corp
**Source**: Adapted from K-Dense-AI/claude-scientific-skills
**License**: Internal Use
