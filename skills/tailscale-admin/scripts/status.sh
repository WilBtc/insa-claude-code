#!/bin/bash
# Show comprehensive Tailscale status

echo "╔════════════════════════════════════════════════╗"
echo "║      Tailscale Status & Diagnostics            ║"
echo "╚════════════════════════════════════════════════╝"
echo ""

# Basic status
echo "Connection Status:"
echo "─────────────────"
sudo tailscale status | head -5
echo ""

# Self information
echo "This Device:"
echo "────────────"
sudo tailscale status --json | jq -r '"Hostname: " + .Self.HostName'
sudo tailscale status --json | jq -r '"Tailscale IP: " + .Self.TailscaleIPs[0]'
sudo tailscale status --json | jq -r '"DNS Name: " + .Self.DNSName'
sudo tailscale status --json | jq -r '"OS: " + .Self.OS'
echo ""

# Advertised routes
echo "Advertised Routes:"
echo "──────────────────"
ROUTES=$(sudo tailscale status --json | jq -r '.Self.PrimaryRoutes[]' 2>/dev/null || echo "None")
if [[ -n "$ROUTES" && "$ROUTES" != "None" ]]; then
    echo "$ROUTES"
else
    echo "No routes advertised"
fi
echo ""

# Serve/Funnel status
echo "Serve/Funnel Configuration:"
echo "───────────────────────────"
if sudo tailscale funnel status 2>/dev/null | grep -q "Funnel on"; then
    sudo tailscale funnel status
elif sudo tailscale serve status 2>/dev/null | grep -q "http"; then
    sudo tailscale serve status
else
    echo "Not configured"
fi
echo ""

# IP forwarding status
echo "IP Forwarding:"
echo "──────────────"
IPV4=$(cat /proc/sys/net/ipv4/ip_forward)
IPV6=$(cat /proc/sys/net/ipv6/conf/all/forwarding)
echo "IPv4: $([ "$IPV4" == "1" ] && echo "✓ Enabled" || echo "✗ Disabled")"
echo "IPv6: $([ "$IPV6" == "1" ] && echo "✓ Enabled" || echo "✗ Disabled")"
echo ""

# Connected peers count
echo "Connected Devices:"
echo "──────────────────"
PEER_COUNT=$(sudo tailscale status --json | jq '.Peer | length')
ONLINE_COUNT=$(sudo tailscale status --json | jq '[.Peer[] | select(.Online == true)] | length')
echo "Total: $PEER_COUNT"
echo "Online: $ONLINE_COUNT"
echo ""

# Quick connectivity test
echo "Connectivity:"
echo "─────────────"
if ping -c 1 -W 2 8.8.8.8 > /dev/null 2>&1; then
    echo "Internet: ✓ Connected"
else
    echo "Internet: ✗ No connection"
fi
