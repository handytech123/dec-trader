import { BaseMarketDataProvider, ProjectRef, MarketSnapshot } from './MarketDataProvider';

interface CoinGeckoSimplePrice {
  [key: string]: {
    usd: number;
    usd_market_cap: number;
    usd_24h_vol: number;
    usd_24h_change: number;
    last_updated_at: number;
  };
}

interface CoinGeckoCoin {
  id: string;
  symbol: string;
  name: string;
  market_cap_rank: number | null;
  current_price: number;
  market_cap: number | null;
  total_volume: number | null;
  circulating_supply: number | null;
  total_supply: number | null;
  max_supply: number | null;
  fully_diluted_valuation: number | null;
  price_change_percentage_1h_in_currency: number | null;
  price_change_percentage_24h_in_currency: number | null;
  price_change_percentage_7d_in_currency: number | null;
  price_change_percentage_30d_in_currency: number | null;
  ath: number | null;
  ath_date: string | null;
  atl: number | null;
  atl_date: string | null;
  last_updated: string;
}

export class CoinGeckoProvider extends BaseMarketDataProvider {
  name = 'CoinGecko';
  private baseUrl = 'https://api.coingecko.com/api/v3';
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
        rank: coin.market_cap_rank,
        categories: coin.categories || []
      };
    } catch (error) {
      console.warn(`CoinGecko getProject failed for ${symbol}:`, error);
      return null;
    }
  }

  async getSnapshot(symbol: string): Promise<MarketSnapshot | null> {
    try {
      await this.ensureCoinsListLoaded();
      
      const coinId = this.coinsList.get(symbol.toLowerCase());
      if (!coinId) return null;

      const response = await fetch(
        `${this.baseUrl}/coins/markets?vs_currency=usd&ids=${coinId}&order=market_cap_desc&per_page=1&page=1&sparkline=false&price_change_percentage=1h,24h,7d,30d`
      );

      if (!response.ok) return null;

      const data: CoinGeckoCoin[] = await response.json();
      if (!data.length) return null;

      const coin = data[0];

      return {
        symbol: coin.symbol.toUpperCase(),
        name: coin.name,
        price_usd: coin.current_price,
        market_cap_usd: this.formatNumber(coin.market_cap),
        volume_24h_usd: this.formatNumber(coin.total_volume),
        circulating_supply: this.formatNumber(coin.circulating_supply),
        total_supply: this.formatNumber(coin.total_supply),
        max_supply: this.formatNumber(coin.max_supply),
        fully_diluted_valuation_usd: this.formatNumber(coin.fully_diluted_valuation),
        rank: coin.market_cap_rank,
        change_1h_pct: this.formatNumber(coin.price_change_percentage_1h_in_currency),
        change_24h_pct: this.formatNumber(coin.price_change_percentage_24h_in_currency),
        change_7d_pct: this.formatNumber(coin.price_change_percentage_7d_in_currency),
        change_30d_pct: this.formatNumber(coin.price_change_percentage_30d_in_currency),
        ath_usd: this.formatNumber(coin.ath),
        ath_date: this.formatDate(coin.ath_date),
        atl_usd: this.formatNumber(coin.atl),
        atl_date: this.formatDate(coin.atl_date),
        last_updated: coin.last_updated,
        provider: this.name,
        provider_id: coin.id
      };
    } catch (error) {
      console.warn(`CoinGecko getSnapshot failed for ${symbol}:`, error);
      return null;
    }
  }

  async searchProjects(query: string): Promise<ProjectRef[]> {
    try {
      const response = await fetch(`${this.baseUrl}/search?query=${encodeURIComponent(query)}`);
      if (!response.ok) return [];

      const data = await response.json();
      
      return data.coins?.slice(0, 10).map((coin: any) => ({
        id: coin.id,
        symbol: coin.symbol.toUpperCase(),
        name: coin.name,
        slug: coin.id,
        rank: coin.market_cap_rank
      })) || [];
    } catch (error) {
      console.warn(`CoinGecko searchProjects failed for ${query}:`, error);
      return [];
    }
  }

  async getBatchSnapshots(symbols: string[]): Promise<Map<string, MarketSnapshot>> {
    try {
      await this.ensureCoinsListLoaded();
      
      // Get coin IDs for all symbols
      const coinIds = symbols
        .map(symbol => this.coinsList.get(symbol.toLowerCase()))
        .filter(Boolean) as string[];

      if (!coinIds.length) return new Map();

      const response = await fetch(
        `${this.baseUrl}/coins/markets?vs_currency=usd&ids=${coinIds.join(',')}&order=market_cap_desc&per_page=${coinIds.length}&page=1&sparkline=false&price_change_percentage=1h,24h,7d,30d`
      );

      if (!response.ok) return new Map();

      const coins: CoinGeckoCoin[] = await response.json();
      const results = new Map<string, MarketSnapshot>();

      for (const coin of coins) {
        const snapshot: MarketSnapshot = {
          symbol: coin.symbol.toUpperCase(),
          name: coin.name,
          price_usd: coin.current_price,
          market_cap_usd: this.formatNumber(coin.market_cap),
          volume_24h_usd: this.formatNumber(coin.total_volume),
          circulating_supply: this.formatNumber(coin.circulating_supply),
          total_supply: this.formatNumber(coin.total_supply),
          max_supply: this.formatNumber(coin.max_supply),
          fully_diluted_valuation_usd: this.formatNumber(coin.fully_diluted_valuation),
          rank: coin.market_cap_rank,
          change_1h_pct: this.formatNumber(coin.price_change_percentage_1h_in_currency),
          change_24h_pct: this.formatNumber(coin.price_change_percentage_24h_in_currency),
          change_7d_pct: this.formatNumber(coin.price_change_percentage_7d_in_currency),
          change_30d_pct: this.formatNumber(coin.price_change_percentage_30d_in_currency),
          ath_usd: this.formatNumber(coin.ath),
          ath_date: this.formatDate(coin.ath_date),
          atl_usd: this.formatNumber(coin.atl),
          atl_date: this.formatDate(coin.atl_date),
          last_updated: coin.last_updated,
          provider: this.name,
          provider_id: coin.id
        };

        results.set(coin.symbol.toUpperCase(), snapshot);
      }

      return results;
    } catch (error) {
      console.warn('CoinGecko getBatchSnapshots failed:', error);
      return new Map();
    }
  }

  getRateLimits() {
    return {
      requestsPerSecond: 10,
      requestsPerMinute: 30,
      requestsPerHour: 1000
    };
  }

  private async ensureCoinsListLoaded(): Promise<void> {
    const now = Date.now();
    if (this.coinsListLastFetch && (now - this.coinsListLastFetch) < this.CACHE_DURATION) {
      return; // Cache still valid
    }

    try {
      const response = await fetch(`${this.baseUrl}/coins/list`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const coinsList = await response.json();
      this.coinsList.clear();

      for (const coin of coinsList) {
        this.coinsList.set(coin.symbol.toLowerCase(), coin.id);
      }

      this.coinsListLastFetch = now;
      console.log(`CoinGecko: Loaded ${this.coinsList.size} coins`);
    } catch (error) {
      console.error('Failed to load CoinGecko coins list:', error);
    }
  }
}