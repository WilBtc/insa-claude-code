#!/bin/bash
# Quick Tailscale setup for new deployment

set -euo pipefail

SUBNET=""
HOSTNAME=""
ENABLE_FUNNEL=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --subnet)
            SUBNET="$2"
            shift 2
            ;;
        --hostname)
            HOSTNAME="$2"
            shift 2
            ;;
        --funnel)
            ENABLE_FUNNEL=true
            shift
            ;;
        *)
            echo "Unknown option: $1"
            exit 1
            ;;
    esac
done

if [[ -z "$SUBNET" ]]; then
    echo "Error: --subnet required (e.g., 172.28.0.0/16)"
    exit 1
fi

if [[ -z "$HOSTNAME" ]]; then
    HOSTNAME=$(hostname)
fi

echo "╔════════════════════════════════════════════════╗"
echo "║      Tailscale Quick Setup                     ║"
echo "╚════════════════════════════════════════════════╝"
echo ""
echo "Configuration:"
echo "  Hostname: $HOSTNAME"
echo "  Subnet: $SUBNET"
echo "  Funnel: $ENABLE_FUNNEL"
echo ""

# Step 1: Check if Tailscale is installed
if ! command -v tailscale &> /dev/null; then
    echo "Installing Tailscale..."
    curl -fsSL https://tailscale.com/install.sh | sh
fi

# Step 2: Enable IP forwarding
echo "Enabling IP forwarding..."
sudo sysctl -w net.ipv4.ip_forward=1
sudo sysctl -w net.ipv6.conf.all.forwarding=1
echo "net.ipv4.ip_forward=1" | sudo tee -a /etc/sysctl.conf
echo "net.ipv6.conf.all.forwarding=1" | sudo tee -a /etc/sysctl.conf

# Step 3: Configure Tailscale
echo "Configuring Tailscale..."
sudo tailscale up \
    --hostname="$HOSTNAME" \
    --advertise-routes="$SUBNET" \
    --accept-routes \
    --ssh

echo "✓ Tailscale configured"

# Step 4: Show status
echo ""
echo "Tailscale Status:"
sudo tailscale status

echo ""
echo "╔════════════════════════════════════════════════╗"
echo "║      Setup Complete!                           ║"
echo "╚════════════════════════════════════════════════╝"
echo ""
echo "Next steps:"
echo "1. Go to: https://login.tailscale.com/admin/machines"
echo "2. Find: $HOSTNAME"
echo "3. Approve subnet route: $SUBNET"
echo ""
echo "Your Tailscale hostname:"
TAILNET=$(sudo tailscale status --json | jq -r '.Self.DNSName' | sed 's/\.$//')
echo "  $TAILNET"
echo ""
if [[ "$ENABLE_FUNNEL" == "true" ]]; then
    echo "Funnel will be enabled after route approval"
fi
