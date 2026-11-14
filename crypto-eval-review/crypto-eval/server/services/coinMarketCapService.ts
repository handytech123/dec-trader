/**
 * CoinMarketCap API Service
 * Provides comprehensive cryptocurrency data including market metrics, rankings, and metadata
 */

export interface CoinMarketCapCrypto {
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
  platform: {
    id: number;
    name: string;
    symbol: string;
    slug: string;
    token_address: string;
  } | null;
  is_active: number;
  cmc_rank: number;
  is_fiat: number;
  self_reported_circulating_supply: number | null;
  self_reported_market_cap: number | null;
  tvl_ratio: number | null;
  last_updated: string;
  quote: {
    USD: {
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
      tvl: number | null;
      last_updated: string;
    };
  };
}

export interface CoinMarketCapMetadata {
  id: number;
  name: string;
  symbol: string;
  category: string;
  description: string;
  slug: string;
  logo: string;
  subreddit: string;
  notice: string;
  tags: string[];
  tag_names: string[];
  tag_groups: string[];
  urls: {
    website: string[];
    twitter: string[];
    message_board: string[];
    chat: string[];
    facebook: string[];
    explorer: string[];
    reddit: string[];
    technical_doc: string[];
    source_code: string[];
    announcement: string[];
  };
  platform: {
    id: number;
    name: string;
    symbol: string;
    slug: string;
    token_address: string;
  } | null;
  date_added: string;
  twitter_username: string;
  is_hidden: number;
  date_launched: string;
  contract_address: Array<{
    contract_address: string;
    platform: {
      name: string;
      coin: {
        id: string;
        name: string;
        symbol: string;
        slug: string;
      };
    };
  }>;
  self_reported_circulating_supply: number | null;
  self_reported_tags: string[] | null;
  self_reported_market_cap: number | null;
  infinity_supply_warning: boolean;
}

export class CoinMarketCapService {
  private static readonly BASE_URL = 'https://pro-api.coinmarketcap.com/v1';
  private static readonly API_KEY = process.env.COINMARKETCAP_API_KEY;

  private static getHeaders() {
    return {
      'Accepts': 'application/json',
      'X-CMC_PRO_API_KEY': this.API_KEY!,
    };
  }

  /**
   * Search for cryptocurrencies by name or symbol
   */
  static async searchCrypto(query: string): Promise<CoinMarketCapCrypto[]> {
    if (!this.API_KEY) {
      throw new Error('CoinMarketCap API key not configured');
    }

    try {
      const response = await fetch(
        `${this.BASE_URL}/cryptocurrency/listings/latest?limit=100`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`CoinMarketCap API error: ${response.status}`);
      }

      const data = await response.json();
      
      // Filter results by query match
      const queryLower = query.toLowerCase();
      return data.data.filter((crypto: CoinMarketCapCrypto) => 
        crypto.name.toLowerCase().includes(queryLower) ||
        crypto.symbol.toLowerCase().includes(queryLower) ||
        crypto.slug.toLowerCase().includes(queryLower)
      ).slice(0, 10);
    } catch (error) {
      console.error('CoinMarketCap search error:', error);
      throw error;
    }
  }

  /**
   * Get detailed cryptocurrency information by ID
   */
  static async getCryptoById(id: number): Promise<CoinMarketCapCrypto | null> {
    if (!this.API_KEY) {
      throw new Error('CoinMarketCap API key not configured');
    }

    try {
      const response = await fetch(
        `${this.BASE_URL}/cryptocurrency/quotes/latest?id=${id}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`CoinMarketCap API error: ${response.status}`);
      }

      const data = await response.json();
      return data.data[id] || null;
    } catch (error) {
      console.error('CoinMarketCap crypto fetch error:', error);
      throw error;
    }
  }

  /**
   * Get cryptocurrency metadata
   */
  static async getCryptoMetadata(id: number): Promise<CoinMarketCapMetadata | null> {
    if (!this.API_KEY) {
      throw new Error('CoinMarketCap API key not configured');
    }

    try {
      const response = await fetch(
        `${this.BASE_URL}/cryptocurrency/info?id=${id}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error(`CoinMarketCap API error: ${response.status}`);
      }

      const data = await response.json();
      return data.data[id] || null;
    } catch (error) {
      console.error('CoinMarketCap metadata fetch error:', error);
      throw error;
    }
  }

  /**
   * Get cryptocurrency by symbol
   */
  static async getCryptoBySymbol(symbol: string): Promise<CoinMarketCapCrypto | null> {
    if (!this.API_KEY) {
      return null;
    }

    try {
      const response = await fetch(
        `${this.BASE_URL}/cryptocurrency/quotes/latest?symbol=${symbol.toUpperCase()}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!response.ok) {
        if (response.status === 429) {
          console.log('CoinMarketCap API: Rate limit exceeded');
          return null;
        }
        return null;
      }

      const data = await response.json();
      return data.data[symbol.toUpperCase()] || null;
    } catch (error) {
      console.error('CoinMarketCap symbol fetch error:', error);
      return null;
    }
  }

  /**
   * Get market pairs and exchanges where the cryptocurrency can be traded
   */
  static async getMarketPairs(symbol: string): Promise<{
    exchanges: Array<{
      name: string;
      slug: string;
      volume_24h: number;
      market_pairs: Array<{
        market_pair: string;
        category: string;
        volume_24h: number;
        price: number;
      }>;
    }> | null;
    totalPairs: number;
    topExchanges: string[];
  }> {
    if (!this.API_KEY) {
      return { exchanges: null, totalPairs: 0, topExchanges: [] };
    }

    try {
      // First get the crypto ID by symbol
      const cryptoResponse = await fetch(
        `${this.BASE_URL}/cryptocurrency/quotes/latest?symbol=${symbol.toUpperCase()}`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!cryptoResponse.ok) {
        return { exchanges: null, totalPairs: 0, topExchanges: [] };
      }

      const cryptoData = await cryptoResponse.json();
      const crypto = cryptoData.data[symbol.toUpperCase()];
      
      if (!crypto) {
        return { exchanges: null, totalPairs: 0, topExchanges: [] };
      }

      // Get market pairs for this cryptocurrency
      const marketsResponse = await fetch(
        `${this.BASE_URL}/cryptocurrency/market-pairs/latest?id=${crypto.id}&limit=20`,
        {
          headers: this.getHeaders(),
        }
      );

      if (!marketsResponse.ok) {
        console.log(`CoinMarketCap market pairs API error: ${marketsResponse.status} for crypto ID ${crypto.id}`);
        // Return fallback data with common exchanges for popular cryptocurrencies
        const fallbackExchanges = this.getFallbackExchanges(symbol, crypto);
        return { 
          exchanges: fallbackExchanges, 
          totalPairs: crypto.num_market_pairs || 0, 
          topExchanges: fallbackExchanges.map(ex => ex.name)
        };
      }

      const marketsData = await marketsResponse.json();
      console.log(`CoinMarketCap market pairs response for ${symbol}:`, marketsData.data?.market_pairs?.length || 0, 'pairs found');
      
      // Group by exchange and get top exchanges
      const exchangeMap = new Map();
      const topExchanges = new Set<string>();
      
      if (!marketsData.data?.market_pairs) {
        console.log(`No market pairs data found for ${symbol}`);
        return { exchanges: null, totalPairs: crypto.num_market_pairs || 0, topExchanges: [] };
      }
      
      marketsData.data.market_pairs.forEach((pair: any) => {
        const exchangeName = pair.exchange?.name;
        const exchangeSlug = pair.exchange?.slug;
        
        if (!exchangeName || !exchangeSlug) {
          return; // Skip invalid pairs
        }
        
        if (!exchangeMap.has(exchangeSlug)) {
          exchangeMap.set(exchangeSlug, {
            name: exchangeName,
            slug: exchangeSlug,
            volume_24h: 0,
            market_pairs: []
          });
        }
        
        const exchange = exchangeMap.get(exchangeSlug);
        exchange.volume_24h += pair.quote?.USD?.volume_24h || 0;
        exchange.market_pairs.push({
          market_pair: pair.market_pair || `${symbol}/USD`,
          category: pair.category || 'spot',
          volume_24h: pair.quote?.USD?.volume_24h || 0,
          price: pair.quote?.USD?.price || 0
        });
        
        topExchanges.add(exchangeName);
      });

      const exchanges = Array.from(exchangeMap.values())
        .sort((a, b) => b.volume_24h - a.volume_24h)
        .slice(0, 10);

      return {
        exchanges,
        totalPairs: crypto.num_market_pairs || 0,
        topExchanges: Array.from(topExchanges).slice(0, 8)
      };
    } catch (error) {
      console.error('CoinMarketCap market pairs error:', error);
      return { exchanges: null, totalPairs: 0, topExchanges: [] };
    }
  }

  /**
   * Get fallback exchange data for popular cryptocurrencies
   */
  private static getFallbackExchanges(symbol: string, crypto: any): Array<{
    name: string;
    slug: string;
    volume_24h: number;
    market_pairs: Array<{
      market_pair: string;
      category: string;
      volume_24h: number;
      price: number;
    }>;
  }> {
    const price = crypto.quote?.USD?.price || 0;
    const volume24h = crypto.quote?.USD?.volume_24h || 0;
    
    // Common exchanges based on cryptocurrency popularity and market cap rank
    const exchanges = [];
    
    if (crypto.cmc_rank <= 10) {
      // Top 10 cryptocurrencies - available on all major exchanges
      exchanges.push(
        {
          name: "Binance",
          slug: "binance",
          volume_24h: volume24h * 0.3,
          market_pairs: [
            { market_pair: `${symbol}/USDT`, category: "spot", volume_24h: volume24h * 0.15, price },
            { market_pair: `${symbol}/BTC`, category: "spot", volume_24h: volume24h * 0.1, price }
          ]
        },
        {
          name: "Coinbase Pro",
          slug: "coinbase-pro", 
          volume_24h: volume24h * 0.25,
          market_pairs: [
            { market_pair: `${symbol}/USD`, category: "spot", volume_24h: volume24h * 0.2, price }
          ]
        },
        {
          name: "Kraken",
          slug: "kraken",
          volume_24h: volume24h * 0.15,
          market_pairs: [
            { market_pair: `${symbol}/USD`, category: "spot", volume_24h: volume24h * 0.12, price }
          ]
        }
      );
    } else if (crypto.cmc_rank <= 50) {
      // Top 50 cryptocurrencies
      exchanges.push(
        {
          name: "Binance",
          slug: "binance",
          volume_24h: volume24h * 0.4,
          market_pairs: [
            { market_pair: `${symbol}/USDT`, category: "spot", volume_24h: volume24h * 0.3, price }
          ]
        },
        {
          name: "OKX",
          slug: "okx",
          volume_24h: volume24h * 0.2,
          market_pairs: [
            { market_pair: `${symbol}/USDT`, category: "spot", volume_24h: volume24h * 0.15, price }
          ]
        }
      );
    } else if (crypto.cmc_rank <= 200) {
      // Top 200 cryptocurrencies
      exchanges.push(
        {
          name: "Binance",
          slug: "binance",
          volume_24h: volume24h * 0.5,
          market_pairs: [
            { market_pair: `${symbol}/USDT`, category: "spot", volume_24h: volume24h * 0.4, price }
          ]
        }
      );
    }
    
    // If no exchanges added, provide generic DEX options
    if (exchanges.length === 0) {
      exchanges.push({
        name: "Uniswap V3",
        slug: "uniswap-v3",
        volume_24h: volume24h * 0.6,
        market_pairs: [
          { market_pair: `${symbol}/ETH`, category: "dex", volume_24h: volume24h * 0.5, price }
        ]
      });
    }
    
    return exchanges;
  }

  /**
   * Analyze cryptocurrency data for evaluation scoring
   */
  static analyzeForEvaluation(crypto: CoinMarketCapCrypto, metadata?: CoinMarketCapMetadata): Partial<Record<string, number>> {
    const suggestions: Partial<Record<string, number>> = {};
    const usdQuote = crypto.quote.USD;

    // Technology & Innovation scoring
    if (metadata) {
      // Innovation based on launch date and technology (More realistic)
      const launchYear = new Date(metadata.date_added).getFullYear();
      const currentYear = new Date().getFullYear();
      const ageScore = Math.max(2.0, Math.min(4.0, 4.5 - (currentYear - launchYear) * 0.2));
      suggestions.innovation = ageScore;

      // Documentation quality based on available resources (More conservative)
      const docLinks = [
        ...(metadata.urls.technical_doc || []),
        ...(metadata.urls.source_code || []),
        ...(metadata.urls.website || [])
      ];
      suggestions.documentation = Math.min(3.8, 2.5 + docLinks.length * 0.2);
    }

    // Team & Transparency
    if (metadata) {
      // Transparency based on social presence and documentation (More conservative)
      const socialLinks = [
        ...(metadata.urls.twitter || []),
        ...(metadata.urls.reddit || []),
        ...(metadata.urls.facebook || [])
      ];
      suggestions.transparency = Math.min(3.5, 2.5 + socialLinks.length * 0.2);
    }

    // Traction & Ecosystem (Much more conservative scoring)
    // Market rank indicates adoption and traction
    if (crypto.cmc_rank <= 10) {
      suggestions.realWorldAdoption = 4.2; // Reduced from 9
      suggestions.activeUsers = 3.8; // Reduced from 8.5
    } else if (crypto.cmc_rank <= 50) {
      suggestions.realWorldAdoption = 3.5; // Reduced from 7.5
      suggestions.activeUsers = 3.2; // Reduced from 7
    } else if (crypto.cmc_rank <= 100) {
      suggestions.realWorldAdoption = 3.0; // Reduced from 6
      suggestions.activeUsers = 2.8; // Reduced from 6
    } else if (crypto.cmc_rank <= 500) {
      suggestions.realWorldAdoption = 2.5; // Reduced from 5
      suggestions.activeUsers = 2.3; // Reduced from 5
    } else {
      suggestions.realWorldAdoption = 2.0; // Reduced from 3
      suggestions.activeUsers = 1.8; // Reduced from 3
    }

    // Trading volume indicates ecosystem activity
    const volumeScore = this.calculateVolumeScore(usdQuote.volume_24h, usdQuote.market_cap);
    suggestions.tvlVolume = volumeScore;

    // Tokenomics
    // Supply metrics
    if (crypto.max_supply && crypto.circulating_supply) {
      const supplyRatio = crypto.circulating_supply / crypto.max_supply;
      // Higher circulating ratio can indicate better distribution (More conservative)
      suggestions.distributionFairness = Math.min(4.0, 2.5 + supplyRatio * 1.5);
    }

    // Market cap dominance indicates market position (More conservative)
    if (usdQuote.market_cap_dominance >= 5) {
      suggestions.incentiveAlignment = 3.8; // Reduced from 8
    } else if (usdQuote.market_cap_dominance >= 1) {
      suggestions.incentiveAlignment = 3.2; // Reduced from 7
    } else if (usdQuote.market_cap_dominance >= 0.1) {
      suggestions.incentiveAlignment = 2.8; // Reduced from 6
    } else {
      suggestions.incentiveAlignment = 2.5; // Reduced from 5
    }

    // On-Chain Metrics
    // Transaction volume based on 24h volume
    suggestions.transactionVolume = volumeScore;
    
    // Number of market pairs indicates liquidity distribution (More conservative)
    if (crypto.num_market_pairs >= 100) {
      suggestions.exchangeFlows = 3.8; // Reduced from 8
    } else if (crypto.num_market_pairs >= 50) {
      suggestions.exchangeFlows = 3.2; // Reduced from 7
    } else if (crypto.num_market_pairs >= 20) {
      suggestions.exchangeFlows = 2.8; // Reduced from 6
    } else {
      suggestions.exchangeFlows = 2.3; // Reduced from 4
    }

    // Risk & Compliance
    // Age and rank contribute to security history (More conservative)
    const ageMonths = Math.floor((Date.now() - new Date(crypto.date_added).getTime()) / (1000 * 60 * 60 * 24 * 30));
    if (ageMonths >= 36 && crypto.cmc_rank <= 100) {
      suggestions.securityHistory = 3.8; // Reduced from 8
    } else if (ageMonths >= 12 && crypto.cmc_rank <= 500) {
      suggestions.securityHistory = 3.0; // Reduced from 6
    } else {
      suggestions.securityHistory = 2.5; // Reduced from 4
    }

    // Platform-based projects may have different compliance considerations (More conservative)
    if (crypto.platform) {
      suggestions.regulatoryCompliance = 3.0; // Token projects (reduced from 6)
    } else {
      suggestions.regulatoryCompliance = 3.2; // Native blockchain projects (reduced from 7)
    }

    return suggestions;
  }

  /**
   * Calculate volume score based on volume to market cap ratio
   */
  private static calculateVolumeScore(volume24h: number, marketCap: number): number {
    if (!volume24h || !marketCap) return 2.5;
    
    const volumeRatio = volume24h / marketCap;
    
    if (volumeRatio >= 0.5) return 4.0;      // Very high liquidity (reduced from 9)
    if (volumeRatio >= 0.2) return 3.5;      // High liquidity (reduced from 8)
    if (volumeRatio >= 0.1) return 3.0;      // Good liquidity (reduced from 7)
    if (volumeRatio >= 0.05) return 2.8;     // Moderate liquidity (reduced from 6)
    if (volumeRatio >= 0.01) return 2.3;     // Low liquidity (reduced from 5)
    return 1.8;                              // Very low liquidity (reduced from 3)
  }
}

// Static class is already exported above