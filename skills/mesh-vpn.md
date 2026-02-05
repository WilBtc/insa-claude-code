# Punchhole Mesh VPN Skill

## Overview
Use the P2P mesh VPN for all inter-node operations by default. This is NOT Tailscale - it's a fully decentralized mesh.

## Mesh Nodes
```
nas1     → 100.64.0.3:9010  (insa-server-2 - local)
gateway  → 100.64.0.5:9000  (insa-security-node)
dev      → 100.64.0.4:9000  (insa-dev-server)
pixel9   → 100.64.0.8:9000  (mobile admin)
```

## Core Commands

### Check Mesh Status
```bash
punchhole-mesh status
punchhole-mesh peers
```

### Remote Execution (use node_id, NOT IP)
```bash
# Execute command on remote node
punchhole-mesh exec dev "uname -a"
punchhole-mesh exec gateway "systemctl status nginx"

# Multi-node execution
for node in dev gateway; do
  punchhole-mesh exec $node "hostname"
done
```

### File Transfer
```bash
# Push file to remote
punchhole-mesh file push ./local-file.txt dev:/tmp/

# Pull file from remote
punchhole-mesh file pull gateway:/var/log/app.log ./

# Transfer with integrity check (automatic SHA256)
punchhole-mesh file push ./script.sh dev:/tmp/
```

### Interactive Shell
```bash
punchhole-mesh shell dev
```

## Security Features
- Noise XX Protocol (mutual authentication)
- ChaCha20-Poly1305 (AEAD encryption)
- Kyber768 (post-quantum hybrid)
- Zero Trust ACL (default deny)
- Traffic Padding (anti-analysis)
- Key Pinning (MITM protection)

## Best Practices
1. **Always use node_id** - Never hardcode IP addresses
2. **DHT Discovery** - Mesh auto-discovers node addresses
3. **P2P First** - Falls back to SSH if P2P unavailable
4. **Verify Integrity** - File transfers include SHA256 checksums

## Deployment Pattern
```bash
# Deploy binary to all nodes
for node in dev gateway; do
  punchhole-mesh file push ./binary $node:/tmp/
  punchhole-mesh exec $node "sudo cp /tmp/binary /usr/local/bin/"
done
```

## Config Location
- Local: ~/.config/punchhole-mesh/config.toml
- Source: /home/wil/punchhole-rs-dev/punchhole-mesh/

## Troubleshooting
```bash
# Check if node is reachable
punchhole-mesh exec NODE "echo OK"

# View connection logs
tail -f /tmp/punchhole.log

# Restart local daemon
pkill punchhole-mesh && punchhole-mesh daemon &
```
