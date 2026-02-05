/**
 * Docker Management - MCP-as-Code Implementation
 *
 * Purpose: Efficient container management with context optimization
 * Last Updated: 2025-11-22
 */

// Tool manifest - Claude reads this first for navigation
export const manifest = {
  name: 'mcp-docker',
  description: 'Docker container management with context-efficient operations',
  version: '1.0.0',
  tools: [
    {
      name: 'list-containers',
      description: 'List containers with summary (prevents context bloat)',
      file: './tools/list-containers.ts'
    },
    {
      name: 'container-logs',
      description: 'Get container logs with intelligent truncation',
      file: './tools/container-logs.ts'
    },
    {
      name: 'container-stats',
      description: 'Get resource usage statistics',
      file: './tools/container-stats.ts'
    },
    {
      name: 'manage-container',
      description: 'Start, stop, restart containers',
      file: './tools/manage-container.ts'
    },
    {
      name: 'compose-status',
      description: 'Docker Compose stack status',
      file: './tools/compose-status.ts'
    }
  ]
};

// Lazy-loaded tool imports (only load when needed)
export const tools = {
  'list-containers': () => import('./tools/list-containers'),
  'container-logs': () => import('./tools/container-logs'),
  'container-stats': () => import('./tools/container-stats'),
  'manage-container': () => import('./tools/manage-container'),
  'compose-status': () => import('./tools/compose-status'),
};

// Quick access helper
export async function loadTool(toolName: string) {
  if (!tools[toolName]) {
    throw new Error(`Tool ${toolName} not found in ${manifest.name}`);
  }
  return await tools[toolName]();
}

// Export types
export * from './types';
