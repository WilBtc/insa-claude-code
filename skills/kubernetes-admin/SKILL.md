# Kubernetes Administration Skill

**Version**: 1.0.0
**Purpose**: Kubernetes cluster management, workload orchestration, and operations
**Target**: Kubernetes, kubectl, Helm, k3s, k9s

## Overview

This skill provides Kubernetes administration expertise for cluster management, workload deployment, scaling, monitoring, and troubleshooting.

## Capabilities

### Cluster Management
- **Nodes**: Node management, taints, labels
- **Namespaces**: Resource isolation
- **RBAC**: Role-based access control
- **Contexts**: Multi-cluster management

### Workloads
- **Pods**: Pod lifecycle, multi-container pods
- **Deployments**: Rolling updates, rollbacks
- **StatefulSets**: Stateful applications
- **DaemonSets**: Node-level workloads
- **Jobs/CronJobs**: Batch processing

### Networking
- **Services**: ClusterIP, NodePort, LoadBalancer
- **Ingress**: HTTP/HTTPS routing
- **NetworkPolicies**: Network segmentation
- **DNS**: Service discovery

### Storage
- **PersistentVolumes**: Storage provisioning
- **StorageClasses**: Dynamic provisioning
- **ConfigMaps**: Configuration data
- **Secrets**: Sensitive data

## Quick Reference

### Cluster Info
```bash
# Cluster info
kubectl cluster-info

# Node status
kubectl get nodes -o wide

# All resources
kubectl get all -A | head -30

# Resource usage
kubectl top nodes
kubectl top pods -A | head -20

# API resources
kubectl api-resources --verbs=list -o name
```

### Context Management
```bash
# List contexts
kubectl config get-contexts

# Switch context
kubectl config use-context <context>

# Set namespace
kubectl config set-context --current --namespace=<ns>

# View current context
kubectl config current-context
```

### Pod Operations
```bash
# List pods
kubectl get pods -o wide

# Pod details
kubectl describe pod <pod>

# Pod logs
kubectl logs <pod> --tail=100
kubectl logs <pod> -c <container> --tail=100
kubectl logs -f <pod>  # Follow

# Previous container logs
kubectl logs <pod> --previous

# Exec into pod
kubectl exec -it <pod> -- /bin/sh

# Port forward
kubectl port-forward <pod> 8080:80

# Copy files
kubectl cp <pod>:/path/file ./local/
kubectl cp ./local/file <pod>:/path/
```

### Deployment Operations
```bash
# Create deployment
kubectl create deployment nginx --image=nginx --replicas=3

# Scale
kubectl scale deployment nginx --replicas=5

# Update image
kubectl set image deployment/nginx nginx=nginx:1.25

# Rollout status
kubectl rollout status deployment/nginx

# Rollout history
kubectl rollout history deployment/nginx

# Rollback
kubectl rollout undo deployment/nginx
kubectl rollout undo deployment/nginx --to-revision=2

# Restart deployment
kubectl rollout restart deployment/nginx
```

### Service Operations
```bash
# Create service
kubectl expose deployment nginx --port=80 --type=ClusterIP

# List services
kubectl get svc -o wide

# Service endpoints
kubectl get endpoints

# Test service DNS
kubectl run tmp --rm -it --image=alpine -- nslookup nginx
```

### ConfigMaps & Secrets
```bash
# Create ConfigMap
kubectl create configmap myconfig --from-literal=key=value
kubectl create configmap myconfig --from-file=config.txt

# Create Secret
kubectl create secret generic mysecret --from-literal=password=secret123
kubectl create secret docker-registry regcred \
  --docker-server=registry.io \
  --docker-username=user \
  --docker-password=pass

# View (base64 decoded)
kubectl get secret mysecret -o jsonpath='{.data.password}' | base64 -d
```

### Namespace Operations
```bash
# List namespaces
kubectl get ns

# Create namespace
kubectl create ns myapp

# Delete namespace (careful!)
kubectl delete ns myapp

# Resources in namespace
kubectl get all -n myapp
```

### RBAC
```bash
# Create service account
kubectl create serviceaccount mysa

# Create role
kubectl create role myrole --verb=get,list,watch --resource=pods

# Create rolebinding
kubectl create rolebinding myrolebinding --role=myrole --serviceaccount=default:mysa

# Check permissions
kubectl auth can-i list pods --as=system:serviceaccount:default:mysa
kubectl auth can-i --list
```

## YAML Templates

### Deployment
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: myapp
  labels:
    app: myapp
spec:
  replicas: 3
  selector:
    matchLabels:
      app: myapp
  template:
    metadata:
      labels:
        app: myapp
    spec:
      containers:
      - name: myapp
        image: myapp:1.0
        ports:
        - containerPort: 8080
        resources:
          requests:
            cpu: "100m"
            memory: "128Mi"
          limits:
            cpu: "500m"
            memory: "512Mi"
        livenessProbe:
          httpGet:
            path: /health
            port: 8080
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 8080
          initialDelaySeconds: 5
          periodSeconds: 5
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: db-secret
              key: url
```

### Service + Ingress
```yaml
apiVersion: v1
kind: Service
metadata:
  name: myapp
spec:
  selector:
    app: myapp
  ports:
  - port: 80
    targetPort: 8080
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: myapp
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
spec:
  ingressClassName: nginx
  rules:
  - host: myapp.example.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: myapp
            port:
              number: 80
  tls:
  - hosts:
    - myapp.example.com
    secretName: myapp-tls
```

### StatefulSet with PVC
```yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
spec:
  serviceName: postgres
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
      - name: postgres
        image: postgres:15
        ports:
        - containerPort: 5432
        env:
        - name: POSTGRES_PASSWORD
          valueFrom:
            secretKeyRef:
              name: postgres-secret
              key: password
        volumeMounts:
        - name: data
          mountPath: /var/lib/postgresql/data
  volumeClaimTemplates:
  - metadata:
      name: data
    spec:
      accessModes: ["ReadWriteOnce"]
      storageClassName: local-path
      resources:
        requests:
          storage: 10Gi
```

### NetworkPolicy
```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-web-only
spec:
  podSelector:
    matchLabels:
      app: backend
  policyTypes:
  - Ingress
  ingress:
  - from:
    - podSelector:
        matchLabels:
          app: frontend
    ports:
    - protocol: TCP
      port: 8080
```

## Helm Operations

```bash
# Add repo
helm repo add bitnami https://charts.bitnami.com/bitnami
helm repo update

# Search charts
helm search repo nginx

# Install
helm install myrelease bitnami/nginx -n myns --create-namespace

# With values
helm install myrelease bitnami/nginx -f values.yaml

# Upgrade
helm upgrade myrelease bitnami/nginx --set replicaCount=3

# List releases
helm list -A

# Uninstall
helm uninstall myrelease -n myns

# Template (dry-run)
helm template myrelease bitnami/nginx -f values.yaml
```

## Troubleshooting

### Pod Issues
```bash
# Pod not starting
kubectl describe pod <pod>
kubectl get events --sort-by='.lastTimestamp' | tail -20

# CrashLoopBackOff
kubectl logs <pod> --previous
kubectl describe pod <pod> | grep -A 10 "Last State"

# ImagePullBackOff
kubectl describe pod <pod> | grep -A 5 "Events"

# Debug pod
kubectl run debug --rm -it --image=alpine -- /bin/sh
kubectl debug <pod> -it --image=busybox
```

### Network Issues
```bash
# Test DNS
kubectl run tmp --rm -it --image=alpine -- nslookup kubernetes.default

# Test service connectivity
kubectl run tmp --rm -it --image=alpine -- wget -qO- http://service-name

# Check endpoints
kubectl get endpoints <service>

# Check network policies
kubectl get networkpolicy -A
```

### Resource Issues
```bash
# Resource quotas
kubectl describe quota -n <ns>

# Limit ranges
kubectl describe limitrange -n <ns>

# PVC status
kubectl get pvc -A
kubectl describe pvc <pvc>
```

## k3s Specific

```bash
# Install k3s
curl -sfL https://get.k3s.io | sh -

# Get kubeconfig
sudo cat /etc/rancher/k3s/k3s.yaml

# Uninstall
/usr/local/bin/k3s-uninstall.sh

# Check k3s
sudo k3s kubectl get nodes
sudo systemctl status k3s
```

---

**Maintained by**: INSA Automation Corp
