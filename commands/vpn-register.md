# VPN Node Registration

Register a new node in the INSA VPN network.

## Prerequisites

1. INSA VPN binary installed on new node
2. SSH access to new node
3. Admin access to nas1 (10.200.0.3)

## Registration Steps

### 1. Generate keys on new node

```bash
/usr/local/bin/insa-vpn admin keygen --output /etc/insa-vpn
```

### 2. Get public key

```bash
cat /etc/insa-vpn/public.key
```

### 3. Add peer to nas1 config

Edit `/etc/insa-vpn/config.toml` on nas1 and add:

```toml
[[peers]]
id = "new-node-id"
name = "new-node-name"
public_key = "BASE64_PUBLIC_KEY_HERE"
endpoints = [
    "10.200.0.X:9050",
    "10.201.0.X:9050",
]
tunnel_ip = "10.200.0.X"
role = "operator"
```

### 4. Export config for new node

```bash
/home/wil/insa-vpn/target/release/insa-vpn admin export-config --peer new-node-id > /tmp/peer-config.toml
```

### 5. Deploy to new node

```bash
scp /tmp/peer-config.toml user@new-node:/etc/insa-vpn/config.toml
ssh user@new-node "sudo systemctl enable --now insa-vpn"
```

### 6. Verify connectivity

```bash
/home/wil/insa-vpn/target/release/insa-vpn mesh ping new-node-id
```

## Available Roles

- `admin`: Full access to all operations
- `operator`: exec, file, mesh.status
- `developer`: exec, file (no shell)
- `viewer`: mesh.status, tunnel.status only
