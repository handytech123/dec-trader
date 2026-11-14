/**
 * Clean Hidden Gem Service - Consolidated and Streamlined
 * Integrates with the rebalanced 100-point framework
 */

interface CleanGemCriteria {
  maxMarketCap?: number;
  minVolume24h?: number;
  maxRank?: number;
  minRank?: number;
  category?: string;
  limit?: number;
}

interface CleanGemResult {
  id: string;
  name: string;
  symbol: string;
  rank: number;
  price: number;
  marketCap: number;
  volume24h: number;
  gemScore: number;
  category: 'high-potential' | 'growth-momentum' | 'undervalued' | 'early-stage';
  strengths: string[];
  risks: string[];
  liquidityScore: number;
  momentumScore: number;
  marketPositionScore: number;
  qualityScore: number;
}

export class CleanHiddenGemService {
  
  // Streamlined strategy definitions
  private static readonly STRATEGIES = {
    defi: { maxMarketCap: 500000000, minVolume24h: 500000, maxRank: 3000, minRank: 200 },
    ai: { maxMarketCap: 1000000000, minVolume24h: 300000, maxRank: 3000, minRank: 150 },
    rwa: { maxMarketCap: 800000000, minVolume24h: 200000, maxRank: 3000, minRank: 100 },
    gamefi: { maxMarketCap: 600000000, minVolume24h: 400000, maxRank: 3000, minRank: 200 },
    layer2: { maxMarketCap: 2000000000, minVolume24h: 1000000, maxRank: 3000, minRank: 50 },
    metaverse: { maxMarketCap: 500000000, minVolume24h: 300000, maxRank: 3000, minRank: 200 },
    depin: { maxMarketCap: 1000000000, minVolume24h: 500000, maxRank: 3000, minRank: 100 },
    memecoins: { maxMarketCap: 100000000, minVolume24h: 2000000, maxRank: 3000, minRank: 500 },
    privacy: { maxMarketCap: 400000000, minVolume24h: 150000, maxRank: 3000, minRank: 200 },
    oracles: { maxMarketCap: 600000000, minVolume24h: 300000, maxRank: 3000, minRank: 150 }
  };

  /**
   * Quick strategy-based gem discovery
   */
  static async quickScan(strategy: keyof typeof this.STRATEGIES): Promise<CleanGemResult[]> {
    const criteria = this.STRATEGIES[strategy];
    return this.scanForGems(criteria, 20);
  }

  /**
   * Custom criteria gem scanning
   */
  static async customScan(criteria: CleanGemCriteria): Promise<CleanGemResult[]> {
    return this.scanForGems(criteria, criteria.limit || 50);
  }

  /**
   * Core gem scanning logic
   */
  private static async scanForGems(criteria: CleanGemCriteria, limit: number): Promise<CleanGemResult[]> {
    const gems: CleanGemResult[] = [];
    
    try {
      // Get cryptocurrency data from database or API
      const cryptos = await this.getCryptoData(criteria);
      
      for (const crypto of cryptos) {
        if (gems.length >= limit) break;
        
        const gemAnalysis = this.analyzeGemPotential(crypto);
        if (gemAnalysis && gemAnalysis.gemScore >= 60) { // Minimum gem score threshold
          gems.push(gemAnalysis);
        }
      }
      
      // Sort by gem score descending
      return gems.sort((a, b) => b.gemScore - a.gemScore);
    } catch (error) {
      console.error('Gem scanning error:', error);
      throw error;
    }
  }

  /**
   * Analyze individual cryptocurrency for gem potential
   * Uses simplified 4-component scoring aligned with rebalanced framework
   */
  private static analyzeGemPotential(crypto: any): CleanGemResult | null {
    try {
      // Extract basic data
      const marketCap = crypto.marketCap || crypto.quote?.USD?.market_cap || 0;
      const volume24h = crypto.volume24h || crypto.quote?.USD?.volume_24h || 0;
      const price = crypto.price || crypto.quote?.USD?.price || 0;
      const rank = crypto.rank || crypto.cmc_rank || 999999;

      // Skip if missing essential data
      if (!marketCap || !volume24h || !price) return null;

      // Calculate 4-component gem score (aligned with hidden gems methodology)
      const liquidityScore = this.calculateLiquidityScore(marketCap, volume24h);
      const momentumScore = this.calculateMomentumScore(crypto);
      const marketPositionScore = this.calculateMarketPositionScore(marketCap, rank);
      const qualityScore = this.calculateQualityScore(crypto);

      // Weighted gem score (40-30-20-10 distribution)
      const gemScore = (
        liquidityScore * 0.40 +
        momentumScore * 0.30 +
        marketPositionScore * 0.20 +
        qualityScore * 0.10
      );

      // Determine category based on characteristics
      const category = this.determineGemCategory(liquidityScore, momentumScore, marketPositionScore, qualityScore);
      
      // Identify strengths and risks
      const { strengths, risks } = this.assessGemProfile(crypto, liquidityScore, momentumScore, marketPositionScore, qualityScore);

      return {
        id: crypto.id || crypto.symbol?.toLowerCase(),
        name: crypto.name,
        symbol: crypto.symbol,
        rank,
        price,
        marketCap,
        volume24h,
        gemScore: Math.round(gemScore),
        category,
        strengths,
        risks,
        liquidityScore: Math.round(liquidityScore),
        momentumScore: Math.round(momentumScore),
        marketPositionScore: Math.round(marketPositionScore),
        qualityScore: Math.round(qualityScore)
      };
    } catch (error) {
      console.error('Gem analysis error for', crypto.name, error);
      return null;
    }
  }

  // Scoring component calculations
  private static calculateLiquidityScore(marketCap: number, volume24h: number): number {
    const velocityRatio = volume24h / marketCap;
    const dailyVolumeScore = Math.min(100, (volume24h / 1000000) * 20); // $1M = 20pts
    const velocityScore = Math.min(100, velocityRatio * 1000); // 0.1 ratio = 100pts
    
    return Math.min(100, (dailyVolumeScore + velocityScore) / 2);
  }

  private static calculateMomentumScore(crypto: any): number {
    const change7d = crypto.quote?.USD?.percent_change_7d || 0;
    const change30d = crypto.quote?.USD?.percent_change_30d || 0;
    
    // Positive momentum gets higher scores, but not too extreme
    const momentum7d = Math.max(0, Math.min(100, (change7d + 50) * 2)); // -50% to +50% -> 0-200
    const momentum30d = Math.max(0, Math.min(100, (change30d + 100) * 1)); // -100% to 0% -> 0-100
    
    return Math.min(100, (momentum7d + momentum30d) / 2);
  }

  private static calculateMarketPositionScore(marketCap: number, rank: number): number {
    // Sweet spot for hidden gems: $10M - $1B market cap, rank 100-2000
    let capScore = 0;
    if (marketCap >= 10000000 && marketCap <= 1000000000) {
      capScore = 100 - Math.abs(Math.log10(marketCap) - 8) * 25; // Peak at ~$100M
    }
    
    let rankScore = 0;
    if (rank >= 100 && rank <= 2000) {
      rankScore = 100 - ((rank - 100) / 1900) * 100; // Linear decrease from rank 100
    }
    
    return Math.max(0, (capScore + rankScore) / 2);
  }

  private static calculateQualityScore(crypto: any): number {
    let qualityScore = 50; // Base score
    
    // Age factor - projects 6 months to 3 years old get bonus
    const dateAdded = new Date(crypto.date_added || '2020-01-01');
    const ageMonths = (Date.now() - dateAdded.getTime()) / (1000 * 60 * 60 * 24 * 30);
    if (ageMonths >= 6 && ageMonths <= 36) {
      qualityScore += 30;
    }
    
    // Market pairs - more pairs indicate better liquidity
    const pairs = crypto.num_market_pairs || 0;
    if (pairs >= 10) qualityScore += 20;
    else if (pairs >= 5) qualityScore += 10;
    
    return Math.min(100, qualityScore);
  }

  // Category determination
  private static determineGemCategory(liquid: number, momentum: number, position: number, quality: number): CleanGemResult['category'] {
    if (momentum > 70 && liquid > 60) return 'growth-momentum';
    if (position > 80 && quality > 70) return 'high-potential';
    if (liquid > 80 && position < 50) return 'undervalued';
    return 'early-stage';
  }

  // Strengths and risks assessment
  private static assessGemProfile(crypto: any, liquid: number, momentum: number, position: number, quality: number) {
    const strengths: string[] = [];
    const risks: string[] = [];

    // Strengths
    if (liquid > 70) strengths.push('Strong liquidity and trading activity');
    if (momentum > 70) strengths.push('Positive price momentum');
    if (position > 70) strengths.push('Optimal market cap positioning');
    if (quality > 70) strengths.push('Good project fundamentals');
    
    // Risks
    if (liquid < 40) risks.push('Low liquidity risk');
    if (crypto.quote?.USD?.percent_change_7d < -20) risks.push('Recent price volatility');
    if (crypto.cmc_rank > 2000) risks.push('Low market ranking');
    if (!crypto.num_market_pairs || crypto.num_market_pairs < 5) risks.push('Limited exchange availability');

    return { strengths, risks };
  }

  /**
   * Get cryptocurrency data (simplified for demo)
   */
  private static async getCryptoData(criteria: CleanGemCriteria): Promise<any[]> {
    // This would integrate with actual API or database
    // For now, return sample data structure
    return [];
  }

  /**
   * Export gems to CSV format
   */
  static exportToCSV(gems: CleanGemResult[]): string {
    const headers = ['Name', 'Symbol', 'Rank', 'Price', 'Market Cap', 'Volume 24h', 'Gem Score', 'Category', 'Liquidity Score', 'Momentum Score', 'Market Position', 'Quality Score'];
    
    const rows = gems.map(gem => [
      gem.name,
      gem.symbol,
      gem.rank,
      gem.price.toFixed(6),
      gem.marketCap.toLocaleString(),
      gem.volume24h.toLocaleString(),
      gem.gemScore,
      gem.category,
      gem.liquidityScore,
      gem.momentumScore,
      gem.marketPositionScore,
      gem.qualityScore
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }
}