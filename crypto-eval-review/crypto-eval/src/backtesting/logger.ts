import { z } from 'zod';

export interface BacktestLogEntry {
  id: string;
  timestamp: string;
  type: 'backtest' | 'optimization' | 'dataset';
  version: string;
  seed: number;
  
  // Configuration snapshot
  config: {
    weights?: any;
    penalties?: any;
    thresholds?: any;
    dataset?: any;
    algorithm?: string;
  };
  
  // Results summary
  results: {
    accuracy?: number;
    sharpeRatio?: number;
    maxDrawdown?: number;
    totalReturn?: number;
    duration?: number;
    iterations?: number;
  };
  
  // Metadata for reproducibility
  environment: {
    nodeVersion: string;
    platform: string;
    cpuArch: string;
    memory: number;
  };
  
  // Git info if available
  git?: {
    commit: string;
    branch: string;
    isDirty: boolean;
  };
  
  tags?: string[];
  notes?: string;
}

export const LogEntrySchema = z.object({
  id: z.string(),
  timestamp: z.string().datetime(),
  type: z.enum(['backtest', 'optimization', 'dataset']),
  version: z.string(),
  seed: z.number(),
  config: z.record(z.any()),
  results: z.record(z.any()),
  environment: z.object({
    nodeVersion: z.string(),
    platform: z.string(),
    cpuArch: z.string(),
    memory: z.number()
  }),
  git: z.object({
    commit: z.string(),
    branch: z.string(),
    isDirty: z.boolean()
  }).optional(),
  tags: z.array(z.string()).optional(),
  notes: z.string().optional()
});

export class BacktestLogger {
  private logPath: string;
  private entries: BacktestLogEntry[] = [];
  
  constructor(logPath: string = './backtesting_logs.json') {
    this.logPath = logPath;
    this.loadExistingLogs();
  }
  
  /**
   * Log a backtest run with full reproducibility info
   */
  async logBacktest(data: {
    id: string;
    version: string;
    seed: number;
    config: any;
    results: any;
    tags?: string[];
    notes?: string;
  }): Promise<void> {
    const entry = await this.createLogEntry({
      ...data,
      type: 'backtest'
    });
    
    this.entries.push(entry);
    await this.saveLogsToDisk();
    
    console.log(`Logged backtest ${data.id} with seed ${data.seed}`);
  }
  
  /**
   * Log an optimization run
   */
  async logOptimization(data: {
    id: string;
    version: string;
    seed: number;
    config: any;
    results: any;
    tags?: string[];
    notes?: string;
  }): Promise<void> {
    const entry = await this.createLogEntry({
      ...data,
      type: 'optimization'
    });
    
    this.entries.push(entry);
    await this.saveLogsToDisk();
    
    console.log(`Logged optimization ${data.id} with ${data.results.iterations || 0} iterations`);
  }
  
  /**
   * Log dataset creation/modification
   */
  async logDataset(data: {
    id: string;
    version: string;
    seed: number;
    config: any;
    results: any;
    tags?: string[];
    notes?: string;
  }): Promise<void> {
    const entry = await this.createLogEntry({
      ...data,
      type: 'dataset'
    });
    
    this.entries.push(entry);
    await this.saveLogsToDisk();
    
    console.log(`Logged dataset ${data.id}`);
  }
  
  /**
   * Find entries by criteria
   */
  findEntries(criteria: {
    type?: 'backtest' | 'optimization' | 'dataset';
    version?: string;
    seed?: number;
    tags?: string[];
    dateRange?: [string, string];
  }): BacktestLogEntry[] {
    return this.entries.filter(entry => {
      if (criteria.type && entry.type !== criteria.type) return false;
      if (criteria.version && entry.version !== criteria.version) return false;
      if (criteria.seed && entry.seed !== criteria.seed) return false;
      
      if (criteria.tags && criteria.tags.length > 0) {
        if (!entry.tags || !criteria.tags.some(tag => entry.tags!.includes(tag))) {
          return false;
        }
      }
      
      if (criteria.dateRange) {
        const entryDate = new Date(entry.timestamp);
        const startDate = new Date(criteria.dateRange[0]);
        const endDate = new Date(criteria.dateRange[1]);
        if (entryDate < startDate || entryDate > endDate) return false;
      }
      
      return true;
    });
  }
  
  /**
   * Get reproducibility info for an entry
   */
  getReproducibilityInfo(entryId: string): {
    canReproduce: boolean;
    issues: string[];
    instructions: string[];
  } {
    const entry = this.entries.find(e => e.id === entryId);
    if (!entry) {
      return {
        canReproduce: false,
        issues: ['Entry not found'],
        instructions: []
      };
    }
    
    const issues: string[] = [];
    const instructions: string[] = [];
    
    // Check seed
    if (!entry.seed) {
      issues.push('No seed recorded');
    } else {
      instructions.push(`Set seed to ${entry.seed}`);
    }
    
    // Check version
    if (!entry.version) {
      issues.push('No version recorded');
    } else {
      instructions.push(`Use version ${entry.version}`);
    }
    
    // Check config
    if (!entry.config || Object.keys(entry.config).length === 0) {
      issues.push('No configuration recorded');
    } else {
      instructions.push('Use identical configuration weights and parameters');
      instructions.push(`Weights: ${JSON.stringify(entry.config.weights, null, 2)}`);
    }
    
    // Check git info
    if (entry.git) {
      if (entry.git.isDirty) {
        issues.push('Git working directory was dirty (uncommitted changes)');
      }
      instructions.push(`Checkout git commit ${entry.git.commit}`);
    } else {
      issues.push('No git information recorded');
    }
    
    // Check environment
    instructions.push(`Node.js version: ${entry.environment.nodeVersion}`);
    instructions.push(`Platform: ${entry.environment.platform}`);
    
    return {
      canReproduce: issues.length === 0,
      issues,
      instructions
    };
  }
  
  /**
   * Export logs to CSV for analysis
   */
  async exportToCSV(filePath: string, type?: 'backtest' | 'optimization' | 'dataset'): Promise<void> {
    const entries = type ? this.entries.filter(e => e.type === type) : this.entries;
    
    if (entries.length === 0) {
      throw new Error('No entries to export');
    }
    
    // Create CSV header
    const headers = [
      'id', 'timestamp', 'type', 'version', 'seed',
      'accuracy', 'sharpeRatio', 'maxDrawdown', 'totalReturn', 'duration'
    ];
    
    const rows = entries.map(entry => [
      entry.id,
      entry.timestamp,
      entry.type,
      entry.version,
      entry.seed.toString(),
      entry.results.accuracy?.toString() || '',
      entry.results.sharpeRatio?.toString() || '',
      entry.results.maxDrawdown?.toString() || '',
      entry.results.totalReturn?.toString() || '',
      entry.results.duration?.toString() || ''
    ]);
    
    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    
    try {
      const fs = await import('fs/promises');
      await fs.writeFile(filePath, csvContent);
      console.log(`Exported ${entries.length} log entries to ${filePath}`);
    } catch (error) {
      throw new Error(`Failed to export logs to CSV: ${error}`);
    }
  }
  
  /**
   * Get performance trends over time
   */
  getPerformanceTrends(type: 'backtest' | 'optimization' = 'backtest') {
    const entries = this.entries
      .filter(e => e.type === type)
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
    
    return {
      timeline: entries.map(e => ({
        timestamp: e.timestamp,
        accuracy: e.results.accuracy || 0,
        sharpeRatio: e.results.sharpeRatio || 0,
        version: e.version
      })),
      summary: {
        totalRuns: entries.length,
        avgAccuracy: this.mean(entries.map(e => e.results.accuracy || 0)),
        avgSharpe: this.mean(entries.map(e => e.results.sharpeRatio || 0)),
        bestAccuracy: Math.max(...entries.map(e => e.results.accuracy || 0)),
        bestSharpe: Math.max(...entries.map(e => e.results.sharpeRatio || 0))
      }
    };
  }
  
  /**
   * Create detailed log entry with environment info
   */
  private async createLogEntry(data: {
    id: string;
    type: 'backtest' | 'optimization' | 'dataset';
    version: string;
    seed: number;
    config: any;
    results: any;
    tags?: string[];
    notes?: string;
  }): Promise<BacktestLogEntry> {
    // Get environment info
    const environment = {
      nodeVersion: process.version,
      platform: process.platform,
      cpuArch: process.arch,
      memory: Math.round(process.memoryUsage().heapTotal / 1024 / 1024) // MB
    };
    
    // Try to get git info
    let gitInfo;
    try {
      gitInfo = await this.getGitInfo();
    } catch (error) {
      console.warn('Could not retrieve git information:', error);
    }
    
    return {
      id: data.id,
      timestamp: new Date().toISOString(),
      type: data.type,
      version: data.version,
      seed: data.seed,
      config: data.config,
      results: data.results,
      environment,
      git: gitInfo,
      tags: data.tags,
      notes: data.notes
    };
  }
  
  /**
   * Get git repository information
   */
  private async getGitInfo(): Promise<{ commit: string; branch: string; isDirty: boolean } | undefined> {
    try {
      const { execSync } = await import('child_process');
      
      const commit = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
      const branch = execSync('git rev-parse --abbrev-ref HEAD', { encoding: 'utf8' }).trim();
      
      // Check if working directory is clean
      const status = execSync('git status --porcelain', { encoding: 'utf8' }).trim();
      const isDirty = status.length > 0;
      
      return { commit, branch, isDirty };
    } catch (error) {
      // Git not available or not in a git repository
      return undefined;
    }
  }
  
  /**
   * Load existing logs from disk
   */
  private async loadExistingLogs(): Promise<void> {
    try {
      const fs = await import('fs/promises');
      const data = await fs.readFile(this.logPath, 'utf-8');
      const parsed = JSON.parse(data);
      
      if (Array.isArray(parsed)) {
        this.entries = parsed.filter(entry => {
          try {
            LogEntrySchema.parse(entry);
            return true;
          } catch (error) {
            console.warn(`Invalid log entry found, skipping:`, error);
            return false;
          }
        });
        console.log(`Loaded ${this.entries.length} existing log entries`);
      }
    } catch (error) {
      // File doesn't exist or is invalid - start fresh
      console.log('Starting with empty log file');
    }
  }
  
  /**
   * Save logs to disk
   */
  private async saveLogsToDisk(): Promise<void> {
    try {
      const fs = await import('fs/promises');
      await fs.writeFile(this.logPath, JSON.stringify(this.entries, null, 2));
    } catch (error) {
      console.error('Failed to save logs to disk:', error);
    }
  }
  
  private mean(numbers: number[]): number {
    return numbers.length > 0 ? numbers.reduce((a, b) => a + b, 0) / numbers.length : 0;
  }
  
  // Public getters
  getAllEntries(): BacktestLogEntry[] {
    return [...this.entries];
  }
  
  getEntryCount(): number {
    return this.entries.length;
  }
  
  clearLogs(): void {
    this.entries = [];
    this.saveLogsToDisk();
  }
}

// Singleton logger instance
export const backtestLogger = new BacktestLogger();