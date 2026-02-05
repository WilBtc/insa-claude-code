#!/usr/bin/env node

/**
 * Docker Admin Skill - Full Admin Control for Claude Code
 *
 * Features:
 * - Container lifecycle management
 * - Docker Compose stack operations
 * - Network management
 * - Volume management
 * - Image management
 * - Health monitoring & auto-healing
 * - Resource optimization
 *
 * CLI Usage: node docker-admin.cjs <command> [options]
 */

const { exec, spawn } = require('child_process');
const { promisify } = require('util');
const fs = require('fs').promises;
const path = require('path');
const execAsync = promisify(exec);

class DockerAdmin {
  constructor(options = {}) {
    this.host = options.host || 'local';
    this.cache = new Map();
    this.cacheTTL = options.cacheTTL || 300000; // 5 minutes
    this.composeFiles = new Map(); // Track compose file locations
  }

  // ============================================
  // CONTAINER MANAGEMENT
  // ============================================

  /**
   * List all containers with rich metadata
   */
  async listContainers(params = {}) {
    const { all = true, limit = 50, filter = null, format = 'table' } = params;

    try {
      let cmd = 'docker ps';
      if (all) cmd += ' -a';
      cmd += ' --format "{{.ID}}|{{.Names}}|{{.Image}}|{{.Status}}|{{.State}}|{{.Ports}}|{{.Size}}|{{.CreatedAt}}"';

      const { stdout } = await execAsync(cmd);
      const lines = stdout.trim().split('\n').filter(l => l);

      let containers = lines.map(line => {
        const [id, name, image, status, state, ports, size, created] = line.split('|');
        return {
          id: id?.trim(),
          name: name?.trim(),
          image: image?.trim(),
          status: status?.trim(),
          state: state?.trim()?.toLowerCase(),
          ports: ports ? ports.split(',').map(p => p.trim()).filter(p => p) : [],
          size: size?.trim(),
          created: created?.trim()
        };
      });

      if (filter) {
        containers = containers.filter(c =>
          c.name?.includes(filter) || c.image?.includes(filter) || c.state?.includes(filter)
        );
      }

      const limited = containers.slice(0, limit);

      // Group by stack/project
      const stacks = this.groupByStack(limited);

      return {
        success: true,
        total: containers.length,
        showing: limited.length,
        stacks,
        containers: limited,
        summary: {
          running: containers.filter(c => c.state === 'running').length,
          stopped: containers.filter(c => c.state === 'exited').length,
          restarting: containers.filter(c => c.state === 'restarting').length,
          unhealthy: containers.filter(c => c.status?.includes('unhealthy')).length
        }
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get detailed container inspection
   */
  async inspectContainer(containerId) {
    try {
      const { stdout } = await execAsync(`docker inspect ${containerId}`);
      const data = JSON.parse(stdout)[0];

      return {
        success: true,
        container: {
          id: data.Id,
          name: data.Name.replace('/', ''),
          image: data.Config.Image,
          state: data.State,
          config: {
            env: data.Config.Env,
            cmd: data.Config.Cmd,
            entrypoint: data.Config.Entrypoint,
            workingDir: data.Config.WorkingDir,
            labels: data.Config.Labels
          },
          network: {
            mode: data.HostConfig.NetworkMode,
            ports: data.NetworkSettings.Ports,
            networks: Object.keys(data.NetworkSettings.Networks || {})
          },
          mounts: data.Mounts,
          resources: {
            memory: data.HostConfig.Memory,
            cpuShares: data.HostConfig.CpuShares,
            cpuQuota: data.HostConfig.CpuQuota
          },
          restartPolicy: data.HostConfig.RestartPolicy,
          healthcheck: data.Config.Healthcheck
        }
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Container lifecycle operations
   */
  async containerAction(containerId, action, options = {}) {
    const validActions = ['start', 'stop', 'restart', 'pause', 'unpause', 'kill', 'remove'];
    if (!validActions.includes(action)) {
      return { success: false, error: `Invalid action: ${action}` };
    }

    try {
      let cmd = `docker ${action} ${containerId}`;
      if (action === 'remove' && options.force) cmd += ' -f';
      if (action === 'remove' && options.volumes) cmd += ' -v';
      if (action === 'stop' && options.timeout) cmd += ` -t ${options.timeout}`;

      await execAsync(cmd);
      return {
        success: true,
        action,
        containerId,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Batch container operations
   */
  async batchAction(containerIds, action, options = {}) {
    const results = await Promise.allSettled(
      containerIds.map(id => this.containerAction(id, action, options))
    );

    return {
      success: true,
      action,
      results: results.map((r, i) => ({
        containerId: containerIds[i],
        status: r.status,
        result: r.status === 'fulfilled' ? r.value : { error: r.reason?.message }
      }))
    };
  }

  /**
   * Execute command in container
   */
  async exec(containerId, command, options = {}) {
    const { interactive = false, tty = false, user = null, workdir = null } = options;

    try {
      let cmd = `docker exec`;
      if (interactive) cmd += ' -i';
      if (tty) cmd += ' -t';
      if (user) cmd += ` -u ${user}`;
      if (workdir) cmd += ` -w ${workdir}`;
      cmd += ` ${containerId} ${command}`;

      const { stdout, stderr } = await execAsync(cmd, { timeout: 60000 });
      return { success: true, stdout, stderr };
    } catch (error) {
      return { success: false, error: error.message, stderr: error.stderr };
    }
  }

  // ============================================
  // DOCKER COMPOSE MANAGEMENT
  // ============================================

  /**
   * Discover all compose files on the system
   */
  async discoverComposeFiles(searchPaths = ['/home/wil']) {
    try {
      const patterns = ['docker-compose.yml', 'docker-compose.yaml', 'compose.yml', 'compose.yaml'];
      const findCmd = searchPaths.map(p =>
        `find ${p} -maxdepth 4 -type f \\( ${patterns.map(pat => `-name "${pat}"`).join(' -o ')} \\) 2>/dev/null`
      ).join(' && ');

      const { stdout } = await execAsync(findCmd);
      const files = stdout.trim().split('\n').filter(f => f);

      const stacks = await Promise.all(files.map(async (file) => {
        const dir = path.dirname(file);
        const name = path.basename(dir);

        // Try to get stack status
        let status = 'unknown';
        try {
          const { stdout: psOut } = await execAsync(`docker compose -f "${file}" ps --format json 2>/dev/null`);
          const containers = psOut.trim().split('\n').filter(l => l).map(l => {
            try { return JSON.parse(l); } catch { return null; }
          }).filter(c => c);

          if (containers.length === 0) {
            status = 'stopped';
          } else if (containers.every(c => c.State === 'running')) {
            status = 'running';
          } else if (containers.some(c => c.State === 'running')) {
            status = 'partial';
          } else {
            status = 'stopped';
          }
        } catch {
          status = 'unknown';
        }

        this.composeFiles.set(name, file);
        return { name, file, dir, status };
      }));

      return { success: true, stacks };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Compose stack operations
   */
  async composeAction(stackNameOrFile, action, options = {}) {
    const validActions = ['up', 'down', 'restart', 'pull', 'build', 'logs', 'ps', 'config'];
    if (!validActions.includes(action)) {
      return { success: false, error: `Invalid action: ${action}` };
    }

    // Resolve file path
    let file = stackNameOrFile;
    if (!stackNameOrFile.endsWith('.yml') && !stackNameOrFile.endsWith('.yaml')) {
      file = this.composeFiles.get(stackNameOrFile);
      if (!file) {
        // Try to find it
        const discovery = await this.discoverComposeFiles();
        const stack = discovery.stacks?.find(s => s.name === stackNameOrFile);
        file = stack?.file;
      }
    }

    if (!file) {
      return { success: false, error: `Stack not found: ${stackNameOrFile}` };
    }

    try {
      let cmd = `docker compose -f "${file}" ${action}`;

      if (action === 'up') {
        cmd += ' -d';
        if (options.build) cmd += ' --build';
        if (options.forceRecreate) cmd += ' --force-recreate';
        if (options.removeOrphans) cmd += ' --remove-orphans';
      }
      if (action === 'down') {
        if (options.volumes) cmd += ' -v';
        if (options.removeOrphans) cmd += ' --remove-orphans';
      }
      if (action === 'logs') {
        cmd += ` --tail ${options.tail || 50}`;
        if (options.follow) cmd += ' -f';
      }
      if (action === 'pull') {
        if (options.quiet) cmd += ' -q';
      }

      const { stdout, stderr } = await execAsync(cmd, { timeout: 300000 }); // 5 min timeout
      return { success: true, action, file, stdout, stderr };
    } catch (error) {
      return { success: false, error: error.message, stderr: error.stderr };
    }
  }

  // ============================================
  // NETWORK MANAGEMENT
  // ============================================

  /**
   * List networks
   */
  async listNetworks(options = {}) {
    try {
      const { stdout } = await execAsync('docker network ls --format "{{.ID}}|{{.Name}}|{{.Driver}}|{{.Scope}}"');
      const networks = stdout.trim().split('\n').map(line => {
        const [id, name, driver, scope] = line.split('|');
        return { id, name, driver, scope };
      });

      return { success: true, networks };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Network operations
   */
  async networkAction(action, params = {}) {
    try {
      let cmd;
      switch (action) {
        case 'create':
          cmd = `docker network create ${params.driver ? `--driver ${params.driver}` : ''} ${params.name}`;
          break;
        case 'remove':
          cmd = `docker network rm ${params.name}`;
          break;
        case 'connect':
          cmd = `docker network connect ${params.network} ${params.container}`;
          break;
        case 'disconnect':
          cmd = `docker network disconnect ${params.network} ${params.container}`;
          break;
        case 'inspect':
          const { stdout } = await execAsync(`docker network inspect ${params.name}`);
          return { success: true, data: JSON.parse(stdout)[0] };
        case 'prune':
          cmd = 'docker network prune -f';
          break;
        default:
          return { success: false, error: `Invalid action: ${action}` };
      }

      const { stdout } = await execAsync(cmd);
      return { success: true, action, output: stdout.trim() };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // ============================================
  // VOLUME MANAGEMENT
  // ============================================

  /**
   * List volumes
   */
  async listVolumes(options = {}) {
    try {
      const { stdout } = await execAsync('docker volume ls --format "{{.Name}}|{{.Driver}}|{{.Mountpoint}}"');
      const volumes = stdout.trim().split('\n').filter(l => l).map(line => {
        const [name, driver, mountpoint] = line.split('|');
        return { name, driver, mountpoint };
      });

      return { success: true, volumes, count: volumes.length };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Volume operations
   */
  async volumeAction(action, params = {}) {
    try {
      let cmd;
      switch (action) {
        case 'create':
          cmd = `docker volume create ${params.name}`;
          break;
        case 'remove':
          cmd = `docker volume rm ${params.force ? '-f' : ''} ${params.name}`;
          break;
        case 'inspect':
          const { stdout } = await execAsync(`docker volume inspect ${params.name}`);
          return { success: true, data: JSON.parse(stdout)[0] };
        case 'prune':
          cmd = 'docker volume prune -f';
          break;
        default:
          return { success: false, error: `Invalid action: ${action}` };
      }

      const { stdout } = await execAsync(cmd);
      return { success: true, action, output: stdout.trim() };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // ============================================
  // IMAGE MANAGEMENT
  // ============================================

  /**
   * List images
   */
  async listImages(options = {}) {
    try {
      const cmd = `docker images --format "{{.Repository}}|{{.Tag}}|{{.ID}}|{{.Size}}|{{.CreatedAt}}"`;
      const { stdout } = await execAsync(cmd);

      const images = stdout.trim().split('\n').filter(l => l).map(line => {
        const [repository, tag, id, size, created] = line.split('|');
        return { repository, tag, id, size, created };
      });

      return { success: true, images, count: images.length };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Image operations
   */
  async imageAction(action, params = {}) {
    try {
      let cmd;
      switch (action) {
        case 'pull':
          cmd = `docker pull ${params.image}`;
          break;
        case 'remove':
          cmd = `docker rmi ${params.force ? '-f' : ''} ${params.image}`;
          break;
        case 'prune':
          cmd = `docker image prune ${params.all ? '-a' : ''} -f`;
          break;
        case 'tag':
          cmd = `docker tag ${params.source} ${params.target}`;
          break;
        default:
          return { success: false, error: `Invalid action: ${action}` };
      }

      const { stdout, stderr } = await execAsync(cmd, { timeout: 600000 }); // 10 min for pulls
      return { success: true, action, stdout, stderr };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // ============================================
  // HEALTH & MONITORING
  // ============================================

  /**
   * Get container resource stats
   */
  async getStats(containerIds = []) {
    try {
      const target = containerIds.length ? containerIds.join(' ') : '';
      const cmd = `docker stats --no-stream --format "{{.Container}}|{{.Name}}|{{.CPUPerc}}|{{.MemUsage}}|{{.MemPerc}}|{{.NetIO}}|{{.BlockIO}}|{{.PIDs}}" ${target}`;

      const { stdout } = await execAsync(cmd);
      const stats = stdout.trim().split('\n').map(line => {
        const [id, name, cpu, memUsage, memPerc, netIO, blockIO, pids] = line.split('|');
        return {
          id, name,
          cpu: parseFloat(cpu) || 0,
          memory: { usage: memUsage, percent: parseFloat(memPerc) || 0 },
          network: this.parseIO(netIO),
          disk: this.parseIO(blockIO),
          pids: parseInt(pids) || 0
        };
      });

      // Identify issues
      const issues = stats.filter(s => s.cpu > 90 || s.memory.percent > 90);

      return {
        success: true,
        stats,
        issues,
        summary: {
          totalCPU: stats.reduce((a, s) => a + s.cpu, 0).toFixed(1) + '%',
          avgMemory: (stats.reduce((a, s) => a + s.memory.percent, 0) / stats.length).toFixed(1) + '%',
          issueCount: issues.length
        }
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Health check all containers
   */
  async healthCheck() {
    try {
      const containers = await this.listContainers({ all: true });
      if (!containers.success) return containers;

      const issues = [];

      // Check for restarting containers
      const restarting = containers.containers.filter(c => c.state === 'restarting');
      if (restarting.length > 0) {
        issues.push({
          type: 'restarting',
          severity: 'high',
          containers: restarting.map(c => c.name),
          recommendation: 'Check logs for crash loops'
        });
      }

      // Check for unhealthy containers
      const unhealthy = containers.containers.filter(c => c.status?.includes('unhealthy'));
      if (unhealthy.length > 0) {
        issues.push({
          type: 'unhealthy',
          severity: 'high',
          containers: unhealthy.map(c => c.name),
          recommendation: 'Restart or investigate health check failures'
        });
      }

      // Check for exited containers that should be running
      const exited = containers.containers.filter(c =>
        c.state === 'exited' && !c.status?.includes('Exited (0)')
      );
      if (exited.length > 0) {
        issues.push({
          type: 'crashed',
          severity: 'medium',
          containers: exited.map(c => c.name),
          recommendation: 'Check logs for crash reason'
        });
      }

      // Get resource stats for running containers
      const running = containers.containers.filter(c => c.state === 'running');
      if (running.length > 0) {
        const stats = await this.getStats(running.map(c => c.name));
        if (stats.success && stats.issues.length > 0) {
          issues.push({
            type: 'high_resource',
            severity: 'medium',
            containers: stats.issues.map(i => i.name),
            recommendation: 'Consider resource limits or scaling'
          });
        }
      }

      return {
        success: true,
        healthy: issues.length === 0,
        summary: containers.summary,
        issues
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Auto-heal containers with issues
   */
  async autoHeal(options = {}) {
    const { dryRun = false, restartRestarting = true, restartUnhealthy = true } = options;

    try {
      const health = await this.healthCheck();
      if (!health.success) return health;

      const actions = [];

      for (const issue of health.issues) {
        if (issue.type === 'restarting' && restartRestarting) {
          for (const container of issue.containers) {
            if (!dryRun) {
              await this.containerAction(container, 'restart');
            }
            actions.push({ container, action: 'restart', reason: 'stuck in restarting' });
          }
        }

        if (issue.type === 'unhealthy' && restartUnhealthy) {
          for (const container of issue.containers) {
            if (!dryRun) {
              await this.containerAction(container, 'restart');
            }
            actions.push({ container, action: 'restart', reason: 'unhealthy' });
          }
        }
      }

      return {
        success: true,
        dryRun,
        actionsPerformed: actions.length,
        actions
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // ============================================
  // BACKUP & RESTORE
  // ============================================

  /**
   * Backup container/volume data
   */
  async backup(params = {}) {
    const {
      type = 'volume', // 'volume' | 'container' | 'compose'
      name,
      destination = '/home/wil/backups/docker',
      compress = true
    } = params;

    try {
      // Ensure backup directory exists
      await execAsync(`mkdir -p ${destination}`);

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      let backupFile;
      let cmd;

      switch (type) {
        case 'volume':
          backupFile = `${destination}/${name}_volume_${timestamp}.tar${compress ? '.gz' : ''}`;
          // Create a temporary container to backup the volume
          cmd = `docker run --rm -v ${name}:/source -v ${destination}:/backup alpine tar ${compress ? 'czf' : 'cf'} /backup/${path.basename(backupFile)} -C /source .`;
          break;

        case 'container':
          backupFile = `${destination}/${name}_container_${timestamp}.tar`;
          cmd = `docker export ${name} > ${backupFile}`;
          if (compress) {
            cmd += ` && gzip ${backupFile}`;
            backupFile += '.gz';
          }
          break;

        case 'compose':
          // Backup entire compose stack (volumes + config)
          const stackDir = `${destination}/${name}_stack_${timestamp}`;
          await execAsync(`mkdir -p ${stackDir}`);

          // Find compose file
          const stacks = await this.discoverComposeFiles();
          const stack = stacks.stacks?.find(s => s.name === name);
          if (!stack) {
            return { success: false, error: `Stack not found: ${name}` };
          }

          // Copy compose file
          await execAsync(`cp "${stack.file}" "${stackDir}/"`);

          // Get volumes used by stack
          const { stdout: psOut } = await execAsync(`docker compose -f "${stack.file}" ps -q 2>/dev/null`);
          const containerIds = psOut.trim().split('\n').filter(l => l);

          // Backup each container's volumes
          for (const cid of containerIds) {
            const { stdout: inspectOut } = await execAsync(`docker inspect ${cid} --format '{{json .Mounts}}'`);
            const mounts = JSON.parse(inspectOut);
            for (const mount of mounts.filter(m => m.Type === 'volume')) {
              await this.backup({
                type: 'volume',
                name: mount.Name,
                destination: stackDir,
                compress
              });
            }
          }

          backupFile = stackDir;
          cmd = 'echo "Stack backup complete"';
          break;

        default:
          return { success: false, error: `Invalid backup type: ${type}` };
      }

      await execAsync(cmd, { timeout: 600000 }); // 10 min timeout

      // Get backup size
      const { stdout: sizeOut } = await execAsync(`du -sh "${backupFile}" | cut -f1`);

      return {
        success: true,
        backup: {
          type,
          name,
          file: backupFile,
          size: sizeOut.trim(),
          timestamp
        }
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Restore from backup
   */
  async restore(params = {}) {
    const {
      type = 'volume',
      backupFile,
      targetName // Optional: restore to different name
    } = params;

    try {
      if (!backupFile) {
        return { success: false, error: 'backupFile is required' };
      }

      // Check if backup exists
      await fs.access(backupFile);

      let cmd;
      const isCompressed = backupFile.endsWith('.gz');

      switch (type) {
        case 'volume':
          const volumeName = targetName || path.basename(backupFile).split('_volume_')[0];
          // Create volume if it doesn't exist
          await execAsync(`docker volume create ${volumeName} 2>/dev/null || true`);
          // Restore
          cmd = `docker run --rm -v ${volumeName}:/target -v ${path.dirname(backupFile)}:/backup alpine sh -c "cd /target && tar ${isCompressed ? 'xzf' : 'xf'} /backup/${path.basename(backupFile)}"`;
          break;

        case 'container':
          const containerName = targetName || path.basename(backupFile).split('_container_')[0];
          const importFile = isCompressed ? `<(gunzip -c ${backupFile})` : backupFile;
          cmd = `docker import ${backupFile} ${containerName}:restored`;
          break;

        default:
          return { success: false, error: `Invalid restore type: ${type}` };
      }

      await execAsync(cmd, { timeout: 600000 });

      return {
        success: true,
        restored: {
          type,
          from: backupFile,
          to: targetName || 'original'
        }
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * List available backups
   */
  async listBackups(params = {}) {
    const { destination = '/home/wil/backups/docker' } = params;

    try {
      await execAsync(`mkdir -p ${destination}`);
      const { stdout } = await execAsync(`find ${destination} -type f \\( -name "*.tar" -o -name "*.tar.gz" \\) -printf "%T@ %s %p\\n" | sort -rn | head -50`);

      const backups = stdout.trim().split('\n').filter(l => l).map(line => {
        const [timestamp, size, file] = line.split(' ');
        const name = path.basename(file);
        const parts = name.split('_');
        return {
          file,
          name: parts[0],
          type: parts[1],
          date: new Date(parseFloat(timestamp) * 1000).toISOString(),
          size: this.formatBytes(parseInt(size))
        };
      });

      return { success: true, backups, count: backups.length };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // ============================================
  // RESOURCE LIMITS
  // ============================================

  /**
   * Update container resource limits
   */
  async updateResources(containerId, limits = {}) {
    const {
      memory,        // e.g., '512m', '1g'
      memorySwap,    // e.g., '1g'
      cpus,          // e.g., '0.5', '2'
      cpuShares,     // e.g., 512
      cpuPeriod,     // e.g., 100000
      cpuQuota,      // e.g., 50000
      pidsLimit,     // e.g., 100
      restart        // e.g., 'always', 'unless-stopped', 'on-failure:3'
    } = limits;

    try {
      let cmd = `docker update`;

      if (memory) cmd += ` --memory ${memory}`;
      if (memorySwap) cmd += ` --memory-swap ${memorySwap}`;
      if (cpus) cmd += ` --cpus ${cpus}`;
      if (cpuShares) cmd += ` --cpu-shares ${cpuShares}`;
      if (cpuPeriod) cmd += ` --cpu-period ${cpuPeriod}`;
      if (cpuQuota) cmd += ` --cpu-quota ${cpuQuota}`;
      if (pidsLimit) cmd += ` --pids-limit ${pidsLimit}`;
      if (restart) cmd += ` --restart ${restart}`;

      cmd += ` ${containerId}`;

      const { stdout } = await execAsync(cmd);

      return {
        success: true,
        containerId,
        limitsApplied: limits,
        output: stdout.trim()
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get resource limits for a container
   */
  async getResourceLimits(containerId) {
    try {
      const { stdout } = await execAsync(`docker inspect ${containerId} --format '{{json .HostConfig}}'`);
      const hostConfig = JSON.parse(stdout);

      return {
        success: true,
        containerId,
        limits: {
          memory: hostConfig.Memory ? this.formatBytes(hostConfig.Memory) : 'unlimited',
          memorySwap: hostConfig.MemorySwap ? this.formatBytes(hostConfig.MemorySwap) : 'unlimited',
          cpus: hostConfig.NanoCpus ? (hostConfig.NanoCpus / 1e9).toFixed(2) : 'unlimited',
          cpuShares: hostConfig.CpuShares || 'default',
          cpuPeriod: hostConfig.CpuPeriod || 'default',
          cpuQuota: hostConfig.CpuQuota || 'unlimited',
          pidsLimit: hostConfig.PidsLimit || 'unlimited',
          restartPolicy: hostConfig.RestartPolicy
        }
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Apply resource limits to all containers in a stack
   */
  async setStackLimits(stackName, limits = {}) {
    try {
      const containers = await this.listContainers({ all: false, filter: stackName });
      if (!containers.success) return containers;

      const results = await Promise.allSettled(
        containers.containers.map(c => this.updateResources(c.name, limits))
      );

      return {
        success: true,
        stack: stackName,
        results: results.map((r, i) => ({
          container: containers.containers[i].name,
          status: r.status,
          result: r.status === 'fulfilled' ? r.value : { error: r.reason?.message }
        }))
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Recommend resource limits based on usage
   */
  async recommendLimits(containerIds = []) {
    try {
      const stats = await this.getStats(containerIds);
      if (!stats.success) return stats;

      const recommendations = stats.stats.map(s => {
        const currentMem = parseFloat(s.memory.usage) || 0;
        const currentCPU = s.cpu || 0;

        return {
          container: s.name,
          current: {
            cpu: `${currentCPU.toFixed(1)}%`,
            memory: s.memory.usage
          },
          recommended: {
            // Add 50% headroom to current usage
            memory: this.formatBytes(Math.ceil(currentMem * 1.5 * 1024 * 1024)),
            cpus: Math.max(0.25, Math.ceil(currentCPU / 100 * 1.5 * 100) / 100).toFixed(2),
            restart: 'unless-stopped'
          },
          reason: currentCPU > 80 || s.memory.percent > 80
            ? 'High usage detected - consider scaling'
            : 'Normal usage'
        };
      });

      return { success: true, recommendations };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // ============================================
  // HELPERS
  // ============================================

  formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + sizes[i];
  }

  // ============================================
  // CLEANUP & MAINTENANCE
  // ============================================

  /**
   * System prune
   */
  async systemPrune(options = {}) {
    const { all = false, volumes = false, force = true } = options;

    try {
      let cmd = 'docker system prune';
      if (all) cmd += ' -a';
      if (volumes) cmd += ' --volumes';
      if (force) cmd += ' -f';

      const { stdout } = await execAsync(cmd);
      return { success: true, output: stdout };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get disk usage
   */
  async diskUsage() {
    try {
      const { stdout } = await execAsync('docker system df --format "{{.Type}}|{{.TotalCount}}|{{.Size}}|{{.Reclaimable}}"');
      const rows = stdout.trim().split('\n').map(line => {
        const [type, count, size, reclaimable] = line.split('|');
        return { type, count: parseInt(count), size, reclaimable };
      });

      return { success: true, usage: rows };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // ============================================
  // HELPERS
  // ============================================

  parseIO(ioString) {
    if (!ioString) return { rx: '0B', tx: '0B' };
    const parts = ioString.split('/').map(s => s.trim());
    return { rx: parts[0] || '0B', tx: parts[1] || '0B' };
  }

  groupByStack(containers) {
    const stacks = {};
    for (const c of containers) {
      // Extract stack name from labels or container name
      const stackName = c.name?.split('-')[0] || c.name?.split('_')[0] || 'standalone';
      if (!stacks[stackName]) stacks[stackName] = [];
      stacks[stackName].push(c);
    }
    return stacks;
  }
}

// ============================================
// CLI INTERFACE
// ============================================

async function main() {
  const admin = new DockerAdmin();
  const args = process.argv.slice(2);
  const command = args[0];

  const commands = {
    // Container commands
    'list': () => admin.listContainers({ all: true, limit: 100 }),
    'ps': () => admin.listContainers({ all: false }),
    'inspect': () => admin.inspectContainer(args[1]),
    'start': () => admin.containerAction(args[1], 'start'),
    'stop': () => admin.containerAction(args[1], 'stop'),
    'restart': () => admin.containerAction(args[1], 'restart'),
    'kill': () => admin.containerAction(args[1], 'kill'),
    'rm': () => admin.containerAction(args[1], 'remove', { force: args.includes('-f') }),
    'logs': () => admin.exec(args[1], 'logs --tail 50'),
    'exec': () => admin.exec(args[1], args.slice(2).join(' ')),

    // Batch operations
    'batch-restart': () => admin.batchAction(args.slice(1), 'restart'),
    'batch-stop': () => admin.batchAction(args.slice(1), 'stop'),

    // Compose commands
    'stacks': () => admin.discoverComposeFiles(),
    'stack-up': () => admin.composeAction(args[1], 'up', { build: args.includes('--build') }),
    'stack-down': () => admin.composeAction(args[1], 'down', { volumes: args.includes('-v') }),
    'stack-restart': () => admin.composeAction(args[1], 'restart'),
    'stack-pull': () => admin.composeAction(args[1], 'pull'),
    'stack-logs': () => admin.composeAction(args[1], 'logs', { tail: 50 }),

    // Network commands
    'networks': () => admin.listNetworks(),
    'network-create': () => admin.networkAction('create', { name: args[1], driver: args[2] }),
    'network-rm': () => admin.networkAction('remove', { name: args[1] }),
    'network-prune': () => admin.networkAction('prune'),

    // Volume commands
    'volumes': () => admin.listVolumes(),
    'volume-create': () => admin.volumeAction('create', { name: args[1] }),
    'volume-rm': () => admin.volumeAction('remove', { name: args[1], force: args.includes('-f') }),
    'volume-prune': () => admin.volumeAction('prune'),

    // Image commands
    'images': () => admin.listImages(),
    'image-pull': () => admin.imageAction('pull', { image: args[1] }),
    'image-rm': () => admin.imageAction('remove', { image: args[1], force: args.includes('-f') }),
    'image-prune': () => admin.imageAction('prune', { all: args.includes('-a') }),

    // Monitoring commands
    'stats': () => admin.getStats(args.slice(1)),
    'health': () => admin.healthCheck(),
    'heal': () => admin.autoHeal({ dryRun: args.includes('--dry-run') }),

    // Backup commands
    'backup': () => admin.backup({ type: args[1] || 'volume', name: args[2] }),
    'backup-volume': () => admin.backup({ type: 'volume', name: args[1] }),
    'backup-stack': () => admin.backup({ type: 'compose', name: args[1] }),
    'restore': () => admin.restore({ type: args[1] || 'volume', backupFile: args[2], targetName: args[3] }),
    'backups': () => admin.listBackups(),

    // Resource limit commands
    'limits': () => admin.getResourceLimits(args[1]),
    'set-limits': () => admin.updateResources(args[1], JSON.parse(args[2] || '{}')),
    'set-memory': () => admin.updateResources(args[1], { memory: args[2] }),
    'set-cpus': () => admin.updateResources(args[1], { cpus: args[2] }),
    'set-restart': () => admin.updateResources(args[1], { restart: args[2] || 'unless-stopped' }),
    'stack-limits': () => admin.setStackLimits(args[1], JSON.parse(args[2] || '{}')),
    'recommend-limits': () => admin.recommendLimits(args.slice(1)),

    // Cleanup commands
    'prune': () => admin.systemPrune({ all: args.includes('-a'), volumes: args.includes('--volumes') }),
    'df': () => admin.diskUsage(),

    // Help
    'help': () => ({
      success: true,
      commands: Object.keys(commands).sort(),
      usage: `
Docker Admin CLI - Full admin control for Claude Code

CONTAINER OPERATIONS:
  list              List all containers
  ps                List running containers
  inspect <id>      Inspect container
  start <id>        Start container
  stop <id>         Stop container
  restart <id>      Restart container
  rm <id> [-f]      Remove container
  exec <id> <cmd>   Execute command in container
  batch-restart <id1> <id2> ...  Restart multiple containers

COMPOSE/STACK OPERATIONS:
  stacks            Discover all compose stacks
  stack-up <name>   Start stack (--build to rebuild)
  stack-down <name> Stop stack (-v to remove volumes)
  stack-restart <name>  Restart stack
  stack-pull <name>     Pull latest images
  stack-logs <name>     View stack logs

NETWORK OPERATIONS:
  networks          List networks
  network-create <name> [driver]  Create network
  network-rm <name>     Remove network
  network-prune         Remove unused networks

VOLUME OPERATIONS:
  volumes           List volumes
  volume-create <name>  Create volume
  volume-rm <name> [-f] Remove volume
  volume-prune          Remove unused volumes

IMAGE OPERATIONS:
  images            List images
  image-pull <name>     Pull image
  image-rm <name> [-f]  Remove image
  image-prune [-a]      Remove unused images

MONITORING:
  stats [ids...]    Get resource stats
  health            Full health check
  heal [--dry-run]  Auto-heal issues

BACKUP & RESTORE:
  backup <type> <name>    Backup (type: volume|container|compose)
  backup-volume <name>    Backup a volume
  backup-stack <name>     Backup entire compose stack
  restore <type> <file> [target]  Restore from backup
  backups                 List available backups

RESOURCE LIMITS:
  limits <id>             Get container resource limits
  set-limits <id> <json>  Set limits (JSON: {"memory":"512m","cpus":"0.5"})
  set-memory <id> <mem>   Set memory limit (e.g., 512m, 1g)
  set-cpus <id> <cpus>    Set CPU limit (e.g., 0.5, 2)
  set-restart <id> [policy]  Set restart policy (default: unless-stopped)
  stack-limits <name> <json>  Set limits for all containers in stack
  recommend-limits [ids...]   Get recommended limits based on usage

CLEANUP:
  prune [-a] [--volumes]  System prune
  df                      Disk usage
      `
    })
  };

  if (!command || !commands[command]) {
    console.log(JSON.stringify(await commands['help'](), null, 2));
    process.exit(command ? 1 : 0);
  }

  try {
    const result = await commands[command]();
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.success ? 0 : 1);
  } catch (error) {
    console.error(JSON.stringify({ success: false, error: error.message }));
    process.exit(1);
  }
}

// Export for programmatic use
module.exports = DockerAdmin;

// Run CLI if executed directly
if (require.main === module) {
  main();
}
