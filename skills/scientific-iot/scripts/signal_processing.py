#!/usr/bin/env python3
"""
Signal Processing for IoT Vibration Analysis
Based on scipy.signal

Provides:
- FFT frequency analysis
- Peak detection
- Filter design and application
- Bearing fault detection
- Imbalance/misalignment detection
"""

import json
import sys
from typing import List, Dict, Any, Optional
from datetime import datetime

try:
    import numpy as np
    from scipy import signal
    from scipy.fft import fft, fftfreq
except ImportError as e:
    print(json.dumps({
        "error": f"Missing dependency: {e}",
        "install": "pip install numpy scipy"
    }))
    sys.exit(1)


class SignalAnalyzer:
    """
    Signal processing for industrial vibration analysis.
    """

    def __init__(self):
        # ESP pump typical frequencies
        self.motor_frequency = 60.0  # Hz (3600 RPM / 60)
        self.pump_frequency = 60.0  # Synchronous with motor
        self.blade_pass_frequency = 360.0  # 6 blades * 60 Hz

    def fft_analysis(
        self,
        signal_data: List[float],
        sample_rate: float = 1000.0,
        limit: int = 20
    ) -> Dict[str, Any]:
        """
        Perform FFT frequency analysis on vibration signal.

        Args:
            signal_data: Time-domain signal samples
            sample_rate: Sampling frequency (Hz)
            limit: Number of peaks to return

        Returns:
            Frequency analysis results
        """
        data = np.array(signal_data)
        n = len(data)

        # Apply Hanning window
        windowed = data * np.hanning(n)

        # Compute FFT
        yf = fft(windowed)
        xf = fftfreq(n, 1 / sample_rate)

        # Get positive frequencies
        positive_mask = xf >= 0
        frequencies = xf[positive_mask]
        magnitudes = 2.0 / n * np.abs(yf[positive_mask])

        # Find peaks
        peaks_idx, peak_props = signal.find_peaks(
            magnitudes,
            height=np.max(magnitudes) * 0.1,
            distance=5
        )

        # Sort by magnitude
        if len(peaks_idx) > 0:
            sorted_idx = np.argsort(magnitudes[peaks_idx])[::-1]
            peaks_idx = peaks_idx[sorted_idx][:limit]

        # Identify known frequencies
        peaks = []
        for idx in peaks_idx:
            freq = float(frequencies[idx])
            mag = float(magnitudes[idx])
            label = self._identify_frequency(freq)
            peaks.append({
                "frequency": freq,
                "magnitude": mag,
                "magnitude_db": float(20 * np.log10(mag + 1e-10)),
                "label": label,
                "harmonic_of": self._find_harmonic_source(freq)
            })

        # Overall vibration level
        rms = float(np.sqrt(np.mean(data ** 2)))
        peak_to_peak = float(np.max(data) - np.min(data))

        return {
            "sample_rate": sample_rate,
            "signal_length": n,
            "frequency_resolution": float(sample_rate / n),
            "nyquist_frequency": float(sample_rate / 2),
            "overall_vibration": {
                "rms": rms,
                "peak_to_peak": peak_to_peak,
                "crest_factor": float(np.max(np.abs(data)) / rms) if rms > 0 else 0
            },
            "dominant_frequency": float(frequencies[np.argmax(magnitudes)]),
            "peaks": peaks,
            "spectrum_summary": {
                "low_freq_energy": float(np.sum(magnitudes[frequencies < 100] ** 2)),
                "mid_freq_energy": float(np.sum(magnitudes[(frequencies >= 100) & (frequencies < 500)] ** 2)),
                "high_freq_energy": float(np.sum(magnitudes[frequencies >= 500] ** 2))
            }
        }

    def bearing_fault_detection(
        self,
        signal_data: List[float],
        sample_rate: float = 1000.0,
        shaft_speed_rpm: float = 3600.0,
        bearing_info: Optional[Dict] = None
    ) -> Dict[str, Any]:
        """
        Detect bearing faults using envelope analysis.

        Args:
            signal_data: Vibration signal
            sample_rate: Sampling rate (Hz)
            shaft_speed_rpm: Shaft rotation speed (RPM)
            bearing_info: Bearing geometry (balls, pitch_diameter, ball_diameter, contact_angle)

        Returns:
            Bearing fault analysis
        """
        data = np.array(signal_data)
        shaft_freq = shaft_speed_rpm / 60

        # Default bearing geometry (typical for ESP pump)
        if bearing_info is None:
            bearing_info = {
                "balls": 8,
                "pitch_diameter": 50,  # mm
                "ball_diameter": 8,  # mm
                "contact_angle": 15  # degrees
            }

        # Calculate fault frequencies
        n = bearing_info["balls"]
        d = bearing_info["ball_diameter"]
        D = bearing_info["pitch_diameter"]
        theta = np.radians(bearing_info["contact_angle"])

        # BPFO - Ball Pass Frequency Outer Race
        bpfo = (n / 2) * shaft_freq * (1 - (d / D) * np.cos(theta))
        # BPFI - Ball Pass Frequency Inner Race
        bpfi = (n / 2) * shaft_freq * (1 + (d / D) * np.cos(theta))
        # BSF - Ball Spin Frequency
        bsf = (D / (2 * d)) * shaft_freq * (1 - ((d / D) * np.cos(theta)) ** 2)
        # FTF - Fundamental Train Frequency
        ftf = (shaft_freq / 2) * (1 - (d / D) * np.cos(theta))

        fault_frequencies = {
            "BPFO": float(bpfo),
            "BPFI": float(bpfi),
            "BSF": float(bsf),
            "FTF": float(ftf),
            "1X": float(shaft_freq),
            "2X": float(2 * shaft_freq)
        }

        # Perform FFT
        fft_result = self.fft_analysis(signal_data, sample_rate)

        # Check for fault frequencies in spectrum
        detected_faults = []
        tolerance = 0.05  # 5% frequency tolerance

        for fault_type, fault_freq in fault_frequencies.items():
            for peak in fft_result["peaks"]:
                if abs(peak["frequency"] - fault_freq) / fault_freq < tolerance:
                    severity = self._fault_severity(peak["magnitude"], fault_type)
                    detected_faults.append({
                        "fault_type": fault_type,
                        "expected_frequency": fault_freq,
                        "detected_frequency": peak["frequency"],
                        "magnitude": peak["magnitude"],
                        "severity": severity,
                        "diagnosis": self._fault_diagnosis(fault_type)
                    })

        # Overall bearing health score
        health_score = 1.0
        for fault in detected_faults:
            if fault["severity"] == "CRITICAL":
                health_score -= 0.4
            elif fault["severity"] == "HIGH":
                health_score -= 0.2
            elif fault["severity"] == "MEDIUM":
                health_score -= 0.1

        health_score = max(0, health_score)

        return {
            "shaft_speed_rpm": shaft_speed_rpm,
            "shaft_frequency_hz": float(shaft_freq),
            "bearing_fault_frequencies": fault_frequencies,
            "detected_faults": detected_faults,
            "bearing_health": {
                "score": float(health_score),
                "status": "HEALTHY" if health_score > 0.8 else
                         "DEGRADED" if health_score > 0.5 else "CRITICAL",
                "recommendation": self._bearing_recommendation(health_score, detected_faults)
            },
            "spectrum_analysis": fft_result
        }

    def imbalance_detection(
        self,
        signal_data: List[float],
        sample_rate: float = 1000.0,
        shaft_speed_rpm: float = 3600.0
    ) -> Dict[str, Any]:
        """
        Detect rotor imbalance from vibration signal.

        Args:
            signal_data: Vibration signal
            sample_rate: Sampling rate
            shaft_speed_rpm: Shaft speed

        Returns:
            Imbalance analysis
        """
        data = np.array(signal_data)
        shaft_freq = shaft_speed_rpm / 60

        # FFT analysis
        fft_result = self.fft_analysis(signal_data, sample_rate)

        # Look for 1X component (shaft frequency)
        one_x_amplitude = 0
        for peak in fft_result["peaks"]:
            if abs(peak["frequency"] - shaft_freq) / shaft_freq < 0.05:
                one_x_amplitude = peak["magnitude"]
                break

        # Imbalance severity based on ISO 10816
        rms = fft_result["overall_vibration"]["rms"]

        # ISO 10816 thresholds for Class II machines (medium machines)
        iso_thresholds = {
            "good": 2.8,  # mm/s
            "acceptable": 7.1,
            "unsatisfactory": 18.0
        }

        # Convert amplitude to velocity (mm/s) at shaft frequency
        velocity = one_x_amplitude * 2 * np.pi * shaft_freq  # Simplified

        if velocity < iso_thresholds["good"]:
            severity = "GOOD"
            action = "No action required"
        elif velocity < iso_thresholds["acceptable"]:
            severity = "ACCEPTABLE"
            action = "Monitor condition"
        elif velocity < iso_thresholds["unsatisfactory"]:
            severity = "UNSATISFACTORY"
            action = "Schedule balancing"
        else:
            severity = "UNACCEPTABLE"
            action = "Immediate balancing required"

        return {
            "shaft_speed_rpm": shaft_speed_rpm,
            "shaft_frequency_hz": float(shaft_freq),
            "1X_amplitude": float(one_x_amplitude),
            "velocity_mm_s": float(velocity),
            "overall_rms": float(rms),
            "imbalance_assessment": {
                "severity": severity,
                "iso_10816_class": "II",
                "action": action
            },
            "harmonics": {
                "1X": float(one_x_amplitude),
                "2X": self._find_harmonic_amplitude(fft_result, shaft_freq * 2),
                "3X": self._find_harmonic_amplitude(fft_result, shaft_freq * 3)
            },
            "imbalance_indicators": {
                "predominantly_1X": one_x_amplitude > rms * 0.5,
                "stable_phase": True,  # Would need phase analysis
                "radial_dominant": True  # Would need multi-axis analysis
            }
        }

    def misalignment_detection(
        self,
        signal_data: List[float],
        sample_rate: float = 1000.0,
        shaft_speed_rpm: float = 3600.0
    ) -> Dict[str, Any]:
        """
        Detect shaft misalignment from vibration signal.

        Args:
            signal_data: Vibration signal
            sample_rate: Sampling rate
            shaft_speed_rpm: Shaft speed

        Returns:
            Misalignment analysis
        """
        data = np.array(signal_data)
        shaft_freq = shaft_speed_rpm / 60

        # FFT analysis
        fft_result = self.fft_analysis(signal_data, sample_rate)

        # Misalignment shows strong 2X (angular) or 1X+2X (parallel)
        amp_1x = self._find_harmonic_amplitude(fft_result, shaft_freq)
        amp_2x = self._find_harmonic_amplitude(fft_result, shaft_freq * 2)
        amp_3x = self._find_harmonic_amplitude(fft_result, shaft_freq * 3)

        # Determine misalignment type
        ratio_2x_1x = amp_2x / amp_1x if amp_1x > 0 else 0

        if ratio_2x_1x > 1.5:
            misalignment_type = "ANGULAR"
            description = "Angular misalignment - 2X dominant"
        elif ratio_2x_1x > 0.5 and amp_1x > 0:
            misalignment_type = "PARALLEL"
            description = "Parallel (offset) misalignment - 1X and 2X present"
        elif amp_3x > amp_1x * 0.3:
            misalignment_type = "COMBINED"
            description = "Combined misalignment - Multiple harmonics present"
        else:
            misalignment_type = "NONE"
            description = "No significant misalignment detected"

        # Severity
        total_harmonic = amp_1x + amp_2x + amp_3x
        if total_harmonic > fft_result["overall_vibration"]["rms"] * 2:
            severity = "HIGH"
        elif total_harmonic > fft_result["overall_vibration"]["rms"]:
            severity = "MEDIUM"
        else:
            severity = "LOW"

        return {
            "shaft_speed_rpm": shaft_speed_rpm,
            "shaft_frequency_hz": float(shaft_freq),
            "harmonic_amplitudes": {
                "1X": float(amp_1x),
                "2X": float(amp_2x),
                "3X": float(amp_3x)
            },
            "ratio_2X_to_1X": float(ratio_2x_1x),
            "misalignment_analysis": {
                "type": misalignment_type,
                "description": description,
                "severity": severity
            },
            "recommendations": self._misalignment_recommendations(misalignment_type, severity)
        }

    def filter_signal(
        self,
        signal_data: List[float],
        sample_rate: float,
        filter_type: str = "bandpass",
        low_freq: float = 10.0,
        high_freq: float = 500.0,
        order: int = 4
    ) -> Dict[str, Any]:
        """
        Apply digital filter to signal.

        Args:
            signal_data: Input signal
            sample_rate: Sampling rate
            filter_type: lowpass, highpass, bandpass, bandstop
            low_freq: Low cutoff frequency
            high_freq: High cutoff frequency
            order: Filter order

        Returns:
            Filtered signal and filter info
        """
        data = np.array(signal_data)
        nyq = sample_rate / 2

        if filter_type == "lowpass":
            wn = high_freq / nyq
            b, a = signal.butter(order, wn, btype='low')
        elif filter_type == "highpass":
            wn = low_freq / nyq
            b, a = signal.butter(order, wn, btype='high')
        elif filter_type == "bandpass":
            wn = [low_freq / nyq, high_freq / nyq]
            b, a = signal.butter(order, wn, btype='band')
        elif filter_type == "bandstop":
            wn = [low_freq / nyq, high_freq / nyq]
            b, a = signal.butter(order, wn, btype='bandstop')
        else:
            return {"error": f"Unknown filter type: {filter_type}"}

        # Apply filter
        filtered = signal.filtfilt(b, a, data)

        return {
            "filter_type": filter_type,
            "order": order,
            "cutoff_frequencies": {
                "low": low_freq if filter_type in ["bandpass", "bandstop", "highpass"] else None,
                "high": high_freq if filter_type in ["bandpass", "bandstop", "lowpass"] else None
            },
            "input_rms": float(np.sqrt(np.mean(data ** 2))),
            "output_rms": float(np.sqrt(np.mean(filtered ** 2))),
            "attenuation_db": float(20 * np.log10(np.sqrt(np.mean(filtered ** 2)) /
                                                   np.sqrt(np.mean(data ** 2)) + 1e-10)),
            "filtered_signal": filtered.tolist()[:1000]  # Limit output
        }

    def _identify_frequency(self, freq: float) -> str:
        """Identify frequency component."""
        if abs(freq - self.motor_frequency) < 2:
            return "1X (Motor)"
        elif abs(freq - 2 * self.motor_frequency) < 4:
            return "2X (2nd Harmonic)"
        elif abs(freq - 3 * self.motor_frequency) < 6:
            return "3X (3rd Harmonic)"
        elif abs(freq - self.blade_pass_frequency) < 10:
            return "Blade Pass"
        elif freq < 20:
            return "Sub-synchronous"
        elif freq > 1000:
            return "High Frequency"
        else:
            return "Unknown"

    def _find_harmonic_source(self, freq: float) -> Optional[str]:
        """Find if frequency is a harmonic of motor frequency."""
        for n in range(1, 10):
            if abs(freq - n * self.motor_frequency) / (n * self.motor_frequency) < 0.05:
                return f"{n}X Motor"
        return None

    def _find_harmonic_amplitude(self, fft_result: Dict, target_freq: float) -> float:
        """Find amplitude at target frequency from FFT result."""
        for peak in fft_result.get("peaks", []):
            if abs(peak["frequency"] - target_freq) / target_freq < 0.05:
                return peak["magnitude"]
        return 0.0

    def _fault_severity(self, magnitude: float, fault_type: str) -> str:
        """Determine fault severity from magnitude."""
        # Simplified - would use trending in production
        if magnitude > 0.5:
            return "CRITICAL"
        elif magnitude > 0.2:
            return "HIGH"
        elif magnitude > 0.1:
            return "MEDIUM"
        else:
            return "LOW"

    def _fault_diagnosis(self, fault_type: str) -> str:
        """Provide diagnosis for fault type."""
        diagnoses = {
            "BPFO": "Outer race defect - possible spalling or pitting",
            "BPFI": "Inner race defect - possible spalling or pitting",
            "BSF": "Rolling element defect - possible ball/roller damage",
            "FTF": "Cage defect - possible cage wear or damage",
            "1X": "Imbalance or shaft bow",
            "2X": "Misalignment or looseness"
        }
        return diagnoses.get(fault_type, "Unknown fault type")

    def _bearing_recommendation(self, health_score: float, faults: List) -> str:
        """Generate bearing maintenance recommendation."""
        if health_score < 0.3:
            return "Immediate bearing replacement required"
        elif health_score < 0.5:
            return "Schedule bearing replacement within 30 days"
        elif health_score < 0.8:
            return "Monitor closely, plan replacement within 90 days"
        else:
            return "Continue routine monitoring"

    def _misalignment_recommendations(self, mtype: str, severity: str) -> List[str]:
        """Generate misalignment recommendations."""
        recs = []
        if mtype != "NONE":
            if severity == "HIGH":
                recs.append("Schedule alignment correction immediately")
            else:
                recs.append("Schedule alignment check during next outage")

            if mtype == "ANGULAR":
                recs.append("Check coupling alignment angles")
                recs.append("Inspect flexible element for wear")
            elif mtype == "PARALLEL":
                recs.append("Check horizontal and vertical offset")
                recs.append("Verify foundation levelness")
            else:
                recs.append("Perform comprehensive alignment survey")

        return recs if recs else ["No action required"]


def main():
    """CLI interface for signal processing."""
    if len(sys.argv) < 2:
        print(json.dumps({
            "error": "Usage: signal_processing.py <method> [options]",
            "methods": ["fft", "bearing", "imbalance", "misalignment", "filter"]
        }))
        sys.exit(1)

    method = sys.argv[1]
    analyzer = SignalAnalyzer()

    # Read data from stdin
    input_data = json.loads(sys.stdin.read())

    if method == "fft":
        result = analyzer.fft_analysis(
            signal_data=input_data.get("signal", []),
            sample_rate=input_data.get("sample_rate", 1000.0),
            limit=input_data.get("limit", 20)
        )
    elif method == "bearing":
        result = analyzer.bearing_fault_detection(
            signal_data=input_data.get("signal", []),
            sample_rate=input_data.get("sample_rate", 1000.0),
            shaft_speed_rpm=input_data.get("shaft_speed_rpm", 3600.0),
            bearing_info=input_data.get("bearing_info")
        )
    elif method == "imbalance":
        result = analyzer.imbalance_detection(
            signal_data=input_data.get("signal", []),
            sample_rate=input_data.get("sample_rate", 1000.0),
            shaft_speed_rpm=input_data.get("shaft_speed_rpm", 3600.0)
        )
    elif method == "misalignment":
        result = analyzer.misalignment_detection(
            signal_data=input_data.get("signal", []),
            sample_rate=input_data.get("sample_rate", 1000.0),
            shaft_speed_rpm=input_data.get("shaft_speed_rpm", 3600.0)
        )
    elif method == "filter":
        result = analyzer.filter_signal(
            signal_data=input_data.get("signal", []),
            sample_rate=input_data.get("sample_rate", 1000.0),
            filter_type=input_data.get("filter_type", "bandpass"),
            low_freq=input_data.get("low_freq", 10.0),
            high_freq=input_data.get("high_freq", 500.0),
            order=input_data.get("order", 4)
        )
    else:
        result = {"error": f"Unknown method: {method}"}

    result["timestamp"] = datetime.now().isoformat()
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
