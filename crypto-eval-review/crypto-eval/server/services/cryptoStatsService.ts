interface CryptoStatsMetrics {
  market_cap_rank?: number;
  total_supply?: number;
  circulating_supply?: number;
  max_supply?: number;
  price_usd?: number;
  volume_24h?: number;
  market_cap?: number;
  price_change_24h?: number;
  price_change_7d?: number;
  price_change_30d?: number;
  ath_price?: number;
  ath_date?: string;
  atl_price?: number;
  atl_date?: string;
  liquidity_score?: number;
  developer_score?: number;
  community_score?: number;
  public_interest_score?: number;
}

interface CryptoStatsResponse {
  id: string;
  symbol: string;
  name: string;
  metrics: CryptoStatsMetrics;
  last_updated: string;
  error?: string;
}

class CryptoStatsService {
  private readonly baseUrl: string;
  private readonly apiKey: string;

  constructor() {
    this.baseUrl = process.env.CRYPTOSTATS_API_URL || 'https://openapiv1.coinstats.app';
    this.apiKey = process.env.COINSTATS_API_KEY || '';
    
    console.log('CoinStats API configured as primary analytics source with rate limits (5 RPS)');
    
    if (!this.apiKey) {
      console.warn('CoinStats API key not configured - advanced metrics will be limited');
    }
  }

  async getCryptoStats(symbol: string): Promise<CryptoStatsResponse | null> {
    try {
      // Add delay to respect 5 RPS limit
      await new Promise(resolve => setTimeout(resolve, 250));

      const headers: Record<string, string> = {
        'Accept': 'application/json',
        'User-Agent': 'CryptoScore/1.0'
      };

      if (this.apiKey) {
        headers['X-API-KEY'] = this.apiKey;
      }

      // Map common symbols to CoinStats coin IDs
      const symbolToIdMap: Record<string, string> = {
        'btc': 'bitcoin',
        'eth': 'ethereum', 
        'usdt': 'tether',
        'usdc': 'usd-coin',
        'bnb': 'binancecoin',
        'sol': 'solana',
        'xrp': 'ripple',
        'ada': 'cardano',
        'avax': 'avalanche-2',
        'doge': 'dogecoin',
        'dot': 'polkadot',
        'matic': 'polygon',
        'shib': 'shiba-inu',
        'trx': 'tron',
        'dai': 'dai',
        'ltc': 'litecoin',
        'bch': 'bitcoin-cash',
        'link': 'chainlink',
        'atom': 'cosmos',
        'etc': 'ethereum-classic',
        'xlm': 'stellar',
        'uni': 'uniswap',
        'pepe': 'pepe',
        'cpool': 'clearpool'
      };
      
      const coinId = symbolToIdMap[symbol.toLowerCase()] || symbol.toLowerCase();
      
      let response = await fetch(`${this.baseUrl}/coins/${coinId}`, {
        headers
      });

      // If exact match fails, try search API
      if (!response.ok && response.status === 404) {
        console.log(`Direct lookup failed for ${coinId}, trying search...`);
        
        const searchResponse = await fetch(`${this.baseUrl}/coins?limit=5&search=${symbol}`, {
          headers
        });
        
        if (searchResponse.ok) {
          const searchData = await searchResponse.json();
          if (searchData.result && searchData.result.length > 0) {
            // Find exact symbol match or use first result
            const exactMatch = searchData.result.find((coin: any) => 
              coin.symbol.toLowerCase() === symbol.toLowerCase()
            );
            const coinMatch = exactMatch || searchData.result[0];
            
            // Get detailed data for the matched coin
            response = await fetch(`${this.baseUrl}/coins/${coinMatch.id}`, {
              headers
            });
          }
        }
      }

      if (!response.ok) {
        if (response.status === 429) {
          console.log('CryptoStats API: Rate limit exceeded, using fallback metrics');
          return {
            id: symbol,
            symbol: symbol.toUpperCase(),
            name: symbol,
            metrics: {
              liquidity_score: 5, // Default moderate score
              market_cap_rank: undefined,
              price_change_24h: 0
            },
            last_updated: new Date().toISOString(),
            error: 'Rate limit exceeded - using fallback data'
          };
        }
        
        if (response.status === 404) {
          console.log(`CryptoStats: Cryptocurrency ${symbol} not found after search`);
          return null;
        }

        console.log(`CryptoStats API response: ${response.status}`);
        return null;
      }

      const data = await response.json();
      return this.processCryptoStatsData(data, symbol);
    } catch (error) {
      console.error('CryptoStats API request failed:', error);
      // Return fallback data instead of null
      return {
        id: symbol,
        symbol: symbol.toUpperCase(),
        name: symbol,
        metrics: {
          liquidity_score: 5,
          market_cap_rank: undefined,
          price_change_24h: 0
        },
        last_updated: new Date().toISOString(),
        error: 'Service temporarily unavailable'
      };
    }
  }

  private processCryptoStatsData(data: any, symbol: string): CryptoStatsResponse {
    // Calculate derived metrics from CoinStats data
    const liquidityScore = this.calculateLiquidityScore({
      volume_24h: data.volume,
      market_cap: data.marketCap,
      market_cap_rank: data.rank
    });
    
    const marketMaturity = this.calculateMarketMaturityScore({
      market_cap_rank: data.rank,
      volume_24h: data.volume,
      market_cap: data.marketCap
    });

    // CoinStats API response format with calculated scores
    return {
      id: data.id || symbol,
      symbol: (data.symbol || symbol).toUpperCase(),
      name: data.name || symbol,
      metrics: {
        market_cap_rank: data.rank,
        total_supply: data.totalSupply,
        circulating_supply: data.availableSupply,
        max_supply: data.totalSupply,
        price_usd: data.price,
        volume_24h: data.volume,
        market_cap: data.marketCap,
        price_change_24h: data.priceChange1d,
        price_change_7d: data.priceChange1w,
        price_change_30d: data.priceChange1m,
        ath_price: data.athPrice,
        ath_date: data.athDate,
        atl_price: data.atlPrice,
        atl_date: data.atlDate,
        liquidity_score: liquidityScore,
        developer_score: undefined,
        community_score: undefined,
        public_interest_score: marketMaturity
      },
      last_updated: data.updatedAt || new Date().toISOString()
    };
  }

  calculateLiquidityScore(metrics: CryptoStatsMetrics): number {
    if (metrics.liquidity_score) {
      return Math.min(Math.max(metrics.liquidity_score, 1), 10);
    }

    // Calculate liquidity score based on volume and market cap
    if (metrics.volume_24h && metrics.market_cap) {
      const volumeToMcapRatio = metrics.volume_24h / metrics.market_cap;
      // Higher volume-to-market cap ratio indicates better liquidity
      if (volumeToMcapRatio > 0.1) return 9;
      if (volumeToMcapRatio > 0.05) return 7;
      if (volumeToMcapRatio > 0.02) return 5;
      if (volumeToMcapRatio > 0.01) return 4;
      return 3;
    }

    return 1;
  }

  calculateMarketMaturityScore(metrics: CryptoStatsMetrics): number {
    let score = 5; // Base score

    // Market cap rank bonus (lower rank = higher score)
    if (metrics.market_cap_rank) {
      if (metrics.market_cap_rank <= 10) score += 3;
      else if (metrics.market_cap_rank <= 50) score += 2;
      else if (metrics.market_cap_rank <= 100) score += 1;
    }

    // Price stability (less volatility = higher score)
    if (metrics.price_change_24h !== undefined) {
      const volatility = Math.abs(metrics.price_change_24h);
      if (volatility < 5) score += 1;
      else if (volatility > 20) score -= 1;
    }

    // ATH distance (closer to ATH might indicate strength)
    if (metrics.price_usd && metrics.ath_price) {
      const athDistance = (metrics.ath_price - metrics.price_usd) / metrics.ath_price;
      if (athDistance < 0.2) score += 1; // Within 20% of ATH
      else if (athDistance > 0.8) score -= 1; // More than 80% from ATH
    }

    return Math.min(Math.max(score, 1), 10);
  }

  analyzeForEvaluation(cryptoStatsData: CryptoStatsResponse): Partial<Record<string, number>> {
    const metrics = cryptoStatsData.metrics;
    const suggestions: Partial<Record<string, number>> = {};

    // Liquidity and trading metrics
    suggestions.liquidityScore = this.calculateLiquidityScore(metrics);
    suggestions.marketMaturity = this.calculateMarketMaturityScore(metrics);

    // Community and development scores (if available)
    if (metrics.community_score) {
      suggestions.communityEngagement = Math.min(Math.max(metrics.community_score, 1), 10);
    }

    if (metrics.developer_score) {
      suggestions.codeQuality = Math.min(Math.max(metrics.developer_score, 1), 10);
    }

    if (metrics.public_interest_score) {
      suggestions.realWorldAdoption = Math.min(Math.max(metrics.public_interest_score, 1), 10);
    }

    // Tokenomics analysis
    if (metrics.total_supply && metrics.circulating_supply) {
      const circulationRatio = metrics.circulating_supply / metrics.total_supply;
      suggestions.distributionFairness = circulationRatio > 0.8 ? 8 : circulationRatio > 0.6 ? 6 : 4;
    }

    // Market position scoring
    if (metrics.market_cap_rank) {
      if (metrics.market_cap_rank <= 20) {
        suggestions.marketPosition = 9;
      } else if (metrics.market_cap_rank <= 100) {
        suggestions.marketPosition = 7;
      } else if (metrics.market_cap_rank <= 500) {
        suggestions.marketPosition = 5;
      } else {
        suggestions.marketPosition = 3;
      }
    }

    return suggestions;
  }

  generateInsights(cryptoStatsData: CryptoStatsResponse): string {
    const metrics = cryptoStatsData.metrics;
    const insights: string[] = [];

    if (metrics.market_cap_rank && metrics.market_cap_rank <= 100) {
      insights.push(`Top ${metrics.market_cap_rank} cryptocurrency by market cap`);
    }

    if (metrics.volume_24h && metrics.market_cap) {
      const volumeRatio = (metrics.volume_24h / metrics.market_cap) * 100;
      if (volumeRatio > 10) {
        insights.push(`High trading activity (${volumeRatio.toFixed(1)}% volume/market cap ratio)`);
      } else if (volumeRatio < 1) {
        insights.push(`Low trading activity (${volumeRatio.toFixed(1)}% volume/market cap ratio)`);
      }
    }

    if (metrics.price_change_7d !== undefined) {
      const change = metrics.price_change_7d;
      if (change > 20) {
        insights.push(`Strong upward momentum (+${change.toFixed(1)}% weekly)`);
      } else if (change < -20) {
        insights.push(`Significant decline (${change.toFixed(1)}% weekly)`);
      }
    }

    if (metrics.developer_score && metrics.developer_score > 7) {
      insights.push('High developer activity and code quality');
    }

    if (metrics.community_score && metrics.community_score > 7) {
      insights.push('Strong community engagement and support');
    }

    return insights.length > 0 
      ? insights.join('. ') + '.'
      : 'Standard market performance and community metrics.';
  }
}

export const cryptoStatsService = new CryptoStatsService();