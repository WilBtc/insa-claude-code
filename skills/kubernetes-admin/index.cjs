/**
 * Kubernetes Administration Skill
 * Cluster management, workloads, networking, storage, Helm
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

class KubernetesAdminSkill {
  constructor(options = {}) {
    this.contextBudget = options.contextBudget || 6000;
    this.defaultLimit = options.defaultLimit || 10;
  }

  /**
   * Get cluster info summary
   */
  async clusterInfo() {
    try {
      const info = execSync('kubectl cluster-info', { encoding: 'utf8', timeout: 10000 });
      const nodes = execSync('kubectl get nodes -o wide', { encoding: 'utf8', timeout: 10000 });
      const version = execSync('kubectl version --short 2>/dev/null || kubectl version', { encoding: 'utf8', timeout: 10000 });

      return {
        clusterInfo: info.trim(),
        nodes: nodes.trim().split('\n'),
        version: version.trim()
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * List resources with context-efficient output
   */
  async listResources({ resource, namespace = null, allNamespaces = false, limit = 15 } = {}) {
    try {
      const nsFlag = allNamespaces ? '-A' : (namespace ? `-n ${namespace}` : '');
      const output = execSync(
        `kubectl get ${resource} ${nsFlag} -o wide 2>/dev/null | head -${limit + 1}`,
        { encoding: 'utf8', timeout: 30000 }
      );

      const lines = output.trim().split('\n');
      const countCmd = allNamespaces ? '-A' : (namespace ? `-n ${namespace}` : '');
      const total = parseInt(
        execSync(`kubectl get ${resource} ${countCmd} --no-headers 2>/dev/null | wc -l`, { encoding: 'utf8' }).trim()
      );

      return {
        resources: lines,
        showing: Math.min(limit, lines.length - 1),
        total,
        hasMore: total > limit
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Get pod logs with filtering
   */
  async getPodLogs({ pod, namespace = 'default', container = null, tail = 100, errors_only = false } = {}) {
    try {
      const containerFlag = container ? `-c ${container}` : '';
      let cmd = `kubectl logs -n ${namespace} ${pod} ${containerFlag} --tail=${tail} 2>&1`;

      if (errors_only) {
        cmd += ' | grep -iE "(error|exception|fatal|critical|warn)" | head -50';
      }

      const output = execSync(cmd, { encoding: 'utf8', timeout: 30000 });
      return {
        logs: output.trim().split('\n').slice(0, 50),
        pod,
        namespace
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Describe resource
   */
  async describeResource({ resource, name, namespace = 'default' } = {}) {
    try {
      const output = execSync(
        `kubectl describe ${resource} ${name} -n ${namespace} 2>&1 | head -100`,
        { encoding: 'utf8', timeout: 30000 }
      );
      return { description: output.trim() };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Get recent events
   */
  async getEvents({ namespace = null, limit = 20 } = {}) {
    try {
      const nsFlag = namespace ? `-n ${namespace}` : '-A';
      const output = execSync(
        `kubectl get events ${nsFlag} --sort-by='.lastTimestamp' 2>/dev/null | tail -${limit}`,
        { encoding: 'utf8', timeout: 30000 }
      );
      return { events: output.trim().split('\n') };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Get resource usage (requires metrics-server)
   */
  async getResourceUsage({ type = 'pods', namespace = null, limit = 15 } = {}) {
    try {
      const nsFlag = namespace ? `-n ${namespace}` : '-A';
      const output = execSync(
        `kubectl top ${type} ${nsFlag} 2>/dev/null | head -${limit + 1}`,
        { encoding: 'utf8', timeout: 30000 }
      );
      return { usage: output.trim().split('\n') };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Generate Deployment YAML
   */
  generateDeployment({ name, image, replicas = 1, port = 8080, resources = {}, env = [] } = {}) {
    const deployment = {
      apiVersion: 'apps/v1',
      kind: 'Deployment',
      metadata: {
        name,
        labels: { app: name }
      },
      spec: {
        replicas,
        selector: {
          matchLabels: { app: name }
        },
        template: {
          metadata: {
            labels: { app: name }
          },
          spec: {
            containers: [{
              name,
              image,
              ports: [{ containerPort: port }],
              resources: {
                requests: {
                  cpu: resources.cpuRequest || '100m',
                  memory: resources.memoryRequest || '128Mi'
                },
                limits: {
                  cpu: resources.cpuLimit || '500m',
                  memory: resources.memoryLimit || '512Mi'
                }
              },
              livenessProbe: {
                httpGet: { path: '/health', port },
                initialDelaySeconds: 30,
                periodSeconds: 10
              },
              readinessProbe: {
                httpGet: { path: '/ready', port },
                initialDelaySeconds: 5,
                periodSeconds: 5
              }
            }]
          }
        }
      }
    };

    if (env.length > 0) {
      deployment.spec.template.spec.containers[0].env = env;
    }

    return this._toYaml(deployment);
  }

  /**
   * Generate Service YAML
   */
  generateService({ name, port = 80, targetPort = 8080, type = 'ClusterIP' } = {}) {
    const service = {
      apiVersion: 'v1',
      kind: 'Service',
      metadata: { name },
      spec: {
        type,
        selector: { app: name },
        ports: [{
          port,
          targetPort,
          protocol: 'TCP'
        }]
      }
    };

    return this._toYaml(service);
  }

  /**
   * Generate Ingress YAML
   */
  generateIngress({ name, host, serviceName, servicePort = 80, tls = false } = {}) {
    const ingress = {
      apiVersion: 'networking.k8s.io/v1',
      kind: 'Ingress',
      metadata: {
        name,
        annotations: {
          'nginx.ingress.kubernetes.io/rewrite-target': '/'
        }
      },
      spec: {
        ingressClassName: 'nginx',
        rules: [{
          host,
          http: {
            paths: [{
              path: '/',
              pathType: 'Prefix',
              backend: {
                service: {
                  name: serviceName,
                  port: { number: servicePort }
                }
              }
            }]
          }
        }]
      }
    };

    if (tls) {
      ingress.spec.tls = [{
        hosts: [host],
        secretName: `${name}-tls`
      }];
    }

    return this._toYaml(ingress);
  }

  /**
   * Generate ConfigMap YAML
   */
  generateConfigMap({ name, data = {}, namespace = 'default' } = {}) {
    const configMap = {
      apiVersion: 'v1',
      kind: 'ConfigMap',
      metadata: { name, namespace },
      data
    };

    return this._toYaml(configMap);
  }

  /**
   * Generate Secret YAML
   */
  generateSecret({ name, data = {}, type = 'Opaque', namespace = 'default' } = {}) {
    const encodedData = {};
    for (const [key, value] of Object.entries(data)) {
      encodedData[key] = Buffer.from(value).toString('base64');
    }

    const secret = {
      apiVersion: 'v1',
      kind: 'Secret',
      metadata: { name, namespace },
      type,
      data: encodedData
    };

    return this._toYaml(secret);
  }

  /**
   * Generate PVC YAML
   */
  generatePVC({ name, storage = '10Gi', storageClass = 'local-path', accessMode = 'ReadWriteOnce' } = {}) {
    const pvc = {
      apiVersion: 'v1',
      kind: 'PersistentVolumeClaim',
      metadata: { name },
      spec: {
        accessModes: [accessMode],
        storageClassName: storageClass,
        resources: {
          requests: { storage }
        }
      }
    };

    return this._toYaml(pvc);
  }

  /**
   * Generate NetworkPolicy YAML
   */
  generateNetworkPolicy({ name, podSelector, allowFrom = [], allowPorts = [] } = {}) {
    const policy = {
      apiVersion: 'networking.k8s.io/v1',
      kind: 'NetworkPolicy',
      metadata: { name },
      spec: {
        podSelector: {
          matchLabels: podSelector
        },
        policyTypes: ['Ingress'],
        ingress: [{
          from: allowFrom.map(selector => ({
            podSelector: { matchLabels: selector }
          })),
          ports: allowPorts.map(port => ({
            protocol: 'TCP',
            port
          }))
        }]
      }
    };

    return this._toYaml(policy);
  }

  /**
   * Helm operations
   */
  async helmList({ namespace = null, allNamespaces = false } = {}) {
    try {
      const nsFlag = allNamespaces ? '-A' : (namespace ? `-n ${namespace}` : '');
      const output = execSync(
        `helm list ${nsFlag} 2>/dev/null`,
        { encoding: 'utf8', timeout: 30000 }
      );
      return { releases: output.trim().split('\n') };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Generate Helm install command
   */
  helmInstallCommand({ release, chart, namespace = 'default', values = {}, repo = null } = {}) {
    let cmd = `helm install ${release} ${chart} -n ${namespace} --create-namespace`;

    if (repo) {
      cmd = `helm repo add ${release}-repo ${repo} && helm repo update && ${cmd}`;
    }

    for (const [key, value] of Object.entries(values)) {
      cmd += ` --set ${key}=${value}`;
    }

    return { command: cmd };
  }

  /**
   * Rollout operations
   */
  async rolloutStatus({ deployment, namespace = 'default' } = {}) {
    try {
      const status = execSync(
        `kubectl rollout status deployment/${deployment} -n ${namespace} --timeout=5s 2>&1`,
        { encoding: 'utf8', timeout: 10000 }
      );
      const history = execSync(
        `kubectl rollout history deployment/${deployment} -n ${namespace} 2>&1 | tail -5`,
        { encoding: 'utf8', timeout: 10000 }
      );

      return {
        status: status.trim(),
        history: history.trim().split('\n')
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Scale deployment
   */
  async scaleDeployment({ deployment, replicas, namespace = 'default' } = {}) {
    try {
      const output = execSync(
        `kubectl scale deployment/${deployment} --replicas=${replicas} -n ${namespace}`,
        { encoding: 'utf8', timeout: 30000 }
      );
      return { success: true, output: output.trim() };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Check RBAC permissions
   */
  async canI({ verb, resource, namespace = null, serviceAccount = null } = {}) {
    try {
      let cmd = `kubectl auth can-i ${verb} ${resource}`;
      if (namespace) cmd += ` -n ${namespace}`;
      if (serviceAccount) cmd += ` --as=system:serviceaccount:${namespace}:${serviceAccount}`;

      const output = execSync(cmd, { encoding: 'utf8', timeout: 10000 });
      return { allowed: output.trim() === 'yes' };
    } catch (error) {
      return { allowed: false, error: error.message };
    }
  }

  /**
   * Troubleshooting helper
   */
  async troubleshootPod({ pod, namespace = 'default' } = {}) {
    const results = {};

    try {
      // Get pod status
      results.status = execSync(
        `kubectl get pod ${pod} -n ${namespace} -o jsonpath='{.status.phase}'`,
        { encoding: 'utf8', timeout: 10000 }
      ).trim();

      // Get events
      results.events = execSync(
        `kubectl get events -n ${namespace} --field-selector involvedObject.name=${pod} --sort-by='.lastTimestamp' | tail -5`,
        { encoding: 'utf8', timeout: 10000 }
      ).trim().split('\n');

      // Get container statuses
      results.containers = execSync(
        `kubectl get pod ${pod} -n ${namespace} -o jsonpath='{range .status.containerStatuses[*]}{.name}: {.state}{\"\\n\"}{end}'`,
        { encoding: 'utf8', timeout: 10000 }
      ).trim();

      // Recent logs (errors only)
      try {
        results.recentErrors = execSync(
          `kubectl logs ${pod} -n ${namespace} --tail=50 2>&1 | grep -iE "(error|exception|fatal)" | tail -10`,
          { encoding: 'utf8', timeout: 10000 }
        ).trim().split('\n');
      } catch (e) {
        results.recentErrors = ['No errors found or unable to fetch logs'];
      }

      return results;
    } catch (error) {
      return { error: error.message, partialResults: results };
    }
  }

  _toYaml(obj, indent = 0) {
    let yaml = '';
    const spaces = '  '.repeat(indent);

    for (const [key, value] of Object.entries(obj)) {
      if (value === null || value === undefined) continue;

      if (Array.isArray(value)) {
        yaml += `${spaces}${key}:\n`;
        value.forEach(item => {
          if (typeof item === 'object') {
            yaml += `${spaces}- `;
            const itemYaml = this._toYaml(item, 0).trim();
            const lines = itemYaml.split('\n');
            yaml += lines[0] + '\n';
            lines.slice(1).forEach(line => {
              yaml += `${spaces}  ${line}\n`;
            });
          } else {
            yaml += `${spaces}- ${item}\n`;
          }
        });
      } else if (typeof value === 'object') {
        yaml += `${spaces}${key}:\n`;
        yaml += this._toYaml(value, indent + 1);
      } else if (typeof value === 'string' && value.includes('\n')) {
        yaml += `${spaces}${key}: |\n`;
        value.split('\n').forEach(line => {
          yaml += `${spaces}  ${line}\n`;
        });
      } else {
        yaml += `${spaces}${key}: ${value}\n`;
      }
    }

    return yaml;
  }
}

module.exports = KubernetesAdminSkill;
