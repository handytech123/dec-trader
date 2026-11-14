import { MarketDataProvider, ProjectRef, MarketSnapshot } from './MarketDataProvider';
import { CoinGeckoProvider } from './CoinGeckoProvider';
import { PaprikaProvider } from './PaprikaProvider';
import { CmcProvider } from './CmcProvider';
import { CachedMarketDataProvider } from './CachedMarketDataProvider';
import { IdMapService } from './idMap';
import { projectCache, snapshotCache, searchCache, healthCache } from './CacheService';

export interface ProviderConfig {
  name: string;
  priority: number;
  enabled: boolean;
  rateLimitBuffer?: number; // ms between requests
}

export interface MarketDataOptions {
  timeout?: number;
  maxRetries?: number;
  preferredProviders?: string[];
  fallbackToAll?: boolean;
}

export class MarketDataManager {
  private providers: Map<string, MarketDataProvider> = new Map();
  private providerConfigs: Map<string, ProviderConfig> = new Map();
  private lastRequestTime: Map<string, number> = new Map();

  constructor() {
    this.initializeProviders();
    IdMapService.initialize();
  }

  private initializeProviders() {
    // Initialize providers with caching wrappers
    const coinGecko = new CachedMarketDataProvider(new CoinGeckoProvider());
    const paprika = new CachedMarketDataProvider(new PaprikaProvider());
    const cmc = new CachedMarketDataProvider(new CmcProvider());

    this.providers.set('coingecko', coinGecko);
    this.providers.set('paprika', paprika);
    this.providers.set('cmc', cmc);

    // Default configurations (priority: lower = higher priority)
    this.providerConfigs.set('coingecko', {
      name: 'CoinGecko',
      priority: 1,
      enabled: true,
      rateLimitBuffer: 100
    });

    this.providerConfigs.set('paprika', {
      name: 'CoinPaprika',
      priority: 2,
      enabled: true,
      rateLimitBuffer: 50
    });

    this.providerConfigs.set('cmc', {
      name: 'CoinMarketCap',
      priority: 3,
      enabled: !!process.env.CMC_API_KEY, // Only enabled if API key is available
      rateLimitBuffer: 1000
    });
  }

  /**
   * Get project information for a symbol
   */
  async getProject(symbol: string, options: MarketDataOptions = {}): Promise<ProjectRef | null> {
    const providers = this.getOrderedProviders(options.preferredProviders);
    
    for (const provider of providers) {
      try {
        await this.enforceRateLimit(provider.name.toLowerCase());
        
        const project = await provider.getProject(symbol);
        if (project) {
          console.log(`Retrieved project ${symbol} from ${provider.name}`);
          return project;
        }
      } catch (error) {
        console.warn(`${provider.name} failed for project ${symbol}:`, error);
      }
    }

    return null;
  }

  /**
   * Get market snapshot for a symbol
   */
  async getSnapshot(symbol: string, options: MarketDataOptions = {}): Promise<MarketSnapshot | null> {
    const providers = this.getOrderedProviders(options.preferredProviders);
    
    for (const provider of providers) {
      try {
        await this.enforceRateLimit(provider.name.toLowerCase());
        
        const snapshot = await provider.getSnapshot(symbol);
        if (snapshot) {
          console.log(`Retrieved snapshot ${symbol} from ${provider.name}`);
          return snapshot;
        }
      } catch (error) {
        console.warn(`${provider.name} failed for snapshot ${symbol}:`, error);
      }
    }

    return null;
  }

  /**
   * Search for projects across providers
   */
  async searchProjects(query: string, options: MarketDataOptions = {}): Promise<ProjectRef[]> {
    const providers = this.getOrderedProviders(options.preferredProviders);
    const allResults: ProjectRef[] = [];
    const seenIds = new Set<string>();

    for (const provider of providers) {
      try {
        await this.enforceRateLimit(provider.name.toLowerCase());
        
        const results = await provider.searchProjects(query);
        
        // Deduplicate by symbol
        for (const result of results) {
          const key = `${result.symbol}-${result.name}`;
          if (!seenIds.has(key)) {
            allResults.push(result);
            seenIds.add(key);
          }
        }
        
        // If we have good results, don't query more providers
        if (allResults.length >= 5) break;
      } catch (error) {
        console.warn(`${provider.name} search failed for ${query}:`, error);
      }
    }

    return allResults.slice(0, 10); // Limit results
  }

  /**
   * Get batch snapshots with intelligent provider selection
   */
  async getBatchSnapshots(symbols: string[], options: MarketDataOptions = {}): Promise<Map<string, MarketSnapshot>> {
    const results = new Map<string, MarketSnapshot>();
    const remaining = [...symbols];

    // Try providers in order
    const providers = this.getOrderedProviders(options.preferredProviders);
    
    for (const provider of providers) {
      if (remaining.length === 0) break;

      try {
        await this.enforceRateLimit(provider.name.toLowerCase());
        
        const batchResults = await provider.getBatchSnapshots(remaining);
        
        // Add successful results and remove from remaining
        for (const [symbol, snapshot] of batchResults) {
          results.set(symbol, snapshot);
          const index = remaining.indexOf(symbol);
          if (index > -1) {
            remaining.splice(index, 1);
          }
        }
        
        console.log(`${provider.name}: Got ${batchResults.size} snapshots, ${remaining.length} remaining`);
      } catch (error) {
        console.warn(`${provider.name} batch failed:`, error);
      }
    }

    return results;
  }

  /**
   * Get best available data for a symbol with fallbacks
   */
  async getBestData(symbol: string, options: MarketDataOptions = {}): Promise<{
    project?: ProjectRef;
    snapshot?: MarketSnapshot;
    provider: string;
  } | null> {
    const providers = this.getOrderedProviders(options.preferredProviders);
    
    for (const provider of providers) {
      try {
        await this.enforceRateLimit(provider.name.toLowerCase());
        
        const [project, snapshot] = await Promise.allSettled([
          provider.getProject(symbol),
          provider.getSnapshot(symbol)
        ]);

        const projectData = project.status === 'fulfilled' ? project.value : undefined;
        const snapshotData = snapshot.status === 'fulfilled' ? snapshot.value : undefined;

        if (projectData || snapshotData) {
          return {
            project: projectData || undefined,
            snapshot: snapshotData || undefined,
            provider: provider.name
          };
        }
      } catch (error) {
        console.warn(`${provider.name} failed for ${symbol}:`, error);
      }
    }

    return null;
  }

  /**
   * Check health of all providers
   */
  async checkProviderHealth(): Promise<Map<string, boolean>> {
    const health = new Map<string, boolean>();
    
    const healthChecks = Array.from(this.providers.entries()).map(async ([name, provider]) => {
      try {
        const isHealthy = await provider.isHealthy();
        health.set(name, isHealthy);
        return { name, isHealthy };
      } catch {
        health.set(name, false);
        return { name, isHealthy: false };
      }
    });

    await Promise.allSettled(healthChecks);
    return health;
  }

  /**
   * Get provider statistics
   */
  getProviderStats() {
    const stats = {
      total: this.providers.size,
      enabled: 0,
      configs: Array.from(this.providerConfigs.entries()).map(([name, config]) => ({
        name,
        ...config,
        rateLimits: this.providers.get(name)?.getRateLimits()
      }))
    };

    for (const config of this.providerConfigs.values()) {
      if (config.enabled) stats.enabled++;
    }

    return stats;
  }

  /**
   * Update provider configuration
   */
  updateProviderConfig(providerName: string, updates: Partial<ProviderConfig>) {
    const existing = this.providerConfigs.get(providerName);
    if (existing) {
      this.providerConfigs.set(providerName, { ...existing, ...updates });
    }
  }

  /**
   * Get comprehensive cache statistics across all providers
   */
  getCacheStats() {
    const stats = {
      global: {
        project: projectCache.getStats(),
        snapshot: snapshotCache.getStats(),
        search: searchCache.getStats(),
        health: healthCache.getStats()
      },
      providers: {} as Record<string, any>
    };

    // Get per-provider stats
    for (const [name, provider] of this.providers) {
      if (provider instanceof CachedMarketDataProvider) {
        stats.providers[name] = provider.getCacheStats();
      }
    }

    return stats;
  }

  /**
   * Clear cache for specific provider or all providers
   */
  clearCache(providerName?: string, cacheType?: 'project' | 'snapshot' | 'search' | 'health') {
    if (providerName) {
      const provider = this.providers.get(providerName);
      if (provider instanceof CachedMarketDataProvider) {
        provider.clearCache(cacheType);
      }
    } else {
      // Clear all caches
      if (!cacheType || cacheType === 'project') projectCache.flushAll();
      if (!cacheType || cacheType === 'snapshot') snapshotCache.flushAll();
      if (!cacheType || cacheType === 'search') searchCache.flushAll();
      if (!cacheType || cacheType === 'health') healthCache.flushAll();
    }
  }

  /**
   * Warm up caches across all providers
   */
  async warmAllCaches(symbols: string[] = ['BTC', 'ETH', 'BNB', 'SOL', 'ADA']): Promise<void> {
    const warmPromises = [];

    for (const [name, provider] of this.providers) {
      if (provider instanceof CachedMarketDataProvider) {
        warmPromises.push(
          provider.warmCache(symbols).catch(error => {
            console.warn(`Cache warming failed for ${name}:`, error);
          })
        );
      }
    }

    await Promise.allSettled(warmPromises);
    console.log('Cache warming completed for all providers');
  }

  private getOrderedProviders(preferredProviders?: string[]): MarketDataProvider[] {
    let providers: Array<{ provider: MarketDataProvider; config: ProviderConfig }> = [];

    // If preferred providers specified, try those first
    if (preferredProviders?.length) {
      for (const name of preferredProviders) {
        const provider = this.providers.get(name);
        const config = this.providerConfigs.get(name);
        if (provider && config?.enabled) {
          providers.push({ provider, config });
        }
      }
    }

    // Add remaining providers by priority
    for (const [name, provider] of this.providers) {
      const config = this.providerConfigs.get(name);
      if (config?.enabled && !providers.find(p => p.provider === provider)) {
        providers.push({ provider, config });
      }
    }

    // Sort by priority (lower number = higher priority)
    providers.sort((a, b) => a.config.priority - b.config.priority);

    return providers.map(p => p.provider);
  }

  private async enforceRateLimit(providerName: string): Promise<void> {
    const config = this.providerConfigs.get(providerName);
    const buffer = config?.rateLimitBuffer || 100;
    
    const lastRequest = this.lastRequestTime.get(providerName) || 0;
    const timeSinceLastRequest = Date.now() - lastRequest;
    
    if (timeSinceLastRequest < buffer) {
      const waitTime = buffer - timeSinceLastRequest;
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    
    this.lastRequestTime.set(providerName, Date.now());
  }
}

// Singleton instance
export const marketDataManager = new MarketDataManager();