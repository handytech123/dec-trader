export interface DexScreenerPair {
  chainId: string;
  dexId: string;
  url: string;
  pairAddress: string;
  baseToken: {
    address: string;
    name: string;
    symbol: string;
  };
  quoteToken: {
    address: string;
    name: string;
    symbol: string;
  };
  priceNative: string;
  priceUsd: string;
  txns: {
    m5: { buys: number; sells: number };
    h1: { buys: number; sells: number };
    h6: { buys: number; sells: number };
    h24: { buys: number; sells: number };
  };
  volume: {
    h24: number;
    h6: number;
    h1: number;
    m5: number;
  };
  priceChange: {
    m5: number;
    h1: number;
    h6: number;
    h24: number;
  };
  liquidity: {
    usd: number;
    base: number;
    quote: number;
  };
  fdv?: number;
  marketCap?: number;
  pairCreatedAt?: number;
  info?: {
    imageUrl?: string;
    websites?: Array<{ url: string }>;
    socials?: Array<{ platform: string; handle: string }>;
  };
  boosts?: {
    active: number;
  };
}

export interface DexScreenerResponse {
  schemaVersion: string;
  pairs: DexScreenerPair[];
}

export interface TokenAnalytics {
  totalLiquidity: number;
  totalVolume24h: number;
  totalTxns24h: number;
  avgPriceChange24h: number;
  topPairs: DexScreenerPair[];
  riskScore: number;
  liquidityScore: number;
  volumeScore: number;
}

export class DexScreenerService {
  private baseUrl = 'https://api.dexscreener.com';

  async searchPairs(query: string): Promise<DexScreenerResponse> {
    try {
      const response = await fetch(
        `${this.baseUrl}/latest/dex/search/?q=${encodeURIComponent(query)}`,
        {
          headers: {
            'Accept': 'application/json',
          }
        }
      );
      
      if (!response.ok) {
        throw new Error(`DEXScreener API error: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error searching pairs:', error);
      throw error;
    }
  }

  async getTokenPairs(tokenAddresses: string[]): Promise<DexScreenerResponse> {
    try {
      const addresses = tokenAddresses.slice(0, 30).join(','); // Max 30 addresses
      const response = await fetch(`${this.baseUrl}/latest/dex/tokens/${addresses}`);
      
      if (!response.ok) {
        throw new Error(`DEXScreener API error: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error fetching token pairs:', error);
      throw error;
    }
  }

  async getPairByChain(chainId: string, pairAddress: string): Promise<DexScreenerResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/latest/dex/pairs/${chainId}/${pairAddress}`);
      
      if (!response.ok) {
        throw new Error(`DEXScreener API error: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error fetching pair data:', error);
      throw error;
    }
  }

  // Analyze token data to generate evaluation scores
  analyzeTokenForEvaluation(tokenData: DexScreenerResponse): Partial<Record<string, number>> {
    if (!tokenData.pairs || tokenData.pairs.length === 0) {
      return {};
    }

    const analytics = this.calculateTokenAnalytics(tokenData);
    const suggestions: Partial<Record<string, number>> = {};

    // Traction & Ecosystem analysis based on DEX data
    suggestions.activeUsers = this.calculateUserScore(analytics.totalTxns24h);
    suggestions.tvlVolume = this.calculateVolumeScore(analytics.totalVolume24h);
    suggestions.realWorldAdoption = this.calculateAdoptionScore(tokenData.pairs.length, analytics.totalLiquidity);

    // On-Chain Metrics analysis
    suggestions.transactionVolume = this.calculateVolumeScore(analytics.totalVolume24h);
    suggestions.whaleConcentration = this.calculateWhaleScore(analytics.riskScore);
    suggestions.exchangeFlows = this.calculateFlowScore(analytics.avgPriceChange24h);

    // Risk & Compliance analysis
    suggestions.securityHistory = this.calculateSecurityScore(analytics.riskScore);
    
    return suggestions;
  }

  private calculateTokenAnalytics(tokenData: DexScreenerResponse): TokenAnalytics {
    const pairs = tokenData.pairs;
    
    const totalLiquidity = pairs.reduce((sum, pair) => sum + (pair.liquidity?.usd || 0), 0);
    const totalVolume24h = pairs.reduce((sum, pair) => sum + (pair.volume?.h24 || 0), 0);
    const totalTxns24h = pairs.reduce((sum, pair) => 
      sum + (pair.txns?.h24?.buys || 0) + (pair.txns?.h24?.sells || 0), 0
    );
    
    const priceChanges = pairs
      .map(pair => pair.priceChange?.h24 || 0)
      .filter(change => !isNaN(change));
    const avgPriceChange24h = priceChanges.length > 0 
      ? priceChanges.reduce((sum, change) => sum + change, 0) / priceChanges.length 
      : 0;

    // Sort pairs by liquidity and volume for top pairs
    const topPairs = pairs
      .sort((a, b) => (b.liquidity?.usd || 0) - (a.liquidity?.usd || 0))
      .slice(0, 5);

    // Calculate risk score based on various factors
    const riskScore = this.calculateRiskScore(pairs, totalLiquidity, totalVolume24h);
    const liquidityScore = this.calculateLiquidityScore(totalLiquidity);
    const volumeScore = this.calculateVolumeScore(totalVolume24h);

    return {
      totalLiquidity,
      totalVolume24h,
      totalTxns24h,
      avgPriceChange24h,
      topPairs,
      riskScore,
      liquidityScore,
      volumeScore
    };
  }

  private calculateUserScore(totalTxns: number): number {
    if (totalTxns >= 10000) return 3.8; // Reduced from 9
    if (totalTxns >= 5000) return 3.2; // Reduced from 8
    if (totalTxns >= 1000) return 2.8; // Reduced from 7
    if (totalTxns >= 500) return 2.5; // Reduced from 6
    if (totalTxns >= 100) return 2.2; // Reduced from 5
    return Math.max(1.8, Math.min(3.8, 1.8 + (totalTxns / 100) * 0.4)); // Much more conservative
  }

  private calculateVolumeScore(volume24h: number): number {
    if (volume24h >= 10000000) return 3.5; // Reduced from 9
    if (volume24h >= 1000000) return 3.0; // Reduced from 8
    if (volume24h >= 100000) return 2.8; // Reduced from 7
    if (volume24h >= 50000) return 2.5; // Reduced from 6
    if (volume24h >= 10000) return 2.2; // Reduced from 5
    return Math.max(1.5, Math.min(3.5, 1.5 + Math.log10(volume24h + 1) * 0.3)); // Much more conservative
  }

  private calculateAdoptionScore(pairCount: number, totalLiquidity: number): number {
    const pairScore = Math.min(2.0, pairCount * 0.2); // Much more conservative
    const liquidityScore = totalLiquidity > 1000000 ? 2.0 : (totalLiquidity / 1000000) * 2.0; // Reduced
    return Math.min(3.5, pairScore + liquidityScore); // Max reduced from 9 to 3.5
  }

  private calculateWhaleScore(riskScore: number): number {
    // Lower risk score means better whale distribution (inverted)
    return Math.max(3, 10 - riskScore);
  }

  private calculateFlowScore(avgPriceChange: number): number {
    const stability = Math.abs(avgPriceChange);
    if (stability <= 5) return 3.2; // Reduced from 8
    if (stability <= 10) return 2.8; // Reduced from 7
    if (stability <= 20) return 2.5; // Reduced from 6
    if (stability <= 50) return 2.2; // Reduced from 5
    return 2.0; // Reduced from 4
  }

  private calculateSecurityScore(riskScore: number): number {
    if (riskScore <= 2) return 3.5; // Reduced from 9
    if (riskScore <= 4) return 3.0; // Reduced from 8
    if (riskScore <= 6) return 2.8; // Reduced from 7
    if (riskScore <= 8) return 2.5; // Reduced from 6
    return 2.2; // Reduced from 5
  }

  private calculateRiskScore(pairs: DexScreenerPair[], totalLiquidity: number, totalVolume24h: number): number {
    let riskScore = 0;

    // Low liquidity risk
    if (totalLiquidity < 50000) riskScore += 3;
    else if (totalLiquidity < 500000) riskScore += 2;
    else if (totalLiquidity < 1000000) riskScore += 1;

    // Low volume risk
    if (totalVolume24h < 10000) riskScore += 3;
    else if (totalVolume24h < 100000) riskScore += 2;
    else if (totalVolume24h < 500000) riskScore += 1;

    // Few pairs risk
    if (pairs.length < 2) riskScore += 2;
    else if (pairs.length < 5) riskScore += 1;

    return Math.min(10, riskScore);
  }

  private calculateLiquidityScore(liquidity: number): number {
    if (liquidity >= 10000000) return 4.0; // Reduced from 10
    if (liquidity >= 1000000) return 3.5; // Reduced from 9
    if (liquidity >= 500000) return 3.2; // Reduced from 8
    if (liquidity >= 100000) return 2.8; // Reduced from 7
    if (liquidity >= 50000) return 2.5; // Reduced from 6
    return Math.max(1.8, 1.8 + (liquidity / 50000) * 0.7); // Much more conservative
  }
}

export const dexScreenerService = new DexScreenerService();