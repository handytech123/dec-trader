/**
 * CoinGecko API Service for comprehensive market data
 * Provides market data, categories, and historical information
 */

export interface CoinGeckoMarket {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number;
  fully_diluted_valuation: number;
  total_volume: number;
  high_24h: number;
  low_24h: number;
  price_change_24h: number;
  price_change_percentage_24h: number;
  price_change_percentage_7d_in_currency: number;
  price_change_percentage_30d_in_currency: number;
  market_cap_change_24h: number;
  market_cap_change_percentage_24h: number;
  circulating_supply: number;
  total_supply: number;
  max_supply: number;
  ath: number;
  ath_change_percentage: number;
  ath_date: string;
  atl: number;
  atl_change_percentage: number;
  atl_date: string;
  roi: {
    times: number;
    currency: string;
    percentage: number;
  } | null;
  last_updated: string;
}

export interface CoinGeckoHistorical {
  id: string;
  prices: [number, number][];
  market_caps: [number, number][];
  total_volumes: [number, number][];
}

export interface CoinGeckoCategory {
  category_id: string;
  name: string;
  market_cap: number;
  market_cap_change_24h: number;
  volume_24h: number;
  updated_at: string;
}

export class CoinGeckoService {
  private static readonly BASE_URL = 'https://api.coingecko.com/api/v3';
  private static readonly RATE_LIMIT_DELAY = 1000; // 1 second between calls for free tier

  /**
   * Get market data for cryptocurrencies
   */
  static async getMarkets(options: {
    vs_currency?: string;
    order?: string;
    per_page?: number;
    page?: number;
    sparkline?: boolean;
    price_change_percentage?: string;
    category?: string;
  } = {}): Promise<CoinGeckoMarket[]> {
    try {
      const paramObj: Record<string, string> = {
        vs_currency: options.vs_currency || 'usd',
        order: options.order || 'market_cap_desc',
        per_page: (options.per_page || 100).toString(),
        page: (options.page || 1).toString(),
        sparkline: (options.sparkline || false).toString(),
        price_change_percentage: options.price_change_percentage || '24h,7d,30d'
      };
      
      if (options.category) {
        paramObj.category = options.category;
      }

      const params = new URLSearchParams(paramObj);

      const response = await fetch(`${this.BASE_URL}/coins/markets?${params}`);
      
      if (!response.ok) {
        if (response.status === 429) {
          console.log('CoinGecko API: Rate limit exceeded');
          await this.delay(this.RATE_LIMIT_DELAY * 2);
          return [];
        }
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      await this.delay(this.RATE_LIMIT_DELAY);
      return data;
    } catch (error) {
      console.error('CoinGecko markets fetch error:', error);
      return [];
    }
  }

  /**
   * Get historical market data for a specific coin
   */
  static async getHistoricalData(
    coinId: string,
    days: number = 30,
    interval?: 'hourly' | 'daily'
  ): Promise<CoinGeckoHistorical | null> {
    try {
      const params = new URLSearchParams({
        vs_currency: 'usd',
        days: days.toString(),
        ...(interval && { interval })
      });

      const response = await fetch(
        `${this.BASE_URL}/coins/${coinId}/market_chart?${params}`
      );

      if (!response.ok) {
        if (response.status === 429) {
          console.log('CoinGecko API: Rate limit exceeded');
          return null;
        }
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      await this.delay(this.RATE_LIMIT_DELAY);
      
      return {
        id: coinId,
        prices: data.prices || [],
        market_caps: data.market_caps || [],
        total_volumes: data.total_volumes || []
      };
    } catch (error) {
      console.error('CoinGecko historical data fetch error:', error);
      return null;
    }
  }

  /**
   * Get categories with market data
   */
  static async getCategories(): Promise<CoinGeckoCategory[]> {
    try {
      const response = await fetch(`${this.BASE_URL}/coins/categories`);
      
      if (!response.ok) {
        if (response.status === 429) {
          console.log('CoinGecko API: Rate limit exceeded');
          return [];
        }
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      await this.delay(this.RATE_LIMIT_DELAY);
      return data;
    } catch (error) {
      console.error('CoinGecko categories fetch error:', error);
      return [];
    }
  }

  /**
   * Search for coins by query
   */
  static async searchCoins(query: string): Promise<Array<{
    id: string;
    name: string;
    symbol: string;
    market_cap_rank: number;
    thumb: string;
    large: string;
  }>> {
    try {
      const response = await fetch(`${this.BASE_URL}/search?query=${encodeURIComponent(query)}`);
      
      if (!response.ok) {
        if (response.status === 429) {
          console.log('CoinGecko API: Rate limit exceeded');
          return [];
        }
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      await this.delay(this.RATE_LIMIT_DELAY);
      return data.coins || [];
    } catch (error) {
      console.error('CoinGecko search error:', error);
      return [];
    }
  }

  /**
   * Get detailed coin information
   */
  static async getCoinDetails(coinId: string): Promise<any> {
    try {
      const response = await fetch(
        `${this.BASE_URL}/coins/${coinId}?localization=false&tickers=false&community_data=false&developer_data=true&sparkline=false`
      );

      if (!response.ok) {
        if (response.status === 429) {
          console.log('CoinGecko API: Rate limit exceeded');
          return null;
        }
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      await this.delay(this.RATE_LIMIT_DELAY);
      return data;
    } catch (error) {
      console.error('CoinGecko coin details fetch error:', error);
      return null;
    }
  }

  /**
   * Get trending coins
   */
  static async getTrendingCoins(): Promise<Array<{
    item: {
      id: string;
      name: string;
      symbol: string;
      market_cap_rank: number;
      thumb: string;
      small: string;
      large: string;
      slug: string;
      price_btc: number;
      score: number;
    };
  }>> {
    try {
      const response = await fetch(`${this.BASE_URL}/search/trending`);
      
      if (!response.ok) {
        if (response.status === 429) {
          console.log('CoinGecko API: Rate limit exceeded');
          return [];
        }
        throw new Error(`CoinGecko API error: ${response.status}`);
      }

      const data = await response.json();
      await this.delay(this.RATE_LIMIT_DELAY);
      return data.coins || [];
    } catch (error) {
      console.error('CoinGecko trending fetch error:', error);
      return [];
    }
  }

  /**
   * Utility method to add delay between API calls
   */
  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}