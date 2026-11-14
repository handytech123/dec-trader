/**
 * Risk Analysis Service - Enhanced Risk Metrics
 * Implements ChatGPT's recommendation for integrated risk scoring
 */

export interface RiskMetrics {
  volatilityRisk: number;        // 0-100, higher = more volatile
  liquidityRisk: number;         // 0-100, higher = less liquid
  regulatoryRisk: number;        // 0-100, higher = more regulatory risk
  concentrationRisk: number;     // 0-100, higher = more whale concentration
  technicalRisk: number;         // 0-100, higher = more technical issues
  overallRiskScore: number;      // 0-100, composite risk score
  riskCategory: 'low' | 'medium' | 'high' | 'extreme';
}

export interface PredictiveIndicators {
  whaleMovements: {
    largeTransfers24h: number;
    institutionalFlows: number;
    concentrationTrend: 'increasing' | 'decreasing' | 'stable';
  };
  exchangeFlows: {
    netInflow24h: number;
    inflowSpike: boolean;
    outflowSpike: boolean;
  };
  velocityMetrics: {
    tokenVelocity: number;        // tokens moved / circulating supply
    speculationIndex: number;     // higher = more speculative
    holderBehavior: 'accumulating' | 'distributing' | 'stable';
  };
}

export interface EnhancedTokenomics {
  realYieldAnalysis: {
    stakingAPY: number;
    sustainableAPY: number;       // inflation-adjusted
    yieldSource: 'fees' | 'inflation' | 'mixed';
    sustainability: number;       // 0-100 score
  };
  vestingAnalysis: {
    nextUnlockDate: string | null;
    unlockAmount: number;
    unlockImpact: 'low' | 'medium' | 'high';
    totalVestingRemaining: number;
  };
  feeCaptureModel: {
    burnMechanism: boolean;
    feeToStakers: boolean;
    buybackProgram: boolean;
    valueAccrual: number;         // 0-100 score
  };
}

export class RiskAnalysisService {
  /**
   * Calculate comprehensive risk metrics for a cryptocurrency
   */
  static async calculateRiskMetrics(
    cryptoId: string,
    marketData: any,
    onChainData: any
  ): Promise<RiskMetrics> {
    const volatilityRisk = this.calculateVolatilityRisk(marketData);
    const liquidityRisk = this.calculateLiquidityRisk(marketData, onChainData);
    const regulatoryRisk = this.calculateRegulatoryRisk(cryptoId, marketData);
    const concentrationRisk = this.calculateConcentrationRisk(onChainData);
    const technicalRisk = this.calculateTechnicalRisk(cryptoId);

    const overallRiskScore = Math.round(
      (volatilityRisk * 0.25) +
      (liquidityRisk * 0.25) +
      (regulatoryRisk * 0.2) +
      (concentrationRisk * 0.2) +
      (technicalRisk * 0.1)
    );

    return {
      volatilityRisk,
      liquidityRisk,
      regulatoryRisk,
      concentrationRisk,
      technicalRisk,
      overallRiskScore,
      riskCategory: this.categorizeRisk(overallRiskScore)
    };
  }

  /**
   * Analyze predictive indicators for price movement
   */
  static async analyzePredictiveIndicators(
    cryptoId: string,
    onChainData: any
  ): Promise<PredictiveIndicators> {
    // Whale movement analysis
    const whaleMovements = {
      largeTransfers24h: onChainData?.largeTransactions?.count || 0,
      institutionalFlows: onChainData?.institutionalVolume || 0,
      concentrationTrend: this.analyzeConcentrationTrend(onChainData) as 'increasing' | 'decreasing' | 'stable'
    };

    // Exchange flow analysis
    const exchangeFlows = {
      netInflow24h: onChainData?.exchangeNetFlow || 0,
      inflowSpike: (onChainData?.exchangeInflow || 0) > (onChainData?.avgExchangeInflow || 0) * 2,
      outflowSpike: (onChainData?.exchangeOutflow || 0) > (onChainData?.avgExchangeOutflow || 0) * 2
    };

    // Token velocity analysis
    const velocityMetrics = {
      tokenVelocity: this.calculateTokenVelocity(onChainData),
      speculationIndex: this.calculateSpeculationIndex(onChainData),
      holderBehavior: this.analyzeHolderBehavior(onChainData) as 'accumulating' | 'distributing' | 'stable'
    };

    return {
      whaleMovements,
      exchangeFlows,
      velocityMetrics
    };
  }

  /**
   * Enhanced tokenomics analysis
   */
  static async analyzeEnhancedTokenomics(
    cryptoId: string,
    tokenData: any
  ): Promise<EnhancedTokenomics> {
    const realYieldAnalysis = {
      stakingAPY: tokenData?.stakingRewards?.apy || 0,
      sustainableAPY: this.calculateSustainableAPY(tokenData),
      yieldSource: this.identifyYieldSource(tokenData) as 'fees' | 'inflation' | 'mixed',
      sustainability: this.calculateYieldSustainability(tokenData)
    };

    const vestingAnalysis = {
      nextUnlockDate: tokenData?.vesting?.nextUnlock || null,
      unlockAmount: tokenData?.vesting?.nextAmount || 0,
      unlockImpact: this.calculateUnlockImpact(tokenData) as 'low' | 'medium' | 'high',
      totalVestingRemaining: tokenData?.vesting?.totalRemaining || 0
    };

    const feeCaptureModel = {
      burnMechanism: tokenData?.tokenomics?.hasBurn || false,
      feeToStakers: tokenData?.tokenomics?.feeSharing || false,
      buybackProgram: tokenData?.tokenomics?.buyback || false,
      valueAccrual: this.calculateValueAccrual(tokenData)
    };

    return {
      realYieldAnalysis,
      vestingAnalysis,
      feeCaptureModel
    };
  }

  // Private helper methods
  private static calculateVolatilityRisk(marketData: any): number {
    const volatility = marketData?.volatility || 0;
    return Math.min(100, Math.max(0, volatility * 2)); // Scale volatility to 0-100
  }

  private static calculateLiquidityRisk(marketData: any, onChainData: any): number {
    const volume24h = marketData?.volume24h || 0;
    const marketCap = marketData?.marketCap || 1;
    const volumeRatio = volume24h / marketCap;
    
    // Lower volume ratio = higher liquidity risk
    if (volumeRatio > 0.1) return 20;      // Very liquid
    if (volumeRatio > 0.05) return 40;     // Good liquidity
    if (volumeRatio > 0.02) return 60;     // Moderate liquidity
    if (volumeRatio > 0.01) return 80;     // Poor liquidity
    return 100;                            // Very poor liquidity
  }

  private static calculateRegulatoryRisk(cryptoId: string, marketData: any): number {
    // Basic regulatory risk assessment
    const category = marketData?.category || '';
    const isPrivacyCoin = category.toLowerCase().includes('privacy');
    const isStablecoin = category.toLowerCase().includes('stablecoin');
    const isDeFi = category.toLowerCase().includes('defi');
    
    if (isPrivacyCoin) return 80;          // High regulatory risk
    if (isStablecoin) return 60;           // Medium-high risk
    if (isDeFi) return 40;                 // Medium risk
    return 30;                             // Lower risk for other categories
  }

  private static calculateConcentrationRisk(onChainData: any): number {
    const top10Holders = onChainData?.top10HolderPercentage || 50;
    return Math.min(100, top10Holders * 2); // Scale to 0-100
  }

  private static calculateTechnicalRisk(cryptoId: string): number {
    // Placeholder for technical risk analysis
    // Could integrate with security audit data, bug bounty programs, etc.
    return 30; // Default moderate technical risk
  }

  private static categorizeRisk(score: number): 'low' | 'medium' | 'high' | 'extreme' {
    if (score < 25) return 'low';
    if (score < 50) return 'medium';
    if (score < 75) return 'high';
    return 'extreme';
  }

  private static analyzeConcentrationTrend(onChainData: any): string {
    // Analyze if whale concentration is increasing/decreasing
    return 'stable'; // Placeholder
  }

  private static calculateTokenVelocity(onChainData: any): number {
    const transferVolume = onChainData?.transferVolume || 0;
    const circulatingSupply = onChainData?.circulatingSupply || 1;
    return transferVolume / circulatingSupply;
  }

  private static calculateSpeculationIndex(onChainData: any): number {
    const velocity = this.calculateTokenVelocity(onChainData);
    const avgHoldTime = onChainData?.avgHoldTime || 30;
    
    // Higher velocity + shorter hold time = more speculation
    return Math.min(100, (velocity * 10) + ((30 - avgHoldTime) * 2));
  }

  private static analyzeHolderBehavior(onChainData: any): string {
    const netFlow = onChainData?.exchangeNetFlow || 0;
    if (netFlow < -1000000) return 'accumulating';  // Net outflow from exchanges
    if (netFlow > 1000000) return 'distributing';   // Net inflow to exchanges
    return 'stable';
  }

  private static calculateSustainableAPY(tokenData: any): number {
    const nominalAPY = tokenData?.stakingRewards?.apy || 0;
    const inflationRate = tokenData?.inflation?.rate || 0;
    return Math.max(0, nominalAPY - inflationRate);
  }

  private static identifyYieldSource(tokenData: any): string {
    const hasFeesSharing = tokenData?.tokenomics?.feeSharing || false;
    const hasInflation = (tokenData?.inflation?.rate || 0) > 0;
    
    if (hasFeesSharing && hasInflation) return 'mixed';
    if (hasFeesSharing) return 'fees';
    return 'inflation';
  }

  private static calculateYieldSustainability(tokenData: any): number {
    const sustainableAPY = this.calculateSustainableAPY(tokenData);
    const nominalAPY = tokenData?.stakingRewards?.apy || 0;
    
    if (nominalAPY === 0) return 50;
    return Math.min(100, (sustainableAPY / nominalAPY) * 100);
  }

  private static calculateUnlockImpact(tokenData: any): string {
    const unlockAmount = tokenData?.vesting?.nextAmount || 0;
    const circulatingSupply = tokenData?.circulatingSupply || 1;
    const unlockPercentage = (unlockAmount / circulatingSupply) * 100;
    
    if (unlockPercentage > 10) return 'high';
    if (unlockPercentage > 5) return 'medium';
    return 'low';
  }

  private static calculateValueAccrual(tokenData: any): number {
    let score = 0;
    if (tokenData?.tokenomics?.hasBurn) score += 30;
    if (tokenData?.tokenomics?.feeSharing) score += 40;
    if (tokenData?.tokenomics?.buyback) score += 30;
    return score;
  }
}