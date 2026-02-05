---
description: Share a file from nsa1 to iac1 server
---

Share a file from the current server (nsa1) to iac1 using the most appropriate method.

Ask the user for:
1. The source file path
2. The destination path on iac1 (optional, defaults to /tmp/)
3. Transfer method preference (redis/http/scp)

Then execute the file transfer using one of these methods:

**Method 1: Redis (for small files < 512MB)**
```bash
# Store file in Redis on iac1
cat <source_file> | docker exec -i ai-soc-redis redis-cli -h 100.100.101.1 -x SET file:<filename>
```

**Method 2: HTTP (for any size)**
```bash
# Start HTTP server and provide download link
python3 -m http.server 8888 --directory $(dirname <source_file>)
echo "File available at: http://100.64.238.91:8888/$(basename <source_file>)"
```

**Method 3: SCP (if SSH key is set up)**
```bash
scp -i ~/.ssh/id_ed25519_iac1 <source_file> wil@100.100.101.1:<destination>
```

After transfer, verify the file was shared successfully and provide the user with:
- Transfer method used
- File size
- Transfer time
- How to access the file on iac1
