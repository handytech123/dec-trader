import { MarketDataProvider, ProjectRef, MarketSnapshot } from './MarketDataProvider';
import { projectCache, snapshotCache, searchCache, healthCache } from './CacheService';

/**
 * Wrapper that adds caching and retry logic to any MarketDataProvider
 */
export class CachedMarketDataProvider implements MarketDataProvider {
  constructor(private provider: MarketDataProvider) {}

  get name(): string {
    return `Cached${this.provider.name}`;
  }

  async getProject(symbol: string): Promise<ProjectRef | null> {
    const cacheKey = `project:${this.provider.name}:${symbol.toUpperCase()}`;
    
    return projectCache.getOrExecute(
      cacheKey,
      () => this.provider.getProject(symbol)
    );
  }

  async getSnapshot(symbol: string): Promise<MarketSnapshot | null> {
    const cacheKey = `snapshot:${this.provider.name}:${symbol.toUpperCase()}`;
    
    return snapshotCache.getOrExecute(
      cacheKey,
      () => this.provider.getSnapshot(symbol)
    );
  }

  async searchProjects(query: string): Promise<ProjectRef[]> {
    const cacheKey = `search:${this.provider.name}:${query.toLowerCase()}`;
    
    return searchCache.getOrExecute(
      cacheKey,
      () => this.provider.searchProjects(query)
    );
  }

  async getBatchSnapshots(symbols: string[]): Promise<Map<string, MarketSnapshot>> {
    // Create cache keys for all symbols
    const symbolKeys = symbols.map(symbol => 
      `snapshot:${this.provider.name}:${symbol.toUpperCase()}`
    );
    
    return snapshotCache.getBatch(
      symbolKeys,
      async (missingKeys: string[]) => {
        // Extract symbols from missing cache keys
        const missingSymbols = missingKeys.map(key => {
          const parts = key.split(':');
          return parts[parts.length - 1]; // Last part is the symbol
        });
        
        const batchResults = await this.provider.getBatchSnapshots(missingSymbols);
        
        // Convert back to cache key format
        const cacheResults = new Map<string, MarketSnapshot>();
        for (const [symbol, snapshot] of batchResults) {
          const cacheKey = `snapshot:${this.provider.name}:${symbol.toUpperCase()}`;
          cacheResults.set(cacheKey, snapshot);
        }
        
        return cacheResults;
      }
    );
  }

  async isHealthy(): Promise<boolean> {
    const cacheKey = `health:${this.provider.name}`;
    
    return healthCache.getOrExecute(
      cacheKey,
      () => this.provider.isHealthy(),
      { ttl: 60 } // 1 minute TTL for health checks
    );
  }

  getRateLimits() {
    return this.provider.getRateLimits();
  }

  /**
   * Get cache statistics for this provider
   */
  getCacheStats() {
    return {
      project: projectCache.getStats(),
      snapshot: snapshotCache.getStats(),
      search: searchCache.getStats(),
      health: healthCache.getStats()
    };
  }

  /**
   * Clear cache for this provider
   */
  clearCache(cacheType?: 'project' | 'snapshot' | 'search' | 'health') {
    const prefix = this.provider.name;
    
    if (!cacheType || cacheType === 'project') {
      const keys = projectCache.keys().filter(key => key.includes(prefix));
      projectCache.del(keys);
    }
    
    if (!cacheType || cacheType === 'snapshot') {
      const keys = snapshotCache.keys().filter(key => key.includes(prefix));
      snapshotCache.del(keys);
    }
    
    if (!cacheType || cacheType === 'search') {
      const keys = searchCache.keys().filter(key => key.includes(prefix));
      searchCache.del(keys);
    }
    
    if (!cacheType || cacheType === 'health') {
      const keys = healthCache.keys().filter(key => key.includes(prefix));
      healthCache.del(keys);
    }
  }

  /**
   * Warm up cache by pre-loading popular symbols
   */
  async warmCache(symbols: string[] = ['BTC', 'ETH', 'BNB', 'SOL', 'ADA']): Promise<void> {
    console.log(`Warming cache for ${this.provider.name} with ${symbols.length} symbols`);
    
    try {
      // Warm up snapshots (most frequently accessed)
      const snapshots = await this.getBatchSnapshots(symbols);
      console.log(`Warmed ${snapshots.size} snapshots for ${this.provider.name}`);
      
      // Warm up project info for top symbols
      const projectPromises = symbols.slice(0, 3).map(symbol => 
        this.getProject(symbol).catch(err => {
          console.warn(`Failed to warm project cache for ${symbol}:`, err.message);
          return null;
        })
      );
      
      await Promise.all(projectPromises);
      
    } catch (error) {
      console.warn(`Cache warming failed for ${this.provider.name}:`, error);
    }
  }
}