#!/bin/bash
# Advertise subnet route via Tailscale

set -euo pipefail

SUBNET=""
AUTO_APPROVE=false

while [[ $# -gt 0 ]]; do
    case $1 in
        --subnet)
            SUBNET="$2"
            shift 2
            ;;
        --approve)
            AUTO_APPROVE=true
            shift
            ;;
        *)
            echo "Unknown option: $1"
            exit 1
            ;;
    esac
done

if [[ -z "$SUBNET" ]]; then
    echo "Error: --subnet required"
    exit 1
fi

echo "Advertising subnet route: $SUBNET"

# Get current Tailscale configuration
CURRENT_ROUTES=$(sudo tailscale status --json | jq -r '.Self.PrimaryRoutes[]' 2>/dev/null || echo "")

# Check if already advertising
if echo "$CURRENT_ROUTES" | grep -q "$SUBNET"; then
    echo "Already advertising route: $SUBNET"
else
    # Build new routes list
    if [[ -n "$CURRENT_ROUTES" ]]; then
        ALL_ROUTES=$(echo "$CURRENT_ROUTES" | tr '\n' ',' | sed 's/,$//')
        ALL_ROUTES="${ALL_ROUTES},${SUBNET}"
    else
        ALL_ROUTES="$SUBNET"
    fi

    echo "Updating Tailscale to advertise routes: $ALL_ROUTES"

    # Update Tailscale with new routes
    sudo tailscale up --advertise-routes="$ALL_ROUTES" --accept-routes
fi

echo "✓ Route advertisement configured"

if [[ "$AUTO_APPROVE" == "true" ]]; then
    echo ""
    echo "Note: Auto-approval requires API access"
    echo "Please approve the route in the Tailscale admin console:"
    echo "https://login.tailscale.com/admin/machines"
fi

echo ""
echo "Current advertised routes:"
sudo tailscale status --json | jq -r '.Self.PrimaryRoutes[]'
