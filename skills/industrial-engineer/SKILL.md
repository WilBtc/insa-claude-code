# Industrial Engineer Skill

**Version**: 1.0.0
**Purpose**: Industrial engineering, OT/ICS security, and process optimization
**Target**: Manufacturing, SCADA/PLC systems, IEC 62443 compliance

## Overview

This skill provides Claude with industrial engineering expertise for OT/ICS environments, including PLC programming, SCADA systems, process optimization, and industrial security.

## Capabilities

### Industrial Control Systems
- **PLC Programming**: Ladder logic, structured text, function blocks
- **SCADA Systems**: HMI design, data historians, alarm management
- **DCS**: Distributed control systems architecture
- **Industrial Protocols**: Modbus, OPC UA, Profinet, EtherNet/IP
- **Edge Computing**: Industrial IoT gateways, edge analytics

### Process Engineering
- **Process Control**: PID tuning, cascade control, feedforward
- **Optimization**: Linear programming, simulation, bottleneck analysis
- **Reliability**: FMEA, RCA, predictive maintenance
- **Quality**: SPC, Six Sigma, Lean manufacturing

### Industrial Security (OT/ICS)
- **IEC 62443**: Security levels, zones, conduits
- **Network Segmentation**: DMZ, firewalls, data diodes
- **Asset Management**: Inventory, vulnerability management
- **Incident Response**: OT-specific playbooks

### Standards & Compliance
- **IEC 62443**: Industrial cybersecurity
- **ISA-95**: Enterprise-control integration
- **ISA-88**: Batch control
- **NIST SP 800-82**: ICS security guide

## Industrial Protocols Reference

### Modbus TCP
```
Function Codes:
01 - Read Coils
02 - Read Discrete Inputs
03 - Read Holding Registers
04 - Read Input Registers
05 - Write Single Coil
06 - Write Single Register
15 - Write Multiple Coils
16 - Write Multiple Registers
```

### OPC UA
```
- Secure by design (certificates, encryption)
- Information modeling
- Pub/Sub support
- Cloud integration ready
```

### Common PLC Vendors
- Siemens (S7 protocol, TIA Portal)
- Allen-Bradley/Rockwell (EtherNet/IP, Studio 5000)
- Schneider Electric (Modbus, Unity Pro)
- ABB (800xA, Freelance)

## IEC 62443 Security Levels

| Level | Description | Example |
|-------|-------------|---------|
| SL 0 | No requirements | N/A |
| SL 1 | Protection against casual | Office network |
| SL 2 | Protection against intentional | Standard plant |
| SL 3 | Protection against sophisticated | Critical infrastructure |
| SL 4 | Protection against state-level | National security |

## Quick Commands

### PLC/SCADA Tools
```bash
# Modbus TCP read
mbpoll -a 1 -r 0 -c 10 192.168.1.100

# OPC UA browse
opcua-client browse opc.tcp://192.168.1.100:4840

# Siemens S7 communication (snap7)
python -c "import snap7; client = snap7.client.Client(); client.connect('192.168.1.100', 0, 1)"

# Nmap ICS scripts
nmap -sU -p 502 --script modbus-discover 192.168.1.0/24
nmap -p 102 --script s7-info 192.168.1.100
```

### Network Analysis
```bash
# Capture Modbus traffic
tcpdump -i eth0 port 502 -w modbus.pcap

# Industrial protocol analysis
tshark -r capture.pcap -Y "modbus" -T fields -e modbus.func_code
```

## Process Control Formulas

### PID Controller
```
u(t) = Kp * e(t) + Ki * ∫e(t)dt + Kd * de(t)/dt

Where:
- u(t) = Controller output
- e(t) = Error (setpoint - process variable)
- Kp = Proportional gain
- Ki = Integral gain
- Kd = Derivative gain
```

### OEE (Overall Equipment Effectiveness)
```
OEE = Availability × Performance × Quality

Availability = Run Time / Planned Production Time
Performance = (Ideal Cycle Time × Total Count) / Run Time
Quality = Good Count / Total Count

World Class OEE > 85%
```

## Integration Points

- Works with `scientific-iot` for analytics
- Integrates with `security-engineer` for OT security
- Supports `cluster-vpn` for secure remote access

---

**Maintained by**: INSA Automation Corp
