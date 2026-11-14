export interface ProjectRef {
  id: string;
  symbol: string;
  name: string;
  slug?: string;
  rank?: number;
  categories?: string[];
}

export interface MarketSnapshot {
  symbol: string;
  name: string;
  price_usd: number;
  market_cap_usd: number | null;
  volume_24h_usd: number | null;
  circulating_supply: number | null;
  total_supply: number | null;
  max_supply: number | null;
  fully_diluted_valuation_usd: number | null;
  rank: number | null;
  change_1h_pct: number | null;
  change_24h_pct: number | null;
  change_7d_pct: number | null;
  change_30d_pct: number | null;
  ath_usd: number | null;
  ath_date: string | null;
  atl_usd: number | null;
  atl_date: string | null;
  last_updated: string;
  // Provider-specific metadata
  provider: string;
  provider_id: string;
}

export interface MarketDataProvider {
  name: string;
  
  /**
   * Find project by symbol/ticker
   */
  getProject(symbol: string): Promise<ProjectRef | null>;
  
  /**
   * Get current market snapshot for a symbol
   */
  getSnapshot(symbol: string): Promise<MarketSnapshot | null>;
  
  /**
   * Search for projects by name or symbol
   */
  searchProjects(query: string): Promise<ProjectRef[]>;
  
  /**
   * Get multiple snapshots at once (if supported)
   */
  getBatchSnapshots(symbols: string[]): Promise<Map<string, MarketSnapshot>>;
  
  /**
   * Check if provider is available/healthy
   */
  isHealthy(): Promise<boolean>;
  
  /**
   * Get provider-specific rate limits
   */
  getRateLimits(): {
    requestsPerSecond: number;
    requestsPerMinute: number;
    requestsPerHour: number;
  };
}

export abstract class BaseMarketDataProvider implements MarketDataProvider {
  abstract name: string;
  
  abstract getProject(symbol: string): Promise<ProjectRef | null>;
  abstract getSnapshot(symbol: string): Promise<MarketSnapshot | null>;
  
  // Default implementations
  async searchProjects(query: string): Promise<ProjectRef[]> {
    // Default: try to get single project by symbol
    const project = await this.getProject(query.toUpperCase());
    return project ? [project] : [];
  }
  
  async getBatchSnapshots(symbols: string[]): Promise<Map<string, MarketSnapshot>> {
    const results = new Map<string, MarketSnapshot>();
    
    // Default: sequential requests (override for batch support)
    for (const symbol of symbols) {
      try {
        const snapshot = await this.getSnapshot(symbol);
        if (snapshot) {
          results.set(symbol, snapshot);
        }
      } catch (error) {
        console.warn(`Failed to get snapshot for ${symbol} from ${this.name}:`, error);
      }
    }
    
    return results;
  }
  
  async isHealthy(): Promise<boolean> {
    try {
      // Test with a common symbol
      await this.getSnapshot('BTC');
      return true;
    } catch {
      return false;
    }
  }
  
  getRateLimits() {
    return {
      requestsPerSecond: 5,
      requestsPerMinute: 100,
      requestsPerHour: 1000
    };
  }
  
  protected formatNumber(value: any): number | null {
    if (value === null || value === undefined || value === '') return null;
    const num = Number(value);
    return isNaN(num) ? null : num;
  }
  
  protected formatDate(value: any): string | null {
    if (!value) return null;
    try {
      return new Date(value).toISOString();
    } catch {
      return null;
    }
  }
}