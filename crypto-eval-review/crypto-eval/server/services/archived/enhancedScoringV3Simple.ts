import type { InsertProjectEvaluation } from "@shared/schema";

interface EnhancedScoringResult {
  overallScore: number;
  probability: number;
  confidence: number;
  categoryScores: {
    risk: number;
    tokenomics: number;
    technology: number;
    fundamentalTraction: number;
    marketQuality: number;
    speculativeTraction: number;
    teamTransparency: number;
  };
  riskFactors: {
    hardCaps: string[];
    riskLevel: 'low' | 'moderate' | 'high' | 'critical';
    totalRiskScore: number;
  };
  tokenomicsBreakdown: {
    supplyDynamics: number;
    unlockPressure: number;
    distribution: number;
    utility: number;
  };
  predictionTarget: string;
  benchmark: string;
  topDrivers: string[];
}

export class EnhancedScoringV3Simple {
  
  /**
   * Enhanced Framework v3.0 with key improvements from feedback
   */
  async calculateEnhancedScore(data: InsertProjectEvaluation): Promise<EnhancedScoringResult> {
    
    // 1. Enhanced Tokenomics (20% weight) - Major improvement area
    const tokenomics = this.calculateEnhancedTokenomics(data);
    
    // 2. Enhanced Risk Assessment (25% weight) - With hard caps
    const riskAssessment = this.calculateEnhancedRisk(data);
    
    // 3. Category scores with new weights
    const categoryScores = {
      risk: 100 - riskAssessment.totalRiskScore, // Inverted risk score
      tokenomics: tokenomics.totalScore,
      technology: this.calculateTechnologyScore(data),
      fundamentalTraction: this.calculateFundamentalTraction(data),
      marketQuality: this.calculateMarketQuality(data),
      speculativeTraction: this.calculateSpeculativeTraction(data),
      teamTransparency: this.calculateTeamScore(data)
    };
    
    // 4. Apply new category weights
    const weightedScore = this.applyNewWeights(categoryScores);
    
    // 5. Apply risk hard caps
    const finalScore = riskAssessment.hardCaps.length > 0 ? 
      Math.min(weightedScore, 40) : weightedScore;
    
    // 6. Convert to probability with better calibration
    const probability = this.scoreToOutperformanceProbability(finalScore);
    
    // 7. Calculate confidence based on data quality
    const confidence = this.calculateConfidence(data);
    
    return {
      overallScore: Math.round(finalScore),
      probability: Math.round(probability * 100) / 100,
      confidence: Math.round(confidence * 100) / 100,
      categoryScores,
      riskFactors: riskAssessment,
      tokenomicsBreakdown: tokenomics,
      predictionTarget: "Outperform benchmark by ≥15% over next 90 days (risk-adjusted)",
      benchmark: this.getBenchmark(data.category),
      topDrivers: this.identifyTopDrivers(categoryScores, riskAssessment, tokenomics)
    };
  }
  
  /**
   * Enhanced tokenomics with FDV/MC ratio and unlock pressure
   */
  private calculateEnhancedTokenomics(data: InsertProjectEvaluation) {
    // Supply Dynamics (35% weight)
    const fdvMcRatio = this.estimateFdvMcRatio(data);
    const supplyDynamics = Math.max(0, 100 - Math.min(100, 50 * (fdvMcRatio - 1)));
    
    // Unlock Pressure (25% weight) 
    const unlockPressure = this.calculateUnlockPressure(data);
    const unlockScore = 100 / (1 + Math.exp(2 * (unlockPressure - 1))); // Sigmoid penalty for >1
    
    // Distribution Quality (25% weight)
    const distribution = (
      (5 - data.whaleConcentration) / 5 * 40 + // Whale concentration penalty
      data.distributionFairness / 5 * 35 + // Fair distribution
      data.stakingParticipation / 5 * 25 // Active participation
    );
    
    // Utility & Demand (15% weight)
    const utility = (
      data.incentiveAlignment / 5 * 50 + // Token utility design
      data.inflationMechanisms / 5 * 30 + // Deflationary mechanisms
      (data.tvlVolume + data.transactionVolume) / 2 / 5 * 20 // Real yield proxy
    );
    
    const totalScore = (
      supplyDynamics * 0.35 +
      unlockScore * 0.25 +
      distribution * 0.25 +
      utility * 0.15
    );
    
    return {
      supplyDynamics: Math.round(supplyDynamics),
      unlockPressure: Math.round(unlockScore),
      distribution: Math.round(distribution),
      utility: Math.round(utility),
      totalScore: Math.round(totalScore)
    };
  }
  
  /**
   * Enhanced risk model with hard caps
   */
  private calculateEnhancedRisk(data: InsertProjectEvaluation) {
    const hardCaps: string[] = [];
    let riskScore = 0;
    
    // Supply unlock risk (critical if >2x volume)
    const unlockPressure = this.calculateUnlockPressure(data);
    if (unlockPressure > 2.0) {
      hardCaps.push("Critical unlock pressure: >2x trading volume");
      riskScore += 25;
    } else if (unlockPressure > 1.0) {
      riskScore += Math.min(15, unlockPressure * 7);
    }
    
    // Security/audit risk
    if (data.securityHistory < 2 && data.smartContracts > 3) {
      hardCaps.push("No audit with complex smart contracts");
      riskScore += 20;
    } else if (data.securityHistory < 3) {
      riskScore += (3 - data.securityHistory) * 5;
    }
    
    // Centralization risk
    if (data.governanceProtection < 2 && data.fundingTransparency < 3) {
      hardCaps.push("Single multisig controls treasury");
      riskScore += 15;
    } else {
      riskScore += Math.max(0, (3 - data.governanceProtection)) * 3;
      riskScore += Math.max(0, (3 - data.teamVerification)) * 2;
    }
    
    // Liquidity risk
    if (data.exchangeFlows < 2 && data.transactionVolume < 2) {
      hardCaps.push("Insufficient liquidity depth");
      riskScore += 10;
    } else {
      riskScore += Math.max(0, (3 - data.exchangeFlows)) * 2;
    }
    
    // Regulatory risk
    if (data.regulatoryCompliance < 2) {
      riskScore += (3 - data.regulatoryCompliance) * 4;
    }
    
    // Concentration risk
    if (data.whaleConcentration > 4) {
      riskScore += (data.whaleConcentration - 3) * 3;
    }
    
    let riskLevel: 'low' | 'moderate' | 'high' | 'critical' = 'low';
    if (riskScore >= 25 || hardCaps.length > 0) riskLevel = 'critical';
    else if (riskScore >= 15) riskLevel = 'high';
    else if (riskScore >= 8) riskLevel = 'moderate';
    
    return {
      hardCaps,
      riskLevel,
      totalRiskScore: Math.min(100, riskScore)
    };
  }
  
  /**
   * Sector-normalized technology scoring
   */
  private calculateTechnologyScore(data: InsertProjectEvaluation): number {
    const baseScore = (
      data.codeQuality * 0.3 +
      data.innovation * 0.25 +
      data.smartContracts * 0.25 +
      data.documentation * 0.2
    ) / 5 * 100;
    
    // Sector normalization
    const sectorMultiplier = this.getSectorMultiplier(data.category, 'technology');
    return Math.round(baseScore * sectorMultiplier);
  }
  
  /**
   * Fundamental traction with real-world focus
   */
  private calculateFundamentalTraction(data: InsertProjectEvaluation): number {
    return Math.round((
      data.activeUsers * 0.3 +
      data.realWorldAdoption * 0.25 +
      data.partnerships * 0.25 +
      data.tvlVolume * 0.2
    ) / 5 * 100);
  }
  
  /**
   * Market quality with cohort normalization
   */
  private calculateMarketQuality(data: InsertProjectEvaluation): number {
    const liquidityScore = (data.exchangeFlows + data.transactionVolume) / 2;
    const depthScore = data.tvlVolume;
    
    const rawScore = (liquidityScore * 0.6 + depthScore * 0.4) / 5 * 100;
    
    // Apply cohort adjustment based on project size
    const sizeAdjustment = data.transactionVolume > 3 ? 1.0 : 0.9; // Penalty for small projects
    return Math.round(rawScore * sizeAdjustment);
  }
  
  /**
   * Data-backed speculative traction
   */
  private calculateSpeculativeTraction(data: InsertProjectEvaluation): number {
    // Social engagement score
    const socialScore = data.communityEngagement / 5 * 100;
    
    // Hype cycle correlation (using M2 as proxy for market conditions)
    const hypeScore = data.m2MoneySupply / 5 * 100;
    
    return Math.round(socialScore * 0.7 + hypeScore * 0.3);
  }
  
  /**
   * Regime-aware team scoring
   */
  private calculateTeamScore(data: InsertProjectEvaluation): number {
    // For decentralized projects (infrastructure), focus on development metrics
    if (['infrastructure', 'layer2'].includes(data.category)) {
      return Math.round((
        data.documentation * 0.3 +
        data.transparency * 0.3 +
        data.governanceProtection * 0.2 +
        data.securityHistory * 0.2
      ) / 5 * 100);
    }
    
    // For company-led projects, focus on team quality
    return Math.round((
      data.teamVerification * 0.4 +
      data.transparency * 0.3 +
      data.fundingTransparency * 0.3
    ) / 5 * 100);
  }
  
  /**
   * Apply new category weights from feedback
   */
  private applyNewWeights(scores: any): number {
    return (
      scores.risk * 0.25 +
      scores.tokenomics * 0.20 +
      scores.technology * 0.15 +
      scores.fundamentalTraction * 0.15 +
      scores.marketQuality * 0.10 +
      scores.speculativeTraction * 0.10 +
      scores.teamTransparency * 0.05
    );
  }
  
  /**
   * Convert score to outperformance probability
   */
  private scoreToOutperformanceProbability(score: number): number {
    // Improved calibration curve for 90-day outperformance prediction
    return 1 / (1 + Math.exp(-(score - 55) / 12));
  }
  
  /**
   * Calculate confidence based on data coverage
   */
  private calculateConfidence(data: InsertProjectEvaluation): number {
    const fields = Object.values(data);
    const validFields = fields.filter(v => v !== null && v !== undefined && v !== 0).length;
    const coverage = validFields / fields.length;
    
    // Higher confidence for more complete data
    return Math.min(0.95, 0.6 + coverage * 0.4);
  }
  
  /**
   * Identify top 3 performance drivers
   */
  private identifyTopDrivers(scores: any, risk: any, tokenomics: any): string[] {
    const drivers = [
      { name: 'Tokenomics', impact: Math.abs(scores.tokenomics - 50) },
      { name: 'Risk Assessment', impact: Math.abs(100 - scores.risk - 50) },
      { name: 'Technology', impact: Math.abs(scores.technology - 50) },
      { name: 'Fundamental Traction', impact: Math.abs(scores.fundamentalTraction - 50) },
      { name: 'Market Quality', impact: Math.abs(scores.marketQuality - 50) }
    ];
    
    return drivers
      .sort((a, b) => b.impact - a.impact)
      .slice(0, 3)
      .map(d => d.name);
  }
  
  // Helper methods
  private estimateFdvMcRatio(data: InsertProjectEvaluation): number {
    // Estimate based on vesting and distribution patterns
    const vestingFactor = (5 - data.vestingSchedules) / 4; // Lower vesting = higher ratio
    const distributionFactor = (5 - data.distributionFairness) / 4;
    return 1 + (vestingFactor + distributionFactor) * 1.5; // Range 1-4
  }
  
  private calculateUnlockPressure(data: InsertProjectEvaluation): number {
    // Simplified unlock pressure calculation
    const vestingRisk = (5 - data.vestingSchedules) / 4; // Poor vesting = high pressure
    const volumeBuffer = Math.max(0.1, data.transactionVolume / 5); // Volume to absorb selling
    return vestingRisk / volumeBuffer;
  }
  
  private getSectorMultiplier(category: string, type: string): number {
    const multipliers: Record<string, Record<string, number>> = {
      technology: {
        infrastructure: 1.2,
        layer2: 1.1,
        defi: 1.0,
        oracles: 1.0,
        gamefi: 0.9,
        memecoins: 0.7
      }
    };
    
    return multipliers[type]?.[category] || 1.0;
  }
  
  private getBenchmark(category: string): string {
    const benchmarks: Record<string, string> = {
      infrastructure: 'ETH',
      layer2: 'ETH', 
      defi: 'ETH',
      oracles: 'LINK',
      gamefi: 'AXS',
      ai: 'FET',
      rwa: 'ONDO',
      memecoins: 'DOGE'
    };
    return benchmarks[category] || 'BTC';
  }
}

export const enhancedScoringV3Simple = new EnhancedScoringV3Simple();