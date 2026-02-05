// types.ts - Shared types for Docker skill

/**
 * Standard result wrapper for all tools
 */
export interface StandardResult<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  summary: ResultSummary;
}

/**
 * Summary structure for context efficiency
 */
export interface ResultSummary {
  itemCount: number;
  preview: any[];
  hasMore?: boolean;
  totalSize?: number;
}

/**
 * Container information
 */
export interface Container {
  id: string;
  name: string;
  image: string;
  status: string;
  state: 'running' | 'stopped' | 'paused' | 'restarting';
  ports: string[];
  created: string;
}

/**
 * Container stats
 */
export interface ContainerStats {
  id: string;
  name: string;
  cpu_percent: number;
  memory_usage: string;
  memory_percent: number;
  network_io: {
    rx: string;
    tx: string;
  };
  block_io: {
    read: string;
    write: string;
  };
}

/**
 * Compose stack status
 */
export interface ComposeStack {
  project: string;
  services: {
    name: string;
    status: string;
    health?: string;
  }[];
  networks: string[];
  volumes: string[];
}

/**
 * Log filter options
 */
export interface LogOptions {
  containerId: string;
  tail?: number;
  since?: string;
  until?: string;
  follow?: boolean;
  timestamps?: boolean;
}
