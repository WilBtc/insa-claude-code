// tools/list-containers.ts

/**
 * List Docker Containers
 *
 * Purpose: Get container list with intelligent summarization
 *
 * @param params - Filter parameters
 * @returns Container list with summary
 *
 * Example:
 * ```typescript
 * const result = await execute({ all: true, limit: 10 });
 * ```
 */

import { StandardResult, Container } from '../types';

export interface ListContainersParams {
  all?: boolean;        // Include stopped containers
  limit?: number;       // Max containers to return (default: 10)
  filter?: string;      // Filter by name, status, etc.
  host?: string;        // Docker host (local or remote)
}

/**
 * Main execution function
 */
export async function execute(params: ListContainersParams): Promise<StandardResult<Container[]>> {
  try {
    // 1. Validate inputs
    validateParams(params);

    // 2. Build docker command
    const dockerCmd = buildDockerCommand(params);

    // 3. Execute docker command (using MCP or direct)
    const rawResult = await executeDockerCommand(dockerCmd);

    // 4. Transform for context efficiency
    const transformed = transformForContext(rawResult, params.limit || 10);

    // 5. Return structured result
    return {
      success: true,
      data: transformed.items,
      summary: {
        itemCount: transformed.total,
        preview: transformed.items.slice(0, 3),
        hasMore: transformed.hasMore
      }
    };

  } catch (error: any) {
    console.error('[list-containers] error:', error);
    return {
      success: false,
      error: error.message || 'Failed to list containers',
      summary: { itemCount: 0, preview: [] }
    };
  }
}

// Helper: Validate parameters
function validateParams(params: ListContainersParams): void {
  if (params.limit && params.limit > 100) {
    throw new Error('Limit cannot exceed 100 to prevent context bloat');
  }
}

// Helper: Build docker command
function buildDockerCommand(params: ListContainersParams): string {
  const parts = ['docker', 'ps'];

  if (params.all) {
    parts.push('-a');
  }

  // Format output for parsing
  parts.push('--format', '"{{.ID}}|{{.Names}}|{{.Image}}|{{.Status}}|{{.State}}|{{.Ports}}"');

  if (params.filter) {
    parts.push('--filter', `name=${params.filter}`);
  }

  return parts.join(' ');
}

// Helper: Execute docker command (placeholder for MCP integration)
async function executeDockerCommand(cmd: string): Promise<any[]> {
  // In production, this would call the MCP server
  // For now, return mock data structure

  // This would actually be:
  // return await mcpClient.call('docker', { command: cmd });

  throw new Error('MCP integration not implemented - use actual docker MCP server');
}

// Helper: Transform large results for context efficiency
function transformForContext(rawResult: any[], limit: number): any {
  const containers: Container[] = rawResult.map(parseContainerLine);

  if (containers.length <= limit) {
    return {
      total: containers.length,
      items: containers,
      hasMore: false
    };
  }

  return {
    total: containers.length,
    items: containers.slice(0, limit),
    hasMore: true
  };
}

// Helper: Parse docker ps output line
function parseContainerLine(line: string): Container {
  const [id, name, image, status, state, ports] = line.split('|');

  return {
    id: id.trim(),
    name: name.trim(),
    image: image.trim(),
    status: status.trim(),
    state: mapState(state.trim()),
    ports: ports ? ports.split(',').map(p => p.trim()) : [],
    created: '' // Would be populated from actual docker output
  };
}

// Helper: Map docker state to typed enum
function mapState(state: string): 'running' | 'stopped' | 'paused' | 'restarting' {
  const normalized = state.toLowerCase();

  if (normalized.includes('running')) return 'running';
  if (normalized.includes('paused')) return 'paused';
  if (normalized.includes('restarting')) return 'restarting';

  return 'stopped';
}

// Export utilities
export const utils = {
  validate: validateParams,
  buildCommand: buildDockerCommand,
  transform: transformForContext
};
