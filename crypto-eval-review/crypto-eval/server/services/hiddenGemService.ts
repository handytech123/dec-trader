/**
 * Hidden Gem Discovery Service
 * Automatically scans thousands of cryptocurrencies to identify potential hidden gems
 * Based on multi-factor analysis including market metrics, development activity, and growth potential
 */

import { CoinMarketCapService, type CoinMarketCapCrypto } from './coinMarketCapService';
import { coinPaprikaService } from './coinPaprikaService';
import { dexScreenerService } from './dexScreenerService';
import { RealWorldUseCaseService } from './realWorldUseCaseService.js';

export interface HiddenGemCriteria {
  maxMarketCap?: number;        // Filter by market cap ceiling
  minVolume24h?: number;        // Minimum daily trading volume
  maxRank?: number;             // Maximum CMC rank
  minRank?: number;             // Minimum CMC rank (avoid micro caps)
  minAge?: number;              // Minimum project age in days
  maxAge?: number;              // Maximum project age in days
  minGrowth7d?: number;         // Minimum 7-day price growth %
  maxGrowth7d?: number;         // Maximum 7-day price growth % (avoid pumps)
  categories?: string[];        // Specific categories to focus on
  minLiquidityScore?: number;   // Minimum liquidity score (1-10)
  minDevelopmentActivity?: number; // Minimum development activity score
}

export interface HiddenGemResult {
  crypto: CoinMarketCapCrypto;
  score: number;
  reasons: string[];
  risks: string[];
  category: 'high-potential' | 'growth-momentum' | 'undervalued' | 'early-stage';
  marketMetrics: {
    volumeToMcapRatio: number;
    liquidityScore: number;
    volatility: number;
    marketCapCategory: string;
  };
  developmentMetrics?: {
    githubActivity: number;
    communitySize: number;
    roadmapProgress: number;
  };
  realWorldUseCase?: {
    totalScore: number;
    useCaseLevel: string;
    adoptionTrend: string;
    primaryStrengths: string[];
  };
}

export interface ScanProgress {
  total: number;
  processed: number;
  found: number;
  status: 'scanning' | 'completed' | 'error';
  currentBatch: number;
}

export class HiddenGemService {
  private static readonly DEFAULT_CRITERIA: HiddenGemCriteria = {
    maxMarketCap: 5000000000,    // $5B max market cap (allow larger caps)
    minVolume24h: 50000,         // $50k min daily volume (lower threshold)
    maxRank: 3000,               // Top 3000 by rank
    minRank: 50,                 // Avoid top 50 (allow more mid-caps)
    minAge: 14,                  // At least 14 days old (shorter)
    maxAge: 1460,                // Max 4 years old (longer)
    minGrowth7d: -75,            // Allow deeper corrections
    maxGrowth7d: 300,            // Allow bigger pumps
    minLiquidityScore: 3,        // Lower liquidity requirement
  };

  /**
   * Scan for hidden gems using comprehensive criteria
   */
  static async scanForHiddenGems(
    criteria: Partial<HiddenGemCriteria> = {},
    limit: number = 50
  ): Promise<HiddenGemResult[]> {
    const finalCriteria = { ...this.DEFAULT_CRITERIA, ...criteria };
    const hiddenGems: HiddenGemResult[] = [];

    try {
      // Get top cryptocurrencies in batches
      const batchSize = 100;
      const maxBatches = Math.ceil((finalCriteria.maxRank || 5000) / batchSize);
      
      for (let batch = 0; batch < maxBatches && hiddenGems.length < limit; batch++) {
        const start = batch * batchSize + 1;
        const cryptos = await this.getCryptoBatch(start, batchSize);
        
        for (const crypto of cryptos) {
          if (hiddenGems.length >= limit) break;
          
          const analysis = await this.analyzeCryptoForGemPotential(crypto, finalCriteria);
          if (analysis) {
            hiddenGems.push(analysis);
          }
        }
        
        // Add delay to respect API rate limits
        await this.delay(200);
      }

      // Sort by score descending
      return hiddenGems.sort((a, b) => b.score - a.score);
    } catch (error) {
      console.error('Hidden gem scan error:', error);
      throw error;
    }
  }

  /**
   * Get a batch of cryptocurrencies from CoinMarketCap
   */
  private static async getCryptoBatch(start: number, limit: number): Promise<CoinMarketCapCrypto[]> {
    try {
      // This would need to be implemented with proper CMC listings endpoint
      // For now, we'll simulate with a search approach
      const response = await fetch(
        `https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest?start=${start}&limit=${limit}`,
        {
          headers: {
            'Accepts': 'application/json',
            'X-CMC_PRO_API_KEY': process.env.COINMARKETCAP_API_KEY!,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`CoinMarketCap API error: ${response.status}`);
      }

      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Crypto batch fetch error:', error);
      return [];
    }
  }

  /**
   * Analyze a cryptocurrency for hidden gem potential
   */
  private static async analyzeCryptoForGemPotential(
    crypto: CoinMarketCapCrypto,
    criteria: HiddenGemCriteria
  ): Promise<HiddenGemResult | null> {
    const usd = crypto.quote.USD;
    
    // Apply filters
    if (!this.passesFilters(crypto, criteria)) {
      return null;
    }

    const score = this.calculateGemScore(crypto);
    const reasons = this.generateReasons(crypto);
    const risks = this.generateRisks(crypto);
    const category = this.categorizeGem(crypto);

    // Apply risk flag filtering - exclude high-risk combinations
    const riskFlags = this.hasRiskFlags(crypto);
    
    // Exclude if multiple critical risk flags
    if (riskFlags.length >= 3) return null;
    
    // Exclude specific high-risk combinations
    if (riskFlags.includes('microcap') && riskFlags.includes('poor-liquidity')) return null;
    if (riskFlags.includes('low-ranking') && riskFlags.includes('limited-exchanges')) return null;
    
    // Only return if score is above threshold
    if (score < 50) return null; // Lowered threshold due to stricter scoring

    // Add real-world use case analysis
    let realWorldUseCase;
    try {
      const realWorldAnalysis = await RealWorldUseCaseService.analyzeRealWorldUseCases(
        crypto.name,
        crypto.symbol,
        usd.market_cap
      );
      realWorldUseCase = {
        totalScore: realWorldAnalysis.totalScore,
        useCaseLevel: realWorldAnalysis.useCaseLevel,
        adoptionTrend: realWorldAnalysis.adoptionTrend,
        primaryStrengths: realWorldAnalysis.strengths.slice(0, 2) // Top 2 strengths
      };
    } catch (error) {
      console.log(`Real-world analysis failed for ${crypto.name}: ${error}`);
    }

    return {
      crypto,
      score,
      reasons,
      risks,
      category,
      marketMetrics: {
        volumeToMcapRatio: usd.volume_24h / usd.market_cap,
        liquidityScore: Math.min(10, Math.ceil((usd.volume_24h / usd.market_cap) * 20 + (crypto.num_market_pairs / 10))),
        volatility: Math.abs(usd.percent_change_7d || 0),
        marketCapCategory: this.getMarketCapCategory(usd.market_cap),
      },
      realWorldUseCase,
    };
  }

  /**
   * Check if crypto passes all filters
   */
  private static passesFilters(crypto: CoinMarketCapCrypto, criteria: HiddenGemCriteria): boolean {
    const usd = crypto.quote.USD;
    
    // Market cap filter
    if (criteria.maxMarketCap && usd.market_cap > criteria.maxMarketCap) return false;
    
    // Volume filter
    if (criteria.minVolume24h && usd.volume_24h < criteria.minVolume24h) return false;
    
    // Rank filters
    if (criteria.maxRank && crypto.cmc_rank > criteria.maxRank) return false;
    if (criteria.minRank && crypto.cmc_rank < criteria.minRank) return false;
    
    // Age filters
    const ageInDays = (Date.now() - new Date(crypto.date_added).getTime()) / (1000 * 60 * 60 * 24);
    if (criteria.minAge && ageInDays < criteria.minAge) return false;
    if (criteria.maxAge && ageInDays > criteria.maxAge) return false;
    
    // Growth filters
    const growth7d = usd.percent_change_7d || 0;
    if (criteria.minGrowth7d && growth7d < criteria.minGrowth7d) return false;
    if (criteria.maxGrowth7d && growth7d > criteria.maxGrowth7d) return false;
    
    // Liquidity filter - simplified inline check
    if (criteria.minLiquidityScore) {
      const volumeRatio = usd.volume_24h / usd.market_cap;
      const simpleLiquidityScore = Math.min(10, Math.ceil(volumeRatio * 20 + (crypto.num_market_pairs / 10)));
      if (simpleLiquidityScore < criteria.minLiquidityScore) return false;
    }
    
    // Category filter - basic keyword matching on name/symbol
    if (criteria.categories && criteria.categories.length > 0) {
      const cryptoName = crypto.name.toLowerCase();
      const cryptoSymbol = crypto.symbol.toLowerCase();
      
      // Check if crypto matches any of the specified categories
      const matchesCategory = criteria.categories.some(category => {
        const categoryLower = category.toLowerCase();
        
        // Define category keywords for matching
        const categoryKeywords: Record<string, string[]> = {
          'defi': ['defi', 'swap', 'dex', 'yield', 'lending', 'borrow', 'liquidity', 'farm', 'uni', 'sushi', 'curve', 'aave', 'compound'],
          'ai': ['ai', 'artificial', 'intelligence', 'machine', 'learning', 'neural', 'gpt', 'chatgpt', 'openai', 'agent'],
          'rwa': ['rwa', 'real', 'world', 'asset', 'tokenization', 'real-estate', 'commodity', 'gold', 'silver'],
          'gamefi': ['game', 'gaming', 'play', 'earn', 'nft', 'metaverse', 'virtual', 'sandbox', 'axie', 'gala'],
          'layer2': ['layer', 'scaling', 'rollup', 'polygon', 'arbitrum', 'optimism', 'matic', 'zk'],
          'metaverse': ['metaverse', 'virtual', 'reality', 'vr', 'ar', 'world', 'land', 'avatar'],
          'depin': ['depin', 'infrastructure', 'physical', 'iot', 'storage', 'compute', 'helium', 'filecoin'],
          'memecoins': ['meme', 'doge', 'shib', 'pepe', 'floki', 'inu', 'cat', 'frog'],
          'privacy': ['privacy', 'private', 'anonymous', 'monero', 'zcash', 'dash', 'secret'],
          'oracles': ['oracle', 'chainlink', 'band', 'api3', 'data', 'feed'],
          'stablecoins': ['stable', 'usdt', 'usdc', 'dai', 'busd', 'tusd', 'pax'],
          'exchange-tokens': ['exchange', 'bnb', 'okb', 'kcs', 'huobi', 'ftx'],
          'nft': ['nft', 'collectible', 'art', 'opensea', 'rare', 'token'],
          'storage': ['storage', 'file', 'ipfs', 'arweave', 'sia'],
          'social': ['social', 'network', 'chat', 'message', 'friend']
        };
        
        const keywords = categoryKeywords[categoryLower] || [categoryLower];
        return keywords.some(keyword => 
          cryptoName.includes(keyword) || cryptoSymbol.includes(keyword)
        );
      });
      
      if (!matchesCategory) return false;
    }

    return true;
  }

  /**
   * Calculate overall gem score (0-100) - Streamlined V1 methodology
   */
  private static calculateGemScore(crypto: CoinMarketCapCrypto): number {
    const usd = crypto.quote.USD;
    let score = 0;

    // 1. Liquidity & Activity (40 points) - Merged volume/mcap and exchange depth
    const volumeRatio = usd.volume_24h / usd.market_cap;
    // Volume/Market-Cap ratio (30 points)
    if (volumeRatio > 0.5) score += 30;
    else if (volumeRatio > 0.2) score += 25;
    else if (volumeRatio > 0.1) score += 20;
    else if (volumeRatio > 0.05) score += 15;
    else if (volumeRatio > 0.01) score += 10;
    else if (volumeRatio > 0.005) score += 5;

    // Exchange depth (10 points) - Top venues only
    if (crypto.num_market_pairs >= 50) score += 10;
    else if (crypto.num_market_pairs >= 20) score += 8;
    else if (crypto.num_market_pairs >= 10) score += 6;
    else if (crypto.num_market_pairs >= 5) score += 4;
    else if (crypto.num_market_pairs >= 2) score += 2;

    // 2. Momentum (30 points) - Risk-adjusted returns
    const growth7d = usd.percent_change_7d || 0;
    const growth30d = usd.percent_change_30d || 0;
    
    // 7-day risk-adjusted return (15 points)
    if (growth7d > 10 && growth7d < 100) score += 15; // Strong positive, not blow-off
    else if (growth7d > 0 && growth7d <= 10) score += 12; // Steady positive
    else if (growth7d > -15) score += 8; // Mild correction
    else if (growth7d > -30) score += 4; // Deeper correction

    // 30-day trend without blow-off top (15 points)
    if (growth30d > 20 && growth30d < 200) score += 15; // Strong uptrend
    else if (growth30d > 0 && growth30d <= 20) score += 12; // Positive trend
    else if (growth30d > -20) score += 8; // Consolidation
    else if (growth30d > -40) score += 4; // Correction

    // 3. Market Position (20 points) - Sweet spot ranks 100-800
    if (crypto.cmc_rank >= 100 && crypto.cmc_rank <= 800) score += 20; // Sweet spot
    else if (crypto.cmc_rank >= 50 && crypto.cmc_rank < 100) score += 15; // Penalty above 50
    else if (crypto.cmc_rank > 800 && crypto.cmc_rank <= 1500) score += 12; // Moderate penalty
    else if (crypto.cmc_rank > 1500 && crypto.cmc_rank <= 2500) score += 6; // Higher penalty
    // Rank > 2500 gets 0 points (significant penalty)

    // 4. Quality/Viability (10 points) - Simple pass/fail converted to points
    const ageInDays = (Date.now() - new Date(crypto.date_added).getTime()) / (1000 * 60 * 60 * 24);
    let qualityScore = 0;
    
    // Age requirement (≥14 days)
    if (ageInDays >= 14) qualityScore += 5;
    
    // Basic viability checks
    if (usd.market_cap >= 1000000) qualityScore += 2; // At least $1M market cap
    if (usd.volume_24h >= 10000) qualityScore += 2; // At least $10K daily volume
    if (crypto.num_market_pairs >= 1) qualityScore += 1; // At least one exchange
    
    score += qualityScore;

    return Math.min(100, Math.round(score));
  }

  /**
   * Check if crypto has risk flags (used for filtering, not scoring)
   */
  private static hasRiskFlags(crypto: CoinMarketCapCrypto): string[] {
    const usd = crypto.quote.USD;
    const flags: string[] = [];

    // Microcap risk (<$10M)
    if (usd.market_cap < 10000000) flags.push('microcap');
    
    // High volatility (weekly move >±50%)
    if (Math.abs(usd.percent_change_7d || 0) > 50) flags.push('high-volatility');
    
    // Very low ranking (>2000)
    if (crypto.cmc_rank > 2000) flags.push('low-ranking');
    
    // Poor liquidity (volume <1% of market cap)
    if ((usd.volume_24h / usd.market_cap) < 0.01) flags.push('poor-liquidity');
    
    // Single exchange dependence (<2 market pairs)
    if (crypto.num_market_pairs < 2) flags.push('limited-exchanges');

    return flags;
  }

  /**
   * Generate reasons why this could be a hidden gem
   */
  private static generateReasons(crypto: CoinMarketCapCrypto): string[] {
    const reasons: string[] = [];
    const usd = crypto.quote.USD;
    const volumeRatio = usd.volume_24h / usd.market_cap;

    if (volumeRatio > 0.2) reasons.push("High trading volume relative to market cap");
    if (crypto.cmc_rank >= 300 && crypto.cmc_rank <= 1000) reasons.push("Optimal ranking range for discovery");
    if (usd.percent_change_7d > 0 && usd.percent_change_30d > 0) reasons.push("Positive price momentum");
    if (crypto.num_market_pairs >= 20) reasons.push("Good liquidity across multiple exchanges");
    if (usd.market_cap >= 10000000 && usd.market_cap <= 200000000) reasons.push("Mid-cap with growth potential");

    const ageInMonths = (Date.now() - new Date(crypto.date_added).getTime()) / (1000 * 60 * 60 * 24 * 30);
    if (ageInMonths >= 6 && ageInMonths <= 24) reasons.push("Established but still early-stage");

    return reasons;
  }

  /**
   * Generate potential risks based on risk flags
   */
  private static generateRisks(crypto: CoinMarketCapCrypto): string[] {
    const risks: string[] = [];
    const flags = this.hasRiskFlags(crypto);

    if (flags.includes('microcap')) risks.push("Very low market cap - high volatility risk");
    if (flags.includes('limited-exchanges')) risks.push("Limited exchange listings - exit difficulty");
    if (flags.includes('high-volatility')) risks.push("High recent volatility - unstable price action");
    if (flags.includes('low-ranking')) risks.push("Very low ranking - limited adoption and recognition");
    if (flags.includes('poor-liquidity')) risks.push("Low trading volume - liquidity concerns for large trades");

    return risks;
  }

  /**
   * Categorize the type of hidden gem
   */
  private static categorizeGem(crypto: CoinMarketCapCrypto): HiddenGemResult['category'] {
    const usd = crypto.quote.USD;
    const growth7d = usd.percent_change_7d || 0;
    const growth30d = usd.percent_change_30d || 0;
    const volumeRatio = usd.volume_24h / usd.market_cap;

    if (growth7d > 10 && growth30d > 20) return 'growth-momentum';
    if (usd.market_cap < 50000000 && volumeRatio > 0.1) return 'early-stage';
    if (crypto.cmc_rank >= 500 && volumeRatio > 0.05) return 'undervalued';
    return 'high-potential';
  }

  /**
   * Get market cap category
   */
  private static getMarketCapCategory(marketCap: number): string {
    if (marketCap >= 10000000000) return 'Large Cap';
    if (marketCap >= 1000000000) return 'Mid Cap';
    if (marketCap >= 100000000) return 'Small Cap';
    if (marketCap >= 10000000) return 'Micro Cap';
    return 'Nano Cap';
  }

  /**
   * Quick scan with predefined strategies
   */
  static async quickScan(strategy: 'defi' | 'ai' | 'rwa' | 'gamefi' | 'layer2' | 'metaverse' | 'depin' | 'memecoins' | 'privacy' | 'oracles'): Promise<HiddenGemResult[]> {
    const strategies = {
      'defi': {
        maxMarketCap: 500000000,
        minVolume24h: 500000,
        maxRank: 3000,
        minRank: 200,
        categories: ['defi', 'decentralized-finance', 'yield-farming', 'lending', 'dex']
      },
      'ai': {
        maxMarketCap: 1000000000,
        minVolume24h: 200000,
        maxRank: 2000,
        minRank: 150,
        categories: ['artificial-intelligence', 'ai', 'machine-learning', 'ai-agents']
      },
      'rwa': {
        maxMarketCap: 800000000,
        minVolume24h: 150000,
        maxRank: 1500,
        minRank: 100,
        categories: ['real-world-assets', 'rwa', 'tokenization', 'commodities', 'real-estate']
      },
      'gamefi': {
        maxMarketCap: 800000000,
        minVolume24h: 300000,
        maxRank: 2500,
        minRank: 100,
        categories: ['gamefi', 'gaming', 'play-to-earn', 'p2e', 'blockchain-gaming']
      },
      'layer2': {
        maxMarketCap: 2000000000,
        minVolume24h: 1000000,
        maxRank: 500,
        minRank: 30,
        categories: ['layer-2', 'scaling', 'rollups', 'ethereum-layer-2']
      },
      'metaverse': {
        maxMarketCap: 600000000,
        minVolume24h: 250000,
        maxRank: 2000,
        minRank: 150,
        categories: ['metaverse', 'virtual-reality', 'vr', 'virtual-worlds', 'nft']
      },
      'depin': {
        maxMarketCap: 1200000000,
        minVolume24h: 400000,
        maxRank: 1000,
        minRank: 80,
        categories: ['depin', 'infrastructure', 'physical-infrastructure', 'iot', 'storage']
      },
      'memecoins': {
        maxMarketCap: 100000000,
        minVolume24h: 1000000,
        maxRank: 5000,
        minRank: 500,
        categories: ['memecoins', 'memes', 'community']
      },
      'privacy': {
        maxMarketCap: 400000000,
        minVolume24h: 100000,
        maxRank: 1500,
        minRank: 200,
        categories: ['privacy', 'privacy-coins', 'anonymity', 'zero-knowledge']
      },
      'oracles': {
        maxMarketCap: 800000000,
        minVolume24h: 200000,
        maxRank: 1000,
        minRank: 100,
        categories: ['oracles', 'data-feeds', 'oracle-networks']
      }
    };

    return this.scanForHiddenGems(strategies[strategy], 20);
  }

  /**
   * Utility delay function
   */
  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const hiddenGemService = new HiddenGemService();