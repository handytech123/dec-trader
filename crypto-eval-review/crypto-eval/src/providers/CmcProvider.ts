import { BaseMarketDataProvider, ProjectRef, MarketSnapshot } from './MarketDataProvider';

interface CmcQuote {
  price: number;
  volume_24h: number;
  volume_change_24h: number;
  percent_change_1h: number;
  percent_change_24h: number;
  percent_change_7d: number;
  percent_change_30d: number;
  percent_change_60d: number;
  percent_change_90d: number;
  market_cap: number;
  market_cap_dominance: number;
  fully_diluted_market_cap: number;
  last_updated: string;
}

interface CmcCryptocurrency {
  id: number;
  name: string;
  symbol: string;
  slug: string;
  num_market_pairs: number;
  date_added: string;
  tags: string[];
  max_supply: number | null;
  circulating_supply: number;
  total_supply: number;
  platform: any;
  cmc_rank: number;
  self_reported_circulating_supply: number | null;
  self_reported_market_cap: number | null;
  tvl_ratio: number | null;
  last_updated: string;
  quote: {
    USD: CmcQuote;
  };
}

interface CmcMapItem {
  id: number;
  name: string;
  symbol: string;
  slug: string;
  rank: number;
  is_active: 1 | 0;
  first_historical_data: string;
  last_historical_data: string;
  platform: any;
}

export class CmcProvider extends BaseMarketDataProvider {
  name = 'CoinMarketCap';
  private baseUrl = 'https://pro-api.coinmarketcap.com/v1';
  private apiKey: string | null = null;
  private coinsList: Map<string, number> = new Map(); // symbol -> id mapping
  private coinsListLastFetch = 0;
  private readonly CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

  constructor(apiKey?: string) {
    super();
    this.apiKey = apiKey || process.env.CMC_API_KEY || null;
  }

  async getProject(symbol: string): Promise<ProjectRef | null> {
    if (!this.apiKey) {
      console.warn('CMC API key not provided');
      return null;
    }

    try {
      await this.ensureCoinsListLoaded();
      
      const coinId = this.coinsList.get(symbol.toUpperCase());
      if (!coinId) return null;

      const response = await fetch(
        `${this.baseUrl}/cryptocurrency/info?id=${coinId}`,
        {
          headers: {
            'X-CMC_PRO_API_KEY': this.apiKey,
            'Accept': 'application/json'
          }
        }
      );

      if (!response.ok) return null;

      const data = await response.json();
      const coin = data.data[coinId];
      
      if (!coin) return null;

      return {
        id: coin.id.toString(),
        symbol: coin.symbol.toUpperCase(),
        name: coin.name,
        slug: coin.slug,
        rank: coin.cmc_rank || null,
        categories: coin.category ? [coin.category] : []
      };
    } catch (error) {
      console.warn(`CMC getProject failed for ${symbol}:`, error);
      return null;
    }
  }

  async getSnapshot(symbol: string): Promise<MarketSnapshot | null> {
    if (!this.apiKey) {
      console.warn('CMC API key not provided');
      return null;
    }

    try {
      const response = await fetch(
        `${this.baseUrl}/cryptocurrency/quotes/latest?symbol=${symbol.toUpperCase()}`,
        {
          headers: {
            'X-CMC_PRO_API_KEY': this.apiKey,
            'Accept': 'application/json'
          }
        }
      );

      if (!response.ok) return null;

      const data = await response.json();
      const coinData = data.data[symbol.toUpperCase()];
      
      if (!coinData) return null;

      const coin: CmcCryptocurrency = Array.isArray(coinData) ? coinData[0] : coinData;
      const usdQuote = coin.quote.USD;

      return {
        symbol: coin.symbol.toUpperCase(),
        name: coin.name,
        price_usd: usdQuote.price,
        market_cap_usd: this.formatNumber(usdQuote.market_cap),
        volume_24h_usd: this.formatNumber(usdQuote.volume_24h),
        circulating_supply: this.formatNumber(coin.circulating_supply),
        total_supply: this.formatNumber(coin.total_supply),
        max_supply: this.formatNumber(coin.max_supply),
        fully_diluted_valuation_usd: this.formatNumber(usdQuote.fully_diluted_market_cap),
        rank: coin.cmc_rank,
        change_1h_pct: this.formatNumber(usdQuote.percent_change_1h),
        change_24h_pct: this.formatNumber(usdQuote.percent_change_24h),
        change_7d_pct: this.formatNumber(usdQuote.percent_change_7d),
        change_30d_pct: this.formatNumber(usdQuote.percent_change_30d),
        ath_usd: null, // Not directly available
        ath_date: null,
        atl_usd: null,
        atl_date: null,
        last_updated: usdQuote.last_updated,
        provider: this.name,
        provider_id: coin.id.toString()
      };
    } catch (error) {
      console.warn(`CMC getSnapshot failed for ${symbol}:`, error);
      return null;
    }
  }

  async searchProjects(query: string): Promise<ProjectRef[]> {
    if (!this.apiKey) return [];

    try {
      // CMC doesn't have a direct search endpoint in the free tier
      // Fall back to symbol lookup
      const project = await this.getProject(query.toUpperCase());
      return project ? [project] : [];
    } catch (error) {
      console.warn(`CMC searchProjects failed for ${query}:`, error);
      return [];
    }
  }

  async getBatchSnapshots(symbols: string[]): Promise<Map<string, MarketSnapshot>> {
    if (!this.apiKey) return new Map();

    try {
      const symbolsString = symbols.join(',');
      const response = await fetch(
        `${this.baseUrl}/cryptocurrency/quotes/latest?symbol=${symbolsString}`,
        {
          headers: {
            'X-CMC_PRO_API_KEY': this.apiKey,
            'Accept': 'application/json'
          }
        }
      );

      if (!response.ok) return new Map();

      const data = await response.json();
      const results = new Map<string, MarketSnapshot>();

      for (const [symbol, coinData] of Object.entries(data.data)) {
        try {
          const coin: CmcCryptocurrency = Array.isArray(coinData) ? (coinData as any)[0] : coinData as any;
          const usdQuote = coin.quote.USD;

          const snapshot: MarketSnapshot = {
            symbol: coin.symbol.toUpperCase(),
            name: coin.name,
            price_usd: usdQuote.price,
            market_cap_usd: this.formatNumber(usdQuote.market_cap),
            volume_24h_usd: this.formatNumber(usdQuote.volume_24h),
            circulating_supply: this.formatNumber(coin.circulating_supply),
            total_supply: this.formatNumber(coin.total_supply),
            max_supply: this.formatNumber(coin.max_supply),
            fully_diluted_valuation_usd: this.formatNumber(usdQuote.fully_diluted_market_cap),
            rank: coin.cmc_rank,
            change_1h_pct: this.formatNumber(usdQuote.percent_change_1h),
            change_24h_pct: this.formatNumber(usdQuote.percent_change_24h),
            change_7d_pct: this.formatNumber(usdQuote.percent_change_7d),
            change_30d_pct: this.formatNumber(usdQuote.percent_change_30d),
            ath_usd: null,
            ath_date: null,
            atl_usd: null,
            atl_date: null,
            last_updated: usdQuote.last_updated,
            provider: this.name,
            provider_id: coin.id.toString()
          };

          results.set(symbol.toUpperCase(), snapshot);
        } catch (error) {
          console.warn(`Failed to process ${symbol}:`, error);
        }
      }

      return results;
    } catch (error) {
      console.warn('CMC getBatchSnapshots failed:', error);
      return new Map();
    }
  }

  async isHealthy(): Promise<boolean> {
    if (!this.apiKey) return false;
    
    try {
      const response = await fetch(`${this.baseUrl}/key/info`, {
        headers: {
          'X-CMC_PRO_API_KEY': this.apiKey,
          'Accept': 'application/json'
        }
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  getRateLimits() {
    return {
      requestsPerSecond: 1,
      requestsPerMinute: 30,
      requestsPerHour: 1000
    };
  }

  private async ensureCoinsListLoaded(): Promise<void> {
    if (!this.apiKey) return;

    const now = Date.now();
    if (this.coinsListLastFetch && (now - this.coinsListLastFetch) < this.CACHE_DURATION) {
      return; // Cache still valid
    }

    try {
      const response = await fetch(`${this.baseUrl}/cryptocurrency/map?listing_status=active&limit=5000`, {
        headers: {
          'X-CMC_PRO_API_KEY': this.apiKey,
          'Accept': 'application/json'
        }
      });

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      this.coinsList.clear();

      for (const coin of data.data) {
        this.coinsList.set(coin.symbol.toUpperCase(), coin.id);
      }

      this.coinsListLastFetch = now;
      console.log(`CMC: Loaded ${this.coinsList.size} coins`);
    } catch (error) {
      console.error('Failed to load CMC coins list:', error);
    }
  }
}