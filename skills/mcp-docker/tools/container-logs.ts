// tools/container-logs.ts

/**
 * Container Logs - Context-Efficient Log Retrieval
 *
 * Purpose: Get container logs with intelligent truncation to prevent context bloat
 *
 * @param params - Log retrieval parameters
 * @returns Truncated logs with summary
 */

import { StandardResult, LogOptions } from '../types';

export interface ContainerLogsResult {
  containerId: string;
  containerName: string;
  lines: string[];
  totalLines: number;
  truncated: boolean;
  errorCount: number;
  warningCount: number;
  summary: string;
}

/**
 * Main execution function
 */
export async function execute(params: LogOptions): Promise<StandardResult<ContainerLogsResult>> {
  try {
    // Validate
    if (!params.containerId) {
      throw new Error('containerId is required');
    }

    // Default tail to 50 lines (prevents context bloat)
    const tail = params.tail || 50;

    if (tail > 500) {
      throw new Error('Maximum 500 lines allowed to prevent context overload');
    }

    // Build command
    const cmd = buildLogCommand(params, tail);

    // Execute (placeholder for MCP)
    const rawLogs = await executeLogCommand(cmd);

    // Analyze and transform
    const analysis = analyzeLogs(rawLogs);

    // Create context-efficient result
    const result: ContainerLogsResult = {
      containerId: params.containerId,
      containerName: extractContainerName(params.containerId),
      lines: analysis.criticalLines,
      totalLines: analysis.totalLines,
      truncated: analysis.totalLines > tail,
      errorCount: analysis.errorCount,
      warningCount: analysis.warningCount,
      summary: createLogSummary(analysis)
    };

    return {
      success: true,
      data: result,
      summary: {
        itemCount: analysis.criticalLines.length,
        preview: analysis.criticalLines.slice(0, 5),
        hasMore: analysis.totalLines > tail
      }
    };

  } catch (error: any) {
    console.error('[container-logs] error:', error);
    return {
      success: false,
      error: error.message,
      summary: { itemCount: 0, preview: [] }
    };
  }
}

// Helper: Build docker logs command
function buildLogCommand(params: LogOptions, tail: number): string {
  const parts = ['docker', 'logs'];

  parts.push('--tail', tail.toString());

  if (params.timestamps) {
    parts.push('--timestamps');
  }

  if (params.since) {
    parts.push('--since', params.since);
  }

  if (params.until) {
    parts.push('--until', params.until);
  }

  parts.push(params.containerId);

  return parts.join(' ');
}

// Helper: Execute log command (MCP placeholder)
async function executeLogCommand(cmd: string): Promise<string[]> {
  // In production: return await mcpClient.call('docker', { command: cmd });
  throw new Error('MCP integration required');
}

// Helper: Analyze logs for errors, warnings, and critical info
function analyzeLogs(logs: string[]): {
  totalLines: number;
  errorCount: number;
  warningCount: number;
  criticalLines: string[];
} {
  let errorCount = 0;
  let warningCount = 0;
  const criticalLines: string[] = [];

  for (const line of logs) {
    const lower = line.toLowerCase();

    // Count errors and warnings
    if (lower.includes('error') || lower.includes('exception') || lower.includes('fatal')) {
      errorCount++;
      criticalLines.push(line); // Always include errors
    } else if (lower.includes('warn') || lower.includes('warning')) {
      warningCount++;
      if (criticalLines.length < 20) {
        criticalLines.push(line); // Include first 20 warnings
      }
    } else if (criticalLines.length < 10) {
      // Include first 10 normal lines for context
      criticalLines.push(line);
    }
  }

  return {
    totalLines: logs.length,
    errorCount,
    warningCount,
    criticalLines: criticalLines.slice(0, 50) // Max 50 lines in context
  };
}

// Helper: Create human-readable summary
function createLogSummary(analysis: any): string {
  const parts = [
    `${analysis.totalLines} total lines`
  ];

  if (analysis.errorCount > 0) {
    parts.push(`${analysis.errorCount} errors`);
  }

  if (analysis.warningCount > 0) {
    parts.push(`${analysis.warningCount} warnings`);
  }

  if (analysis.errorCount === 0 && analysis.warningCount === 0) {
    parts.push('no errors or warnings');
  }

  return parts.join(', ');
}

// Helper: Extract container name from ID
function extractContainerName(id: string): string {
  // Would query docker to get name
  return id;
}

export const utils = {
  buildCommand: buildLogCommand,
  analyze: analyzeLogs
};
