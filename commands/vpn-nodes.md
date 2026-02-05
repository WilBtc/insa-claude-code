# VPN Nodes List

Display all VPN nodes in the INSA network.

## Node Reference

| Node ID | Name | SecureTunnel IP | WireGuard Backup | Role |
|---------|------|-----------------|------------------|------|
| nas1 | insa-server-2 | 10.200.0.3 | 10.201.0.3 | Primary Server |
| admin | admin-laptop | 10.200.0.1 | 10.201.0.1 | Admin |
| gateway | insa-security-node | 10.200.0.2 | 10.201.0.2 | Security Gateway |
| dev | insa-dev-server | 10.200.0.4 | 10.201.0.4 | Development |

## Quick Commands

```bash
# Ping a node
/home/wil/insa-vpn/target/release/insa-vpn mesh ping <node-id>

# Execute on a node  
/home/wil/insa-vpn/target/release/insa-vpn exec <node-id> "<command>"

# Shell to a node
/home/wil/insa-vpn/target/release/insa-vpn shell <node-id>
```

## Check Connectivity

Run mesh peers command and verify each node's status.
