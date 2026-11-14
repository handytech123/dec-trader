import { BaseMarketDataProvider, ProjectRef, MarketSnapshot } from './MarketDataProvider';

interface PaprikaCoin {
  id: string;
  name: string;
  symbol: string;
  rank: number;
  is_new: boolean;
  is_active: boolean;
  type: string;
}

interface PaprikaTickerData {
  id: string;
  name: string;
  symbol: string;
  rank: number;
  circulating_supply: number;
  total_supply: number;
  max_supply: number;
  beta_value: number;
  first_data_at: string;
  last_updated: string;
  quotes: {
    USD: {
      price: number;
      volume_24h: number;
      volume_24h_change_24h: number;
      market_cap: number;
      market_cap_change_24h: number;
      percent_change_15m: number;
      percent_change_30m: number;
      percent_change_1h: number;
      percent_change_6h: number;
      percent_change_12h: number;
      percent_change_24h: number;
      percent_change_7d: number;
      percent_change_30d: number;
      percent_change_1y: number;
      ath_price: number;
      ath_date: string;
      percent_from_price_ath: number;
    };
  };
}

export class PaprikaProvider extends BaseMarketDataProvider {
  name = 'CoinPaprika';
  private baseUrl = 'https://api.coinpaprika.com/v1';
  private coinsList: Map<string, string> = new Map(); // symbol -> id mapping
  private coinsListLastFetch = 0;
  private readonly CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

  async getProject(symbol: string): Promise<ProjectRef | null> {
    try {
      await this.ensureCoinsListLoaded();
      
      const coinId = this.coinsList.get(symbol.toLowerCase());
      if (!coinId) return null;

      const response = await fetch(`${this.baseUrl}/coins/${coinId}`);
      if (!response.ok) return null;

      const coin = await response.json();
      
      return {
        id: coin.id,
        symbol: coin.symbol.toUpperCase(),
        name: coin.name,
        slug: coin.id,
        rank: coin.rank
      };
    } catch (error) {
      console.warn(`CoinPaprika getProject failed for ${symbol}:`, error);
      return null;
    }
  }

  async getSnapshot(symbol: string): Promise<MarketSnapshot | null> {
    try {
      await this.ensureCoinsListLoaded();
      
      const coinId = this.coinsList.get(symbol.toLowerCase());
      if (!coinId) return null;

      const response = await fetch(`${this.baseUrl}/tickers/${coinId}`);
      if (!response.ok) return null;

      const data: PaprikaTickerData = await response.json();
      const usdQuote = data.quotes.USD;

      return {
        symbol: data.symbol.toUpperCase(),
        name: data.name,
        price_usd: usdQuote.price,
        market_cap_usd: this.formatNumber(usdQuote.market_cap),
        volume_24h_usd: this.formatNumber(usdQuote.volume_24h),
        circulating_supply: this.formatNumber(data.circulating_supply),
        total_supply: this.formatNumber(data.total_supply),
        max_supply: this.formatNumber(data.max_supply),
        fully_diluted_valuation_usd: data.max_supply && usdQuote.price 
          ? data.max_supply * usdQuote.price 
          : null,
        rank: data.rank,
        change_1h_pct: this.formatNumber(usdQuote.percent_change_1h),
        change_24h_pct: this.formatNumber(usdQuote.percent_change_24h),
        change_7d_pct: this.formatNumber(usdQuote.percent_change_7d),
        change_30d_pct: this.formatNumber(usdQuote.percent_change_30d),
        ath_usd: this.formatNumber(usdQuote.ath_price),
        ath_date: this.formatDate(usdQuote.ath_date),
        atl_usd: null, // Not provided by CoinPaprika
        atl_date: null,
        last_updated: data.last_updated,
        provider: this.name,
        provider_id: data.id
      };
    } catch (error) {
      console.warn(`CoinPaprika getSnapshot failed for ${symbol}:`, error);
      return null;
    }
  }

  async searchProjects(query: string): Promise<ProjectRef[]> {
    try {
      const response = await fetch(`${this.baseUrl}/search?q=${encodeURIComponent(query)}`);
      if (!response.ok) return [];

      const data = await response.json();
      
      return data.currencies?.slice(0, 10).map((coin: any) => ({
        id: coin.id,
        symbol: coin.symbol.toUpperCase(),
        name: coin.name,
        slug: coin.id,
        rank: coin.rank
      })) || [];
    } catch (error) {
      console.warn(`CoinPaprika searchProjects failed for ${query}:`, error);
      return [];
    }
  }

  async getBatchSnapshots(symbols: string[]): Promise<Map<string, MarketSnapshot>> {
    try {
      // CoinPaprika doesn't have a native batch endpoint
      // Use the base implementation (sequential requests)
      return super.getBatchSnapshots(symbols);
    } catch (error) {
      console.warn('CoinPaprika getBatchSnapshots failed:', error);
      return new Map();
    }
  }

  getRateLimits() {
    return {
      requestsPerSecond: 10,
      requestsPerMinute: 20000,
      requestsPerHour: 200000
    };
  }

  private async ensureCoinsListLoaded(): Promise<void> {
    const now = Date.now();
    if (this.coinsListLastFetch && (now - this.coinsListLastFetch) < this.CACHE_DURATION) {
      return; // Cache still valid
    }

    try {
      const response = await fetch(`${this.baseUrl}/coins`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const coinsList: PaprikaCoin[] = await response.json();
      this.coinsList.clear();

      for (const coin of coinsList) {
        if (coin.is_active) {
          this.coinsList.set(coin.symbol.toLowerCase(), coin.id);
        }
      }

      this.coinsListLastFetch = now;
      console.log(`CoinPaprika: Loaded ${this.coinsList.size} coins`);
    } catch (error) {
      console.error('Failed to load CoinPaprika coins list:', error);
    }
  }
}