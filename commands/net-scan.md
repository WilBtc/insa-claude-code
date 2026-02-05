# Network Scan Skill

Scan and discover hosts on the local network using the INSA Rust network scanner.

## Usage

Run the network scanner with the specified command:

```bash
/home/wil/rust-infra/target/release/net-scan $ARGUMENTS
```

Available commands:
- `interfaces` - Show network interfaces
- `discover -n 192.168.0.0/24` - Discover hosts
- `ports -t <IP> -p 1-1000` - Scan ports
- `quick -n 192.168.0.0/24` - Quick scan
- `map -n 192.168.0.0/24 -o map.json` - Generate map

Output the results to the user in a formatted summary.
