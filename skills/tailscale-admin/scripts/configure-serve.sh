#!/bin/bash
# Configure Tailscale Serve/Funnel

set -euo pipefail

PORT=""
PATH_PREFIX="/"
ENABLE_FUNNEL=false
USE_HTTPS=true

while [[ $# -gt 0 ]]; do
    case $1 in
        --port)
            PORT="$2"
            shift 2
            ;;
        --path)
            PATH_PREFIX="$2"
            shift 2
            ;;
        --funnel)
            ENABLE_FUNNEL=true
            shift
            ;;
        --https)
            USE_HTTPS="$2"
            shift 2
            ;;
        *)
            echo "Unknown option: $1"
            exit 1
            ;;
    esac
done

if [[ -z "$PORT" ]]; then
    echo "Error: --port required"
    exit 1
fi

echo "Configuring Tailscale Serve..."
echo "  Port: $PORT"
echo "  Path: $PATH_PREFIX"
echo "  Funnel: $ENABLE_FUNNEL"

# Configure Serve
if [[ "$USE_HTTPS" == "true" ]]; then
    PROTOCOL="https"
    SERVE_PORT="443"
else
    PROTOCOL="http"
    SERVE_PORT="80"
fi

echo "Setting up $PROTOCOL://<hostname>:$SERVE_PORT$PATH_PREFIX -> localhost:$PORT"

sudo tailscale serve \
    --bg \
    --set-path="$PATH_PREFIX" \
    --$PROTOCOL=$SERVE_PORT \
    "http://localhost:$PORT"

echo "✓ Tailscale Serve configured"

if [[ "$ENABLE_FUNNEL" == "true" ]]; then
    echo ""
    echo "Enabling Funnel for public internet access..."

    sudo tailscale funnel \
        --bg \
        --set-path="$PATH_PREFIX" \
        --$PROTOCOL=$SERVE_PORT \
        "http://localhost:$PORT"

    echo "✓ Tailscale Funnel enabled"
fi

echo ""
echo "Configuration complete!"
echo ""
sudo tailscale funnel status || sudo tailscale serve status
