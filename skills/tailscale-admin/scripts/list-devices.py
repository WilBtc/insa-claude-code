#!/usr/bin/env python3
"""List all Tailscale devices"""
import subprocess
import json
import sys
from tabulate import tabulate

def list_devices(filter_tag=None, output_format="table"):
    """List Tailscale devices"""
    # Get status as JSON
    result = subprocess.run(
        ["sudo", "tailscale", "status", "--json"],
        capture_output=True,
        text=True
    )

    if result.returncode != 0:
        print(f"Error: {result.stderr}", file=sys.stderr)
        sys.exit(1)

    data = json.loads(result.stdout)

    devices = []
    for peer_id, peer in data.get("Peer", {}).items():
        # Apply filter
        if filter_tag and filter_tag not in peer.get("Tags", []):
            continue

        device = {
            "Hostname": peer.get("HostName", ""),
            "IP": peer.get("TailscaleIPs", [""])[0],
            "OS": peer.get("OS", ""),
            "Online": "✓" if peer.get("Online") else "✗",
            "Tags": ",".join(peer.get("Tags", []))
        }
        devices.append(device)

    # Output
    if output_format == "json":
        print(json.dumps(devices, indent=2))
    elif output_format == "csv":
        import csv
        import io
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=devices[0].keys())
        writer.writeheader()
        writer.writerows(devices)
        print(output.getvalue())
    else:  # table
        print(tabulate(devices, headers="keys", tablefmt="grid"))

    print(f"\nTotal devices: {len(devices)}")

if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--filter", help="Filter by tag")
    parser.add_argument("--format", choices=["table", "json", "csv"], default="table")
    args = parser.parse_args()

    list_devices(args.filter, args.format)
