---
description: Retrieve a file from iac1 server to nsa1
---

Retrieve a file from iac1 server to the current server (nsa1).

Ask the user for:
1. The file location on iac1 (or Redis key name)
2. The destination path on nsa1 (optional, defaults to /tmp/)
3. Transfer method (redis/http/scp)

Then execute the file retrieval using one of these methods:

**Method 1: Redis (for small files)**
```bash
# Retrieve file from Redis on iac1
docker exec ai-soc-redis redis-cli -h 100.100.101.1 GET file:<filename> > <destination>
```

**Method 2: HTTP/cURL (if file is hosted)**
```bash
# Download file from iac1 web server
curl -o <destination> http://100.100.101.1:<port>/<filepath>
wget -O <destination> http://100.100.101.1:<port>/<filepath>
```

**Method 3: SCP (if SSH key is set up)**
```bash
scp -i ~/.ssh/id_ed25519_iac1 wil@100.100.101.1:<source_file> <destination>
```

After retrieval, verify the file integrity and show:
- File received successfully
- File size
- Transfer method used
- Local file path
