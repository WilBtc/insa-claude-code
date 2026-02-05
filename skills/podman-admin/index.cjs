/**
 * Podman Administration Skill
 * Rootless containers, pods, systemd integration, Buildah/Skopeo
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

class PodmanAdminSkill {
  constructor(options = {}) {
    this.contextBudget = options.contextBudget || 5000;
    this.defaultLimit = options.defaultLimit || 10;
  }

  /**
   * List containers with context-efficient output
   */
  async listContainers({ all = false, limit = 10, pod = null } = {}) {
    const allFlag = all ? '-a' : '';
    const podFilter = pod ? `--filter pod=${pod}` : '';

    try {
      const output = execSync(
        `podman ps ${allFlag} ${podFilter} --format "table {{.Names}}\t{{.Status}}\t{{.Image}}\t{{.Ports}}" | head -${limit + 1}`,
        { encoding: 'utf8', timeout: 30000 }
      );

      const lines = output.trim().split('\n');
      const total = parseInt(execSync(`podman ps ${allFlag} ${podFilter} -q | wc -l`, { encoding: 'utf8' }).trim());

      return {
        containers: lines.slice(1),
        showing: Math.min(limit, lines.length - 1),
        total,
        hasMore: total > limit
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * List pods
   */
  async listPods({ limit = 10 } = {}) {
    try {
      const output = execSync(
        `podman pod ps --format "table {{.Name}}\t{{.Status}}\t{{.Containers}}\t{{.Infra}}" | head -${limit + 1}`,
        { encoding: 'utf8', timeout: 30000 }
      );

      const lines = output.trim().split('\n');
      return {
        pods: lines.slice(1),
        showing: Math.min(limit, lines.length - 1)
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Create a pod
   */
  async createPod({ name, ports = [], network = null } = {}) {
    try {
      let cmd = `podman pod create --name ${name}`;

      ports.forEach(p => {
        cmd += ` -p ${p}`;
      });

      if (network) {
        cmd += ` --network ${network}`;
      }

      const output = execSync(cmd, { encoding: 'utf8', timeout: 30000 });
      return { success: true, podId: output.trim() };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Generate Kubernetes YAML from pod/container
   */
  async generateKubeYaml({ target, type = 'pod' } = {}) {
    try {
      const output = execSync(
        `podman generate kube ${target}`,
        { encoding: 'utf8', timeout: 30000 }
      );
      return { yaml: output };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Play Kubernetes YAML
   */
  async playKube({ yamlFile, down = false } = {}) {
    try {
      const action = down ? '--down' : '';
      const output = execSync(
        `podman play kube ${action} ${yamlFile}`,
        { encoding: 'utf8', timeout: 60000 }
      );
      return { success: true, output: output.trim() };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Generate systemd unit file
   */
  generateSystemdUnit({ container, newContainer = true, restart = 'always' } = {}) {
    const newFlag = newContainer ? '--new' : '';

    try {
      const output = execSync(
        `podman generate systemd ${newFlag} --name ${container} --restart-policy=${restart}`,
        { encoding: 'utf8', timeout: 30000 }
      );
      return { unit: output };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Generate Quadlet container file (Podman 4.4+)
   */
  generateQuadlet({ name, image, ports = [], volumes = [], environment = {} } = {}) {
    let quadlet = `[Unit]
Description=${name} container

[Container]
Image=${image}
ContainerName=${name}
`;

    ports.forEach(p => {
      quadlet += `PublishPort=${p}\n`;
    });

    volumes.forEach(v => {
      quadlet += `Volume=${v}\n`;
    });

    Object.entries(environment).forEach(([k, v]) => {
      quadlet += `Environment=${k}=${v}\n`;
    });

    quadlet += `
[Service]
Restart=always
TimeoutStartSec=300

[Install]
WantedBy=default.target
`;

    return {
      filename: `${name}.container`,
      content: quadlet,
      installPath: `~/.config/containers/systemd/${name}.container`
    };
  }

  /**
   * Buildah build command generator
   */
  buildahBuild({ dockerfile = 'Dockerfile', tag, context = '.', layers = true } = {}) {
    const layersFlag = layers ? '--layers' : '';
    return {
      command: `buildah bud ${layersFlag} -t ${tag} -f ${dockerfile} ${context}`,
      description: 'Build OCI image with Buildah'
    };
  }

  /**
   * Skopeo inspect remote image
   */
  async skopeoInspect({ image } = {}) {
    try {
      const output = execSync(
        `skopeo inspect docker://${image}`,
        { encoding: 'utf8', timeout: 30000 }
      );
      const info = JSON.parse(output);
      return {
        digest: info.Digest,
        created: info.Created,
        architecture: info.Architecture,
        os: info.Os,
        labels: info.Labels,
        layers: info.Layers?.length || 0
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Skopeo copy command generator
   */
  skopeoCopy({ source, destination, preserveDigests = true } = {}) {
    const digestFlag = preserveDigests ? '--preserve-digests' : '';
    return {
      command: `skopeo copy ${digestFlag} docker://${source} docker://${destination}`,
      description: 'Copy image between registries'
    };
  }

  /**
   * Get container stats
   */
  async getStats({ container = null, limit = 10 } = {}) {
    try {
      const target = container || '';
      const output = execSync(
        `podman stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}\t{{.BlockIO}}" ${target} | head -${limit + 1}`,
        { encoding: 'utf8', timeout: 30000 }
      );

      return {
        stats: output.trim().split('\n'),
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Get logs with filtering
   */
  async getLogs({ container, tail = 100, errors_only = false } = {}) {
    try {
      let cmd = `podman logs --tail ${tail} ${container} 2>&1`;

      if (errors_only) {
        cmd += ' | grep -iE "(error|exception|fatal|critical|warn)" | head -50';
      }

      const output = execSync(cmd, { encoding: 'utf8', timeout: 30000 });
      return {
        logs: output.trim().split('\n').slice(0, 50),
        container
      };
    } catch (error) {
      return { error: error.message };
    }
  }

  /**
   * Setup rootless configuration
   */
  generateRootlessConfig() {
    const storageConf = `[storage]
driver = "overlay"
graphroot = "$HOME/.local/share/containers/storage"
runroot = "/run/user/$UID/containers"

[storage.options.overlay]
mount_program = "/usr/bin/fuse-overlayfs"
`;

    const registriesConf = `unqualified-search-registries = ["docker.io", "quay.io", "ghcr.io"]

[[registry]]
location = "docker.io"

[[registry.mirror]]
location = "mirror.gcr.io"
`;

    return {
      storage: {
        path: '~/.config/containers/storage.conf',
        content: storageConf
      },
      registries: {
        path: '~/.config/containers/registries.conf',
        content: registriesConf
      },
      commands: [
        'mkdir -p ~/.config/containers',
        'cat /etc/subuid | grep $USER  # Check subuid mapping',
        'cat /etc/subgid | grep $USER  # Check subgid mapping',
        'podman system migrate  # Apply changes'
      ]
    };
  }

  /**
   * Pod compose from docker-compose
   */
  async composeUp({ file = 'docker-compose.yml', projectName = null } = {}) {
    try {
      const nameFlag = projectName ? `-p ${projectName}` : '';
      const output = execSync(
        `podman-compose ${nameFlag} -f ${file} up -d`,
        { encoding: 'utf8', timeout: 120000 }
      );
      return { success: true, output: output.trim() };
    } catch (error) {
      // Try with podman compose (v4+)
      try {
        const nameFlag = projectName ? `-p ${projectName}` : '';
        const output = execSync(
          `podman compose ${nameFlag} -f ${file} up -d`,
          { encoding: 'utf8', timeout: 120000 }
        );
        return { success: true, output: output.trim() };
      } catch (e) {
        return { error: error.message };
      }
    }
  }

  /**
   * Enable podman socket for Docker compatibility
   */
  getSocketCommands() {
    return {
      userSocket: {
        enable: 'systemctl --user enable --now podman.socket',
        status: 'systemctl --user status podman.socket',
        path: '/run/user/$(id -u)/podman/podman.sock'
      },
      rootSocket: {
        enable: 'sudo systemctl enable --now podman.socket',
        status: 'sudo systemctl status podman.socket',
        path: '/run/podman/podman.sock'
      },
      dockerAlias: 'export DOCKER_HOST=unix:///run/user/$(id -u)/podman/podman.sock'
    };
  }
}

module.exports = PodmanAdminSkill;
