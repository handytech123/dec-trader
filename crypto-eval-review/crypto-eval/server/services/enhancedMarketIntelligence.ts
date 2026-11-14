import type { InsertProjectEvaluation } from "@shared/schema";

/**
 * Enhanced Market Intelligence Service - Framework v4.0 Enhancement
 * 
 * Advanced market quality analysis beyond basic liquidity metrics:
 * - Order book depth modeling
 * - Institutional adoption tracking
 * - Market maker quality assessment
 * - Cross-exchange analysis
 */

export interface MarketIntelligenceMetrics {
  liquidityDepth: number;
  institutionalAdoption: number;
  marketMakerQuality: number;
  exchangeDistribution: number;
  tradingEfficiency: number;
  overallMarketQuality: number;
  marketTier: 'Tier 1' | 'Tier 2' | 'Tier 3' | 'Emerging';
  insights: string[];
  recommendations: string[];
}

export class EnhancedMarketIntelligence {

  /**
   * Comprehensive market quality assessment
   */
  analyzeMarketQuality(evaluation: InsertProjectEvaluation): MarketIntelligenceMetrics {
    
    const insights: string[] = [];
    const recommendations: string[] = [];
    
    // 1. Advanced Liquidity Depth Analysis
    const liquidityDepth = this.calculateLiquidityDepth(evaluation);
    if (liquidityDepth < 40) {
      insights.push("Limited liquidity depth may cause high slippage");
      recommendations.push("Monitor order book depth before large transactions");
    }
    
    // 2. Institutional Adoption Metrics
    const institutionalAdoption = this.calculateInstitutionalAdoption(evaluation);
    if (institutionalAdoption > 70) {
      insights.push("Strong institutional presence indicates market maturity");
    } else if (institutionalAdoption < 30) {
      insights.push("Limited institutional adoption may indicate higher volatility");
      recommendations.push("Consider retail-focused trading strategies");
    }
    
    // 3. Market Maker Quality Assessment
    const marketMakerQuality = this.assessMarketMakerQuality(evaluation);
    if (marketMakerQuality < 50) {
      insights.push("Poor market maker quality may result in wide spreads");
      recommendations.push("Use limit orders to avoid unfavorable pricing");
    }
    
    // 4. Exchange Distribution Analysis
    const exchangeDistribution = this.analyzeExchangeDistribution(evaluation);
    if (exchangeDistribution < 60) {
      insights.push("Limited exchange distribution increases counterparty risk");
      recommendations.push("Diversify across multiple exchanges");
    }
    
    // 5. Trading Efficiency Metrics
    const tradingEfficiency = this.calculateTradingEfficiency(evaluation);
    
    // Calculate composite market quality score
    const overallMarketQuality = Math.round(
      liquidityDepth * 0.30 +
      institutionalAdoption * 0.25 +
      marketMakerQuality * 0.20 +
      exchangeDistribution * 0.15 +
      tradingEfficiency * 0.10
    );
    
    // Determine market tier
    const marketTier = this.determineMarketTier(overallMarketQuality, evaluation);
    
    return {
      liquidityDepth,
      institutionalAdoption,
      marketMakerQuality,
      exchangeDistribution,
      tradingEfficiency,
      overallMarketQuality,
      marketTier,
      insights,
      recommendations
    };
  }

  /**
   * Advanced liquidity depth modeling
   */
  private calculateLiquidityDepth(evaluation: InsertProjectEvaluation): number {
    
    // Base liquidity from exchange flows
    const baseExchangeScore = (evaluation.exchangeFlows || 1) * 15;
    
    // Transaction volume quality (sustained vs sporadic)
    const volumeScore = (evaluation.transactionVolume || 1) * 20;
    
    // TVL as proxy for available liquidity
    const tvlLiquidity = (evaluation.tvlVolume || 1) * 15;
    
    // Staking participation effect (reduces circulating supply)
    const stakingImpact = evaluation.stakingParticipation || 1;
    const liquidityReduction = stakingImpact > 4 ? -10 : 0; // High staking reduces liquidity
    
    // Market cap tier adjustment
    const tvlTier = evaluation.tvlVolume || 1;
    const tierBonus = tvlTier >= 5 ? 10 : tvlTier >= 4 ? 5 : 0;
    
    const liquidityDepth = baseExchangeScore + volumeScore + tvlLiquidity + liquidityReduction + tierBonus;
    
    return Math.min(100, Math.max(0, liquidityDepth));
  }

  /**
   * Institutional adoption indicators
   */
  private calculateInstitutionalAdoption(evaluation: InsertProjectEvaluation): number {
    
    let institutionalScore = 0;
    
    // Partnership quality as institutional validation
    const partnershipScore = (evaluation.partnerships || 1) * 15;
    institutionalScore += partnershipScore;
    
    // Regulatory compliance attracts institutions
    const complianceScore = (evaluation.regulatoryCompliance || 1) * 12;
    institutionalScore += complianceScore;
    
    // AML/KYC implementation
    const amlScore = (evaluation.amlKyc || 1) * 10;
    institutionalScore += amlScore;
    
    // Security history importance for institutions
    const securityScore = (evaluation.securityHistory || 1) * 8;
    institutionalScore += securityScore;
    
    // Governance protection
    const governanceScore = (evaluation.governanceProtection || 1) * 8;
    institutionalScore += governanceScore;
    
    // Category-specific institutional appeal
    const categoryMultiplier: Record<string, number> = {
      'infrastructure': 1.3, // High institutional interest
      'oracles': 1.2,       // Infrastructure play
      'defi': 1.1,          // Growing institutional DeFi
      'layer2': 1.1,        // Scaling solutions
      'privacy': 0.7,       // Regulatory concerns
      'memecoins': 0.3      // Limited institutional appeal
    };
    
    const multiplier = categoryMultiplier[evaluation.category] || 1.0;
    institutionalScore *= multiplier;
    
    return Math.min(100, Math.round(institutionalScore));
  }

  /**
   * Market maker quality assessment
   */
  private assessMarketMakerQuality(evaluation: InsertProjectEvaluation): number {
    
    // Exchange flow quality indicates market maker presence
    const exchangeQuality = (evaluation.exchangeFlows || 1) * 20;
    
    // Transaction volume consistency
    const volumeConsistency = (evaluation.transactionVolume || 1) * 15;
    
    // TVL stability (higher TVL = better market making)
    const tvlStability = (evaluation.tvlVolume || 1) * 12;
    
    // Lower whale concentration = better market making environment
    const whaleConcentration = evaluation.whaleConcentration || 3;
    const concentrationPenalty = whaleConcentration > 3 ? (whaleConcentration - 3) * 8 : 0;
    
    // Distribution fairness helps market making
    const distributionBonus = (evaluation.distributionFairness || 1) * 8;
    
    const marketMakerScore = exchangeQuality + volumeConsistency + tvlStability + distributionBonus - concentrationPenalty;
    
    return Math.min(100, Math.max(0, marketMakerScore));
  }

  /**
   * Exchange distribution and counterparty risk
   */
  private analyzeExchangeDistribution(evaluation: InsertProjectEvaluation): number {
    
    // Base exchange coverage
    const exchangeCoverage = (evaluation.exchangeFlows || 1) * 20;
    
    // Transaction volume across exchanges
    const volumeDistribution = (evaluation.transactionVolume || 1) * 15;
    
    // Geographic distribution proxy (regulatory compliance)
    const geoDistribution = (evaluation.regulatoryCompliance || 1) * 10;
    
    // Project size affects exchange adoption
    const tvlScore = evaluation.tvlVolume || 1;
    const sizeBonus = tvlScore >= 4 ? 15 : tvlScore >= 3 ? 10 : 5;
    
    // Category affects exchange adoption speed
    const categoryBonus: Record<string, number> = {
      'infrastructure': 10, // Quick exchange adoption
      'defi': 8,           // Popular category
      'oracles': 6,        // Specialized but important
      'layer2': 7,         // Growing category
      'memecoins': 5,      // Variable adoption
      'privacy': 3         // Some exchanges hesitant
    };
    
    const bonus = categoryBonus[evaluation.category] || 5;
    
    const distributionScore = exchangeCoverage + volumeDistribution + geoDistribution + sizeBonus + bonus;
    
    return Math.min(100, Math.max(0, distributionScore));
  }

  /**
   * Trading efficiency and cost analysis
   */
  private calculateTradingEfficiency(evaluation: InsertProjectEvaluation): number {
    
    // Exchange flow efficiency
    const flowEfficiency = (evaluation.exchangeFlows || 1) * 25;
    
    // Volume to TVL ratio (efficiency indicator)
    const volumeScore = evaluation.transactionVolume || 1;
    const tvlScore = evaluation.tvlVolume || 1;
    const efficiencyRatio = volumeScore >= tvlScore ? 20 : (volumeScore / tvlScore) * 20;
    
    // Staking participation effect on efficiency
    const stakingScore = evaluation.stakingParticipation || 1;
    const stakingEfficiency = stakingScore > 4 ? 15 : stakingScore * 3; // Moderate staking is efficient
    
    // Distribution quality affects trading efficiency
    const distributionEfficiency = (evaluation.distributionFairness || 1) * 10;
    
    const totalEfficiency = flowEfficiency + efficiencyRatio + stakingEfficiency + distributionEfficiency;
    
    return Math.min(100, Math.round(totalEfficiency));
  }

  /**
   * Determine market tier classification
   */
  private determineMarketTier(
    overallMarketQuality: number, 
    evaluation: InsertProjectEvaluation
  ): 'Tier 1' | 'Tier 2' | 'Tier 3' | 'Emerging' {
    
    // Base tier from market quality score
    let tier: 'Tier 1' | 'Tier 2' | 'Tier 3' | 'Emerging';
    
    if (overallMarketQuality >= 85) {
      tier = 'Tier 1';
    } else if (overallMarketQuality >= 70) {
      tier = 'Tier 2';
    } else if (overallMarketQuality >= 50) {
      tier = 'Tier 3';
    } else {
      tier = 'Emerging';
    }
    
    // Adjust based on project fundamentals
    const tvlScore = evaluation.tvlVolume || 1;
    const securityScore = evaluation.securityHistory || 1;
    
    // Downgrade if poor fundamentals despite good market metrics
    if (tvlScore < 3 && tier === 'Tier 1') {
      tier = 'Tier 2';
    }
    if (securityScore < 3 && ['Tier 1', 'Tier 2'].includes(tier)) {
      tier = 'Tier 3';
    }
    
    // Upgrade exceptional cases
    if (overallMarketQuality >= 80 && tvlScore >= 5 && securityScore >= 4) {
      tier = 'Tier 1';
    }
    
    return tier;
  }

  /**
   * Market structure analysis for portfolio construction
   */
  analyzeMarketStructure(evaluations: InsertProjectEvaluation[]): {
    marketConcentration: number;
    liquidityDistribution: number;
    institutionalPenetration: number;
    averageMarketTier: number;
    structuralRisks: string[];
    recommendations: string[];
  } {
    
    if (evaluations.length === 0) {
      return {
        marketConcentration: 0,
        liquidityDistribution: 0,
        institutionalPenetration: 0,
        averageMarketTier: 0,
        structuralRisks: [],
        recommendations: []
      };
    }
    
    // Analyze each project
    const marketAnalyses = evaluations.map(evaluation => 
      this.analyzeMarketQuality(evaluation)
    );
    
    // Calculate portfolio-level metrics
    const avgLiquidity = marketAnalyses.reduce((sum, analysis) => 
      sum + analysis.liquidityDepth, 0) / marketAnalyses.length;
    
    const avgInstitutional = marketAnalyses.reduce((sum, analysis) => 
      sum + analysis.institutionalAdoption, 0) / marketAnalyses.length;
    
    const tierScores = marketAnalyses.map(analysis => {
      switch (analysis.marketTier) {
        case 'Tier 1': return 4;
        case 'Tier 2': return 3;
        case 'Tier 3': return 2;
        case 'Emerging': return 1;
        default: return 1;
      }
    });
    
    const avgTierScore = tierScores.reduce((sum, score) => sum + score, 0) / tierScores.length;
    
    // Structural risk analysis
    const structuralRisks = [];
    const recommendations = [];
    
    if (avgLiquidity < 50) {
      structuralRisks.push("Low portfolio liquidity may cause execution difficulties");
      recommendations.push("Increase allocation to higher liquidity assets");
    }
    
    if (avgInstitutional < 40) {
      structuralRisks.push("Limited institutional adoption increases volatility risk");
      recommendations.push("Consider adding institutional-grade assets");
    }
    
    const emergingCount = marketAnalyses.filter(a => a.marketTier === 'Emerging').length;
    if (emergingCount / evaluations.length > 0.5) {
      structuralRisks.push("High concentration in emerging market assets");
      recommendations.push("Balance with established market tier assets");
    }
    
    return {
      marketConcentration: Math.round(100 - (marketAnalyses.length / 10) * 100), // Inverse of diversification
      liquidityDistribution: Math.round(avgLiquidity),
      institutionalPenetration: Math.round(avgInstitutional),
      averageMarketTier: Math.round(avgTierScore * 25), // Convert to 0-100 scale
      structuralRisks,
      recommendations
    };
  }
}

export const enhancedMarketIntelligence = new EnhancedMarketIntelligence();