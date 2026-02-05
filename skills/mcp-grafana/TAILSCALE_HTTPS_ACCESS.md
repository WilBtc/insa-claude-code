# Grafana Master Dashboard - Tailscale HTTPS Access

## 🔐 Secure HTTPS URL

**Primary Access (Tailscale VPN)**:
```
https://iac1.tailc58ea3.ts.net/
```

**Master Dashboard Direct Link**:
```
https://iac1.tailc58ea3.ts.net/d/insa-master-dashboard/insa-master-dashboard-infrastructure-overview
```

## 📋 Configuration Details

- **Hostname**: `iac1.tailc58ea3.ts.net`
- **Tailscale IP**: `100.100.101.1`
- **Protocol**: HTTPS (TLS auto-provisioned by Tailscale)
- **Backend**: `http://localhost:3002` (Grafana analytics)
- **Access**: Tailnet only (secure VPN access)

## 🚀 Quick Access

### From Any Device on Tailscale VPN

1. **Ensure you're connected to Tailscale**
   ```bash
   tailscale status
   ```

2. **Access Grafana**
   - Main: https://iac1.tailc58ea3.ts.net/
   - Master Dashboard: https://iac1.tailc58ea3.ts.net/d/insa-master-dashboard/

3. **Login Credentials**
   - Username: `admin`
   - Password: `GrafanaINSA2025`

### Bookmark These URLs

**All Dashboards**:
- Main: https://iac1.tailc58ea3.ts.net/
- Master: https://iac1.tailc58ea3.ts.net/d/insa-master-dashboard/
- CRM: https://iac1.tailc58ea3.ts.net/d/crm-metrics-001/
- Marketing: https://iac1.tailc58ea3.ts.net/d/marketing-metrics-002/
- Security: https://iac1.tailc58ea3.ts.net/d/security-metrics-004/

## 🔧 Tailscale Serve Configuration

Current configuration:
```
https://iac1.tailc58ea3.ts.net (tailnet only)
|-- / proxy http://localhost:3002
```

### Management Commands

**View status**:
```bash
tailscale serve status
```

**Restart serve**:
```bash
tailscale serve --bg --https=443 http://localhost:3002
```

**Stop serve**:
```bash
tailscale serve --https=443 off
```

**Reset all**:
```bash
tailscale serve reset
```

## 🌐 Access from Different Devices

### Desktop/Laptop
1. Install Tailscale
2. Login with your account
3. Navigate to: https://iac1.tailc58ea3.ts.net/

### Mobile
1. Install Tailscale app (iOS/Android)
2. Login with your account
3. Navigate to: https://iac1.tailc58ea3.ts.net/
4. Bookmark for easy access

### Remote Server
1. Install Tailscale on the server
2. Join to your tailnet
3. Access via: https://iac1.tailc58ea3.ts.net/

## 🔒 Security Features

✅ **TLS/HTTPS**: Auto-provisioned certificates by Tailscale
✅ **VPN-only**: Not exposed to public internet
✅ **Authentication**: Grafana login required
✅ **Encrypted**: All traffic encrypted via Tailscale

## 📱 Mobile-Optimized Access

The Grafana dashboards are responsive and work on mobile devices:

1. Open Tailscale on your phone
2. Navigate to: https://iac1.tailc58ea3.ts.net/
3. Login to Grafana
4. Dashboards auto-adjust for mobile screens

## 🎯 Integration with Other Services

The same Tailscale hostname works for all services on iac1:

- **Grafana**: https://iac1.tailc58ea3.ts.net/ (port 3002)
- **Other services**: Use different ports or paths as needed

### Adding More Services

To serve additional services on different paths:
```bash
# Example: Serve another service on /api
tailscale serve --bg --https=443 --path=/api http://localhost:8080
```

## 🔧 Troubleshooting

### "Cannot connect"
1. Check Tailscale is running:
   ```bash
   tailscale status
   ```

2. Verify serve is active:
   ```bash
   tailscale serve status
   ```

3. Restart serve if needed:
   ```bash
   tailscale serve --bg --https=443 http://localhost:3002
   ```

### Certificate errors
- Tailscale provides valid certificates automatically
- If you see warnings, ensure Tailscale is up to date

### Dashboard not loading
1. Check Grafana is running:
   ```bash
   docker ps | grep grafana
   ```

2. Test local access:
   ```bash
   curl http://localhost:3002/api/health
   ```

3. Check Tailscale proxy:
   ```bash
   curl https://iac1.tailc58ea3.ts.net/api/health
   ```

## 📊 Performance Notes

- **Latency**: VPN adds ~10-50ms depending on distance
- **Bandwidth**: Full speed within Tailscale network
- **Compression**: Tailscale optimizes traffic automatically

## 🎉 Benefits

1. **Secure**: VPN-only access, no public exposure
2. **Easy**: No certificate management needed
3. **Portable**: Access from any device with Tailscale
4. **Reliable**: Auto-reconnect and failover built-in
5. **Zero-config**: Works out of the box

## 🔄 Auto-Start on Boot

The Tailscale serve configuration persists across reboots when using `--bg` flag.

To ensure it's always running, add to systemd or crontab:
```bash
@reboot tailscale serve --bg --https=443 http://localhost:3002
```

## 📚 Additional Resources

- Tailscale Serve docs: https://tailscale.com/kb/1242/tailscale-serve
- Tailscale Funnel (public): https://tailscale.com/kb/1223/funnel
- Grafana docs: https://grafana.com/docs/

---

**Created**: November 23, 2025
**Status**: ✅ Active and tested
**URL**: https://iac1.tailc58ea3.ts.net/
