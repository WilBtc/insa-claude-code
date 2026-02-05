# VPN Status Check

Check the status of the INSA VPN system.

## Instructions

Run the INSA VPN status check:

```bash
# Check daemon status
/home/wil/insa-vpn/target/release/insa-vpn daemon status

# Check tunnel status
/home/wil/insa-vpn/target/release/insa-vpn tunnel status

# Check mesh peers
/home/wil/insa-vpn/target/release/insa-vpn mesh peers

# Full health check
/home/wil/insa-vpn/target/release/insa-vpn admin health
```

Report the status of all components including:
- Daemon running state
- Tunnel interface (insa0)
- Mesh peer connectivity
- Failover status (primary vs backup)

If any issues are detected, provide recommendations for resolution.
