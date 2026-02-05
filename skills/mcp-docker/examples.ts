// examples.ts - Working examples for Docker skill

import { loadTool } from './index';

/**
 * Example 1: Basic container listing
 */
export async function example1_listContainers() {
  console.log('Example 1: List all containers');

  const tool = await loadTool('list-containers');

  const result = await tool.execute({
    all: true,
    limit: 10
  });

  console.log(`Found ${result.summary.itemCount} containers`);
  console.log('Preview:', result.summary.preview);

  return result;
}

/**
 * Example 2: Check for container errors
 */
export async function example2_checkContainerErrors() {
  console.log('Example 2: Check containers for errors');

  // Get list of running containers
  const listTool = await loadTool('list-containers');
  const containers = await listTool.execute({
    all: false, // Only running
    limit: 20
  });

  // Check logs for each container
  const logTool = await loadTool('container-logs');
  const problemContainers = [];

  for (const container of containers.data || []) {
    const logs = await logTool.execute({
      containerId: container.id,
      tail: 50
    });

    if (logs.data && logs.data.errorCount > 0) {
      problemContainers.push({
        name: container.name,
        errors: logs.data.errorCount,
        warnings: logs.data.warningCount,
        summary: logs.data.summary
      });
    }
  }

  console.log(`Found ${problemContainers.length} containers with errors`);
  return problemContainers;
}

/**
 * Example 3: Resource monitoring
 */
export async function example3_monitorResources() {
  console.log('Example 3: Monitor container resource usage');

  const statsTool = await loadTool('container-stats');

  const result = await statsTool.execute({
    containerIds: ['postgres', 'redis', 'grafana', 'nginx']
  });

  // Find high resource usage
  const highCPU = result.data.filter(stat => stat.cpu_percent > 80);
  const highMemory = result.data.filter(stat => stat.memory_percent > 80);

  console.log(`High CPU (>80%): ${highCPU.length} containers`);
  console.log(`High Memory (>80%): ${highMemory.length} containers`);

  return {
    highCPU,
    highMemory,
    all: result.summary
  };
}

/**
 * Example 4: Health check and auto-restart workflow
 */
export async function example4_healthCheckAndRestart() {
  console.log('Example 4: Health check with auto-restart');

  // Step 1: List all containers
  const listTool = await loadTool('list-containers');
  const containers = await listTool.execute({ all: true });

  // Step 2: Find unhealthy containers
  const unhealthy = containers.data.filter(c =>
    c.state === 'stopped' ||
    c.status.includes('unhealthy') ||
    c.status.includes('Exited')
  );

  console.log(`Found ${unhealthy.length} unhealthy containers`);

  // Step 3: Get logs for diagnosis
  const logTool = await loadTool('container-logs');
  const manageTool = await loadTool('manage-container');

  const restarted = [];

  for (const container of unhealthy.slice(0, 5)) { // Limit to 5
    // Get recent logs
    const logs = await logTool.execute({
      containerId: container.id,
      tail: 100
    });

    console.log(`${container.name}: ${logs.data.summary}`);

    // Restart if it's a crash, not intentional stop
    if (container.status.includes('Exited (1)')) {
      const restart = await manageTool.execute({
        containerId: container.id,
        action: 'restart'
      });

      if (restart.success) {
        restarted.push(container.name);
      }
    }
  }

  return {
    unhealthyCount: unhealthy.length,
    restarted,
    logs: unhealthy.map(c => c.name)
  };
}

/**
 * Example 5: Docker Compose stack health
 */
export async function example5_composeStackHealth() {
  console.log('Example 5: Check Docker Compose stack');

  const composeTool = await loadTool('compose-status');

  const result = await composeTool.execute({
    projectPath: '/home/wil/insa-iot-platform',
    project: 'insa-iot'
  });

  // Analyze services
  const services = result.data.services;
  const unhealthyServices = services.filter(s =>
    s.health && s.health !== 'healthy'
  );

  console.log(`Total services: ${services.length}`);
  console.log(`Unhealthy services: ${unhealthyServices.length}`);

  // Get logs for unhealthy services
  if (unhealthyServices.length > 0) {
    const logTool = await loadTool('container-logs');

    for (const service of unhealthyServices) {
      const logs = await logTool.execute({
        containerId: service.name,
        tail: 20
      });

      console.log(`${service.name} issues: ${logs.data.summary}`);
    }
  }

  return {
    totalServices: services.length,
    unhealthy: unhealthyServices,
    networks: result.data.networks,
    volumes: result.data.volumes
  };
}

/**
 * Example 6: Context-efficient batch processing
 */
export async function example6_batchProcessing() {
  console.log('Example 6: Batch processing with context efficiency');

  const listTool = await loadTool('list-containers');

  // Get summary first (Level 1)
  const summary = await listTool.execute({ limit: 3 });

  console.log(`Total containers: ${summary.summary.itemCount}`);
  console.log(`Preview (3 items): ${summary.summary.preview.length}`);

  // Only load more if needed
  if (summary.summary.hasMore && summary.summary.itemCount > 10) {
    // Get first page (Level 2)
    const page1 = await listTool.execute({ limit: 20 });

    console.log(`Loaded ${page1.data.length} containers`);

    // Process in batches
    const statsTool = await loadTool('container-stats');
    const runningContainers = page1.data.filter(c => c.state === 'running');

    // Batch size = 5 to prevent context bloat
    const batchSize = 5;
    for (let i = 0; i < runningContainers.length; i += batchSize) {
      const batch = runningContainers.slice(i, i + batchSize);

      const stats = await statsTool.execute({
        containerIds: batch.map(c => c.id)
      });

      console.log(`Batch ${i / batchSize + 1}: ${stats.summary.itemCount} containers processed`);
    }
  }

  return {
    totalProcessed: summary.summary.itemCount,
    strategy: 'progressive-disclosure'
  };
}

/**
 * Example 7: Error handling patterns
 */
export async function example7_errorHandling() {
  console.log('Example 7: Proper error handling');

  const logTool = await loadTool('container-logs');

  try {
    // Attempt to get logs from non-existent container
    const result = await logTool.execute({
      containerId: 'non-existent-container',
      tail: 50
    });

    // Check if operation succeeded
    if (!result.success) {
      console.error('Operation failed:', result.error);

      // Handle specific errors
      if (result.error.includes('not found')) {
        console.log('Container does not exist');
        return { handled: true, reason: 'not-found' };
      }

      return { handled: true, reason: 'other-error' };
    }

    // Success case
    return result.data;

  } catch (error) {
    // Catch unexpected errors
    console.error('Unexpected error:', error);
    return { handled: false, error: error.message };
  }
}

/**
 * Example 8: Using caching for repeated operations
 */
export async function example8_caching() {
  console.log('Example 8: Caching for efficiency');

  const listTool = await loadTool('list-containers');

  // First call - hits MCP server
  console.time('first-call');
  const first = await listTool.execute({
    all: true,
    limit: 10,
    cached: true, // Enable caching
    ttl: 60 // Cache for 60 seconds
  });
  console.timeEnd('first-call');

  // Second call - hits cache
  console.time('cached-call');
  const second = await listTool.execute({
    all: true,
    limit: 10,
    cached: true
  });
  console.timeEnd('cached-call');

  console.log('Results match:', JSON.stringify(first) === JSON.stringify(second));

  return {
    firstCallTime: 'see console',
    cachedCallTime: 'see console',
    cacheWorking: true
  };
}

/**
 * Example 9: Chain multiple tools in workflow
 */
export async function example9_workflowChaining() {
  console.log('Example 9: Chaining tools in workflow');

  // Define workflow
  const workflow = {
    name: 'container-health-audit',
    steps: []
  };

  // Step 1: Get all containers
  const listTool = await loadTool('list-containers');
  const containers = await listTool.execute({ all: true, limit: 50 });

  workflow.steps.push({
    step: 'list-containers',
    result: `Found ${containers.summary.itemCount} containers`
  });

  // Step 2: Filter to running only
  const running = containers.data.filter(c => c.state === 'running');

  workflow.steps.push({
    step: 'filter-running',
    result: `${running.length} running containers`
  });

  // Step 3: Get stats for running containers
  const statsTool = await loadTool('container-stats');
  const stats = await statsTool.execute({
    containerIds: running.slice(0, 10).map(c => c.id) // Top 10
  });

  workflow.steps.push({
    step: 'get-stats',
    result: `Collected stats for ${stats.summary.itemCount} containers`
  });

  // Step 4: Check logs for high resource containers
  const highResource = stats.data.filter(s =>
    s.cpu_percent > 50 || s.memory_percent > 50
  );

  if (highResource.length > 0) {
    const logTool = await loadTool('container-logs');

    for (const container of highResource.slice(0, 3)) {
      const logs = await logTool.execute({
        containerId: container.id,
        tail: 30
      });

      workflow.steps.push({
        step: 'check-logs',
        container: container.name,
        result: logs.data.summary
      });
    }
  }

  console.log('Workflow completed:', workflow.steps.length, 'steps');
  return workflow;
}

/**
 * Example 10: Production-ready pattern
 */
export async function example10_productionPattern() {
  console.log('Example 10: Production-ready monitoring');

  const results = {
    timestamp: new Date().toISOString(),
    checks: [],
    alerts: [],
    actions: []
  };

  try {
    // 1. Quick health overview
    const listTool = await loadTool('list-containers');
    const containers = await listTool.execute({ all: true, cached: true, ttl: 30 });

    results.checks.push({
      name: 'container-count',
      value: containers.summary.itemCount,
      status: 'ok'
    });

    // 2. Check for stopped containers
    const stopped = containers.data.filter(c => c.state === 'stopped');

    if (stopped.length > 0) {
      results.alerts.push({
        level: 'warning',
        message: `${stopped.length} stopped containers`,
        containers: stopped.map(c => c.name)
      });
    }

    // 3. Resource monitoring
    const statsTool = await loadTool('container-stats');
    const running = containers.data
      .filter(c => c.state === 'running')
      .slice(0, 20); // Top 20

    if (running.length > 0) {
      const stats = await statsTool.execute({
        containerIds: running.map(c => c.id),
        cached: true,
        ttl: 60
      });

      // Alert on high resource usage
      const criticalCPU = stats.data.filter(s => s.cpu_percent > 90);
      const criticalMemory = stats.data.filter(s => s.memory_percent > 90);

      if (criticalCPU.length > 0) {
        results.alerts.push({
          level: 'critical',
          message: `${criticalCPU.length} containers with >90% CPU`,
          containers: criticalCPU.map(c => c.name)
        });
      }

      if (criticalMemory.length > 0) {
        results.alerts.push({
          level: 'critical',
          message: `${criticalMemory.length} containers with >90% memory`,
          containers: criticalMemory.map(c => c.name)
        });
      }
    }

    // 4. Log analysis for errors
    const logTool = await loadTool('container-logs');

    for (const container of running.slice(0, 5)) { // Check first 5
      const logs = await logTool.execute({
        containerId: container.id,
        tail: 50,
        cached: true,
        ttl: 120
      });

      if (logs.data.errorCount > 10) {
        results.alerts.push({
          level: 'error',
          message: `${container.name} has ${logs.data.errorCount} errors`,
          summary: logs.data.summary
        });

        // Auto-restart if too many errors
        const manageTool = await loadTool('manage-container');
        const restart = await manageTool.execute({
          containerId: container.id,
          action: 'restart'
        });

        if (restart.success) {
          results.actions.push({
            action: 'restart',
            container: container.name,
            reason: 'high-error-count',
            success: true
          });
        }
      }
    }

    results.checks.push({
      name: 'overall-health',
      status: results.alerts.length === 0 ? 'healthy' : 'degraded',
      alertCount: results.alerts.length
    });

  } catch (error) {
    results.checks.push({
      name: 'monitoring-failed',
      status: 'error',
      error: error.message
    });
  }

  // Summary
  console.log('Health Check Summary:');
  console.log(`- Checks: ${results.checks.length}`);
  console.log(`- Alerts: ${results.alerts.length}`);
  console.log(`- Actions: ${results.actions.length}`);

  return results;
}

// Export all examples
export const examples = {
  'list-containers': example1_listContainers,
  'check-errors': example2_checkContainerErrors,
  'monitor-resources': example3_monitorResources,
  'health-check-restart': example4_healthCheckAndRestart,
  'compose-health': example5_composeStackHealth,
  'batch-processing': example6_batchProcessing,
  'error-handling': example7_errorHandling,
  'caching': example8_caching,
  'workflow-chaining': example9_workflowChaining,
  'production-pattern': example10_productionPattern
};

// Run all examples
export async function runAllExamples() {
  console.log('=== Running All Docker Skill Examples ===\n');

  for (const [name, example] of Object.entries(examples)) {
    console.log(`\n--- ${name} ---`);
    try {
      const result = await example();
      console.log('✓ Success');
    } catch (error) {
      console.error('✗ Failed:', error.message);
    }
  }

  console.log('\n=== All Examples Complete ===');
}
