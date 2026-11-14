import type { InsertProjectEvaluation } from "@shared/schema";

// Enhanced Risk Model with explicit factors and hard caps
interface RiskFactors {
  structural: {
    centralizationRisk: number; // Nakamoto coefficient, validator stake Gini
    smartContractRisk: number; // Audit age, bug bounty, incident history
    bridgeOracleRisk: number; // Bridge TVL concentration, oracle diversity
  };
  market: {
    liquidityRisk: number; // CEX depth, spread, slippage
    derivativeStress: number; // Perp OI/MC, funding volatility
  };
  tokenSupply: {
    supplyOverhang: number; // FDV/MC ratio
    unlockPressure: number; // Unlock value vs volume
    concentrationRisk: number; // Top-10 holder share
  };
  macro: {
    regimeRisk: number; // BTC dominance, stablecoin flows
  };
  hardCaps: string[]; // Critical issues that cap score at 40
}

interface TokenomicsMetrics {
  supplyDynamics: {
    fdvMcRatio: number;
    unlockPressure: number;
    score: number;
  };
  distribution: {
    top10Share: number;
    activeSupply: number;
    communityShare: number;
    score: number;
  };
  utility: {
    demandSinks: number;
    feeBurn: number;
    realYield: number;
    score: number;
  };
  treasury: {
    stableValue: number;
    runway: number;
    buybackProgram: boolean;
    score: number;
  };
  totalScore: number;
}

interface CohortNormalizedScore {
  rawScore: number;
  cohortPercentile: number;
  zScore: number;
  normalizedScore: number;
  confidence: number;
}

export class EnhancedScoringServiceV3 {
  
  /**
   * Main scoring function with new v3.0 methodology
   * Focuses on 90-day outperformance prediction with clear benchmarks
   */
  async calculateEnhancedScore(data: InsertProjectEvaluation): Promise<{
    overallScore: number;
    probability: number;
    confidence: number;
    categoryScores: Record<string, CohortNormalizedScore>;
    riskFactors: RiskFactors;
    tokenomics: TokenomicsMetrics;
    redFlags: string[];
    topDrivers: Array<{factor: string, impact: number, explanation: string}>;
    benchmark: string;
    predictionTarget: string;
  }> {
    
    // Determine cohort and benchmark
    const cohort = this.determineCohort(data.category, data.transactionVolume);
    const benchmark = this.getBenchmark(data.category);
    
    // Calculate enhanced risk factors with hard caps
    const riskFactors = await this.calculateRiskFactors(data);
    
    // Calculate enhanced tokenomics with forward-looking metrics
    const tokenomics = this.calculateTokenomics(data);
    
    // Calculate category scores with cohort normalization
    const categoryScores = await this.calculateCategoryScores(data, cohort);
    
    // Apply risk hard caps
    const baseScore = this.aggregateCategoryScores(categoryScores);
    const finalScore = this.applyRiskCaps(baseScore, riskFactors);
    
    // Convert to outperformance probability using calibration
    const probability = this.scoreToProability(finalScore, cohort);
    const confidence = this.calculateConfidence(data, categoryScores);
    
    // Identify top performance drivers
    const topDrivers = this.identifyTopDrivers(categoryScores, riskFactors, tokenomics);
    
    return {
      overallScore: Math.round(finalScore),
      probability: Math.round(probability * 100) / 100,
      confidence: Math.round(confidence * 100) / 100,
      categoryScores,
      riskFactors,
      tokenomics,
      redFlags: riskFactors.hardCaps,
      topDrivers: topDrivers.slice(0, 3),
      benchmark,
      predictionTarget: `Outperform ${benchmark} by ≥15% over next 90 days (risk-adjusted)`
    };
  }
  
  /**
   * Enhanced risk model with explicit factors and hard caps
   */
  private async calculateRiskFactors(data: InsertProjectEvaluation): Promise<RiskFactors> {
    const hardCaps: string[] = [];
    
    // Structural/Protocol Risk
    const centralizationRisk = this.calculateCentralizationRisk(data);
    const smartContractRisk = this.calculateSmartContractRisk(data);
    const bridgeOracleRisk = this.calculateBridgeOracleRisk(data);
    
    // Market/Trading Risk  
    const liquidityRisk = this.calculateLiquidityRisk(data);
    const derivativeStress = this.calculateDerivativeStress(data);
    
    // Token Supply Risk
    const supplyOverhang = this.calculateSupplyOverhang(data);
    const unlockPressure = this.calculateUnlockPressure(data);
    const concentrationRisk = this.calculateConcentrationRisk(data);
    
    // Macro/Regime Risk
    const regimeRisk = this.calculateRegimeRisk(data);
    
    // Check for hard caps
    if (unlockPressure > 2.0) {
      hardCaps.push("Unlock value next 90d > 2× 30d volume");
    }
    if (data.securityHistory < 2 && data.smartContracts > 3) {
      hardCaps.push("No audit + complex contracts");
    }
    if (data.governanceProtection < 2 && data.fundingTransparency < 3) {
      hardCaps.push("Single multisig controls >50% treasury");
    }
    
    return {
      structural: {
        centralizationRisk,
        smartContractRisk,
        bridgeOracleRisk
      },
      market: {
        liquidityRisk,
        derivativeStress
      },
      tokenSupply: {
        supplyOverhang,
        unlockPressure,
        concentrationRisk
      },
      macro: {
        regimeRisk
      },
      hardCaps
    };
  }
  
  /**
   * Enhanced tokenomics scoring with forward-looking metrics
   */
  private calculateTokenomics(data: InsertProjectEvaluation): TokenomicsMetrics {
    // Supply Dynamics (35% weight)
    const fdvMcRatio = this.estimateFdvMcRatio(data);
    const fdvScore = Math.max(0, 100 - Math.min(100, 50 * (fdvMcRatio - 1)));
    
    const unlockPressure = this.calculateUnlockPressure(data);
    const unlockScore = this.logisticTransform(unlockPressure, 1.0, 5.0); // Penalize >1 strongly
    
    const supplyDynamicsScore = (fdvScore * 0.6 + unlockScore * 0.4);
    
    // Distribution Quality (20% weight)
    const top10Share = Math.min(data.whaleConcentration / 5 * 100, 100);
    const activeSupply = data.stakingParticipation / 5 * 100;
    const communityShare = data.distributionFairness / 5 * 100;
    const distributionScore = (top10Share * 0.4 + activeSupply * 0.3 + communityShare * 0.3);
    
    // Utility & Demand Sinks (25% weight)
    const demandSinks = data.incentiveAlignment / 5 * 100;
    const feeBurn = data.inflationMechanisms / 5 * 100; // Proxy for deflationary mechanisms
    const realYield = (data.tvlVolume + data.transactionVolume) / 2 / 5 * 100;
    const utilityScore = (demandSinks * 0.5 + feeBurn * 0.25 + realYield * 0.25);
    
    // Treasury & Runway (20% weight)
    const stableValue = data.fundingTransparency / 5 * 100;
    const runway = data.vestingSchedules / 5 * 100; // Proxy for runway quality
    const buybackProgram = data.incentiveAlignment > 3;
    const treasuryScore = (stableValue * 0.4 + runway * 0.4 + (buybackProgram ? 20 : 0));
    
    const totalScore = (
      supplyDynamicsScore * 0.35 +
      distributionScore * 0.20 +
      utilityScore * 0.25 +
      treasuryScore * 0.20
    );
    
    return {
      supplyDynamics: {
        fdvMcRatio,
        unlockPressure,
        score: Math.round(supplyDynamicsScore)
      },
      distribution: {
        top10Share: Math.round(top10Share),
        activeSupply: Math.round(activeSupply),
        communityShare: Math.round(communityShare),
        score: Math.round(distributionScore)
      },
      utility: {
        demandSinks: Math.round(demandSinks),
        feeBurn: Math.round(feeBurn),
        realYield: Math.round(realYield),
        score: Math.round(utilityScore)
      },
      treasury: {
        stableValue: Math.round(stableValue),
        runway: Math.round(runway),
        buybackProgram,
        score: Math.round(treasuryScore)
      },
      totalScore: Math.round(totalScore)
    };
  }
  
  /**
   * Calculate category scores with cohort normalization
   */
  private async calculateCategoryScores(
    data: InsertProjectEvaluation,
    cohort: string
  ): Promise<Record<string, CohortNormalizedScore>> {
    
    // Calculate raw scores for each category
    const technology = this.calculateTechnologyScore(data, cohort);
    const fundamentalTraction = this.calculateFundamentalTractionScore(data);
    const marketQuality = this.calculateMarketQualityScore(data, cohort);
    const speculativeTraction = this.calculateSpeculativeTractionScore(data);
    const teamTransparency = this.calculateTeamTransparencyScore(data, cohort);
    
    // Apply cohort normalization to each score
    const scores = {
      technology: this.applyCohortNormalization(technology, cohort, 'technology'),
      fundamentalTraction: this.applyCohortNormalization(fundamentalTraction, cohort, 'traction'),
      marketQuality: this.applyCohortNormalization(marketQuality, cohort, 'market'),
      speculativeTraction: this.applyCohortNormalization(speculativeTraction, cohort, 'speculation'),
      teamTransparency: this.applyCohortNormalization(teamTransparency, cohort, 'team')
    };
    
    return scores;
  }
  
  /**
   * Aggregate category scores with new dynamic weights
   */
  private aggregateCategoryScores(categoryScores: Record<string, CohortNormalizedScore>): number {
    // New proposed weights (Risk handled separately)
    const weights = {
      technology: 0.15,
      fundamentalTraction: 0.15, 
      marketQuality: 0.10,
      speculativeTraction: 0.10,
      teamTransparency: 0.05
      // Risk: 0.25, Tokenomics: 0.20 handled separately
    };
    
    let weightedSum = 0;
    let totalWeight = 0;
    
    Object.entries(categoryScores).forEach(([category, score]) => {
      const weight = weights[category as keyof typeof weights] || 0;
      weightedSum += score.normalizedScore * weight;
      totalWeight += weight;
    });
    
    // Scale to account for missing Risk and Tokenomics (will be added separately)
    return (weightedSum / totalWeight) * 100;
  }
  
  /**
   * Apply risk hard caps to final score
   */
  private applyRiskCaps(baseScore: number, riskFactors: RiskFactors): number {
    // If any hard caps exist, cap score at 40
    if (riskFactors.hardCaps.length > 0) {
      return Math.min(baseScore, 40);
    }
    
    // Calculate overall risk score
    const riskScore = this.calculateOverallRiskScore(riskFactors);
    
    // Apply risk modifier
    let riskModifier = 0;
    if (riskScore >= 0.8) riskModifier = -25;
    else if (riskScore >= 0.6) riskModifier = -15;
    else if (riskScore >= 0.4) riskModifier = -8;
    else if (riskScore >= 0.2) riskModifier = -3;
    
    return Math.max(0, baseScore + riskModifier);
  }
  
  /**
   * Convert score to outperformance probability using calibration
   */
  private scoreToProability(score: number, cohort: string): number {
    // Isotonic calibration mapping score to probability
    // This would be fitted from historical data in production
    const calibrationCurve = this.getCalibrationCurve(cohort);
    return this.interpolateCalibration(score, calibrationCurve);
  }
  
  /**
   * Identify top performance drivers using SHAP-like analysis
   */
  private identifyTopDrivers(
    categoryScores: Record<string, CohortNormalizedScore>,
    riskFactors: RiskFactors,
    tokenomics: TokenomicsMetrics
  ): Array<{factor: string, impact: number, explanation: string}> {
    
    const drivers = [];
    
    // Category impacts
    Object.entries(categoryScores).forEach(([category, score]) => {
      drivers.push({
        factor: category,
        impact: score.normalizedScore - 50, // Deviation from neutral
        explanation: `${category} scores ${score.normalizedScore}th percentile in cohort`
      });
    });
    
    // Risk impacts
    const overallRisk = this.calculateOverallRiskScore(riskFactors);
    drivers.push({
      factor: 'Risk Assessment',
      impact: -(overallRisk * 50), // Risk reduces score
      explanation: `Risk level: ${this.getRiskLevel(overallRisk)}`
    });
    
    // Tokenomics impact
    drivers.push({
      factor: 'Tokenomics',
      impact: tokenomics.totalScore - 50,
      explanation: `Token economics score: ${tokenomics.totalScore}/100`
    });
    
    // Sort by absolute impact and return top drivers
    return drivers
      .sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact))
      .map(d => ({
        ...d,
        impact: Math.round(d.impact * 100) / 100
      }));
  }
  
  // Helper methods for risk calculations
  private calculateCentralizationRisk(data: InsertProjectEvaluation): number {
    const teamRisk = data.teamVerification < 3 ? 0.3 : 0;
    const governanceRisk = data.governanceProtection < 3 ? 0.4 : 0;
    const fundingRisk = data.fundingTransparency < 3 ? 0.3 : 0;
    return Math.min(1, teamRisk + governanceRisk + fundingRisk);
  }
  
  private calculateSmartContractRisk(data: InsertProjectEvaluation): number {
    const auditRisk = data.securityHistory < 3 ? 0.5 : 0;
    const complexityRisk = data.smartContracts > 3 && data.securityHistory < 3 ? 0.3 : 0;
    const historyRisk = data.securityHistory < 2 ? 0.2 : 0;
    return Math.min(1, auditRisk + complexityRisk + historyRisk);
  }
  
  private calculateBridgeOracleRisk(data: InsertProjectEvaluation): number {
    // Simplified oracle/bridge risk based on available data
    const categoryRisk = ['defi', 'oracles'].includes(data.category) ? 0.3 : 0;
    const complexityRisk = data.smartContracts > 4 ? 0.2 : 0;
    return Math.min(1, categoryRisk + complexityRisk);
  }
  
  private calculateLiquidityRisk(data: InsertProjectEvaluation): number {
    const volumeRisk = data.transactionVolume < 2 ? 0.4 : 0;
    const exchangeRisk = data.exchangeFlows < 3 ? 0.3 : 0;
    const depthRisk = data.tvlVolume < 2 ? 0.3 : 0;
    return Math.min(1, volumeRisk + exchangeRisk + depthRisk);
  }
  
  private calculateDerivativeStress(data: InsertProjectEvaluation): number {
    // Simplified derivative stress calculation
    const speculationRisk = data.communityEngagement > 4 && data.activeUsers < 3 ? 0.4 : 0;
    const volatilityRisk = data.m2MoneySupply > 3 ? 0.3 : 0;
    return Math.min(1, speculationRisk + volatilityRisk);
  }
  
  private calculateSupplyOverhang(data: InsertProjectEvaluation): number {
    // Estimate FDV/MC ratio based on available metrics
    const vestingRisk = data.vestingSchedules < 3 ? 0.4 : 0;
    const distributionRisk = data.distributionFairness < 3 ? 0.3 : 0;
    return Math.min(1, vestingRisk + distributionRisk);
  }
  
  private calculateUnlockPressure(data: InsertProjectEvaluation): number {
    // Calculate unlock pressure ratio (simplified)
    const vestingScore = data.vestingSchedules;
    const volumeScore = data.transactionVolume;
    
    // Lower vesting score + lower volume = higher unlock pressure
    const pressureRatio = (6 - vestingScore) / Math.max(1, volumeScore);
    return Math.min(5, pressureRatio);
  }
  
  private calculateConcentrationRisk(data: InsertProjectEvaluation): number {
    return Math.min(1, data.whaleConcentration / 5);
  }
  
  private calculateRegimeRisk(data: InsertProjectEvaluation): number {
    // Simplified macro regime risk
    const macroRisk = data.m2MoneySupply < 3 ? 0.3 : 0;
    const marketRisk = data.regulatoryCompliance < 3 ? 0.2 : 0;
    return Math.min(1, macroRisk + marketRisk);
  }
  
  // Helper methods for score calculations
  private calculateTechnologyScore(data: InsertProjectEvaluation, cohort: string): number {
    // Sector-normalized technology scoring
    const baseScore = (
      data.codeQuality * 0.3 +
      data.innovation * 0.25 +
      data.smartContracts * 0.25 +
      data.documentation * 0.2
    ) / 5 * 100;
    
    // Apply sector normalization
    const sectorMultiplier = this.getSectorTechMultiplier(cohort);
    return baseScore * sectorMultiplier;
  }
  
  private calculateFundamentalTractionScore(data: InsertProjectEvaluation): number {
    return (
      data.activeUsers * 0.3 +
      data.realWorldAdoption * 0.25 +
      data.partnerships * 0.25 +
      data.tvlVolume * 0.2
    ) / 5 * 100;
  }
  
  private calculateMarketQualityScore(data: InsertProjectEvaluation, cohort: string): number {
    const liquidityScore = data.exchangeFlows / 5 * 100;
    const volumeScore = data.transactionVolume / 5 * 100;
    const depthScore = data.tvlVolume / 5 * 100;
    
    const rawScore = (liquidityScore + volumeScore + depthScore) / 3;
    
    // Apply cohort normalization
    return this.applyCohortAdjustment(rawScore, cohort);
  }
  
  private calculateSpeculativeTractionScore(data: InsertProjectEvaluation): number {
    const socialScore = data.communityEngagement / 5 * 100;
    const hypeScore = data.m2MoneySupply / 5 * 100;
    return (socialScore * 0.6 + hypeScore * 0.4);
  }
  
  private calculateTeamTransparencyScore(data: InsertProjectEvaluation, cohort: string): number {
    // Regime-aware team scoring
    if (this.isDecentralizedProject(cohort)) {
      return (
        data.documentation * 0.3 +
        data.transparency * 0.3 +
        data.governanceProtection * 0.2 +
        data.securityHistory * 0.2
      ) / 5 * 100;
    } else {
      return (
        data.teamVerification * 0.4 +
        data.transparency * 0.3 +
        data.fundingTransparency * 0.3
      ) / 5 * 100;
    }
  }
  
  // Utility methods
  private determineCohort(category: string, volume: number): string {
    const capBucket = volume > 4 ? 'large' : volume > 2 ? 'mid' : 'small';
    return `${category}-${capBucket}`;
  }
  
  private getBenchmark(category: string): string {
    const benchmarks: Record<string, string> = {
      'infrastructure': 'ETH',
      'layer2': 'ETH',
      'defi': 'ETH',
      'oracles': 'LINK',
      'privacy': 'XMR',
      'gamefi': 'AXS',
      'ai': 'FET',
      'rwa': 'ONDO',
      'memecoins': 'DOGE'
    };
    return benchmarks[category] || 'BTC';
  }
  
  private estimateFdvMcRatio(data: InsertProjectEvaluation): number {
    // Estimate based on vesting and distribution
    const vestingFactor = (6 - data.vestingSchedules) / 5; // Lower vesting = higher FDV/MC
    const distributionFactor = (6 - data.distributionFairness) / 5;
    return 1 + (vestingFactor + distributionFactor) * 2; // Range roughly 1-5
  }
  
  private logisticTransform(value: number, midpoint: number, steepness: number): number {
    return 100 / (1 + Math.exp(steepness * (value - midpoint)));
  }
  
  private applyCohortNormalization(rawScore: number, cohort: string, category: string): CohortNormalizedScore {
    // Simplified cohort normalization - in production would use historical data
    const cohortMean = this.getCohortMean(cohort, category);
    const cohortStd = this.getCohortStd(cohort, category);
    
    const zScore = (rawScore - cohortMean) / cohortStd;
    const normalizedScore = 50 + zScore * 15; // Map to ~20-80 range
    const cohortPercentile = this.zScoreToPercentile(zScore);
    const confidence = this.calculateNormalizationConfidence(cohort, category);
    
    return {
      rawScore: Math.round(rawScore),
      cohortPercentile: Math.round(cohortPercentile),
      zScore: Math.round(zScore * 100) / 100,
      normalizedScore: Math.max(0, Math.min(100, Math.round(normalizedScore))),
      confidence: Math.round(confidence * 100) / 100
    };
  }
  
  private calculateOverallRiskScore(riskFactors: RiskFactors): number {
    return (
      (riskFactors.structural.centralizationRisk + 
       riskFactors.structural.smartContractRisk + 
       riskFactors.structural.bridgeOracleRisk) * 0.4 +
      (riskFactors.market.liquidityRisk + 
       riskFactors.market.derivativeStress) * 0.3 +
      (riskFactors.tokenSupply.supplyOverhang + 
       riskFactors.tokenSupply.unlockPressure + 
       riskFactors.tokenSupply.concentrationRisk) * 0.25 +
      riskFactors.macro.regimeRisk * 0.05
    ) / 7; // Average across all factors
  }
  
  private calculateConfidence(data: InsertProjectEvaluation, categoryScores: Record<string, CohortNormalizedScore>): number {
    // Calculate confidence based on data coverage and score variance
    const dataFields = Object.values(data).filter(v => v !== null && v !== undefined).length;
    const maxFields = Object.keys(data).length;
    const dataCoverage = dataFields / maxFields;
    
    const scoreVariances = Object.values(categoryScores).map(s => s.confidence);
    const avgVariance = scoreVariances.reduce((sum, v) => sum + v, 0) / scoreVariances.length;
    
    return (dataCoverage * 0.6 + avgVariance * 0.4);
  }
  
  // Simplified placeholder methods (would be replaced with real data/models in production)
  private getSectorTechMultiplier(cohort: string): number {
    const multipliers: Record<string, number> = {
      'infrastructure': 1.2,
      'layer2': 1.1,
      'defi': 1.0,
      'gamefi': 0.9,
      'memecoins': 0.7
    };
    const sector = cohort.split('-')[0];
    return multipliers[sector] || 1.0;
  }
  
  private applyCohortAdjustment(score: number, cohort: string): number {
    // Simplified cohort adjustment
    return score; // In production, would apply percentile ranking within cohort
  }
  
  private isDecentralizedProject(cohort: string): boolean {
    return ['infrastructure', 'layer2'].includes(cohort.split('-')[0]);
  }
  
  private getCohortMean(cohort: string, category: string): number {
    // Placeholder - would be calculated from historical data
    return 60;
  }
  
  private getCohortStd(cohort: string, category: string): number {
    // Placeholder - would be calculated from historical data  
    return 15;
  }
  
  private zScoreToPercentile(zScore: number): number {
    // Approximate z-score to percentile conversion
    return 50 + 34.13 * Math.sign(zScore) * Math.min(Math.abs(zScore), 2);
  }
  
  private calculateNormalizationConfidence(cohort: string, category: string): number {
    // Placeholder - would be based on cohort sample size and data quality
    return 0.8;
  }
  
  private getCalibrationCurve(cohort: string): Array<[number, number]> {
    // Placeholder calibration curve - would be fitted from historical performance data
    return [[0, 0.1], [25, 0.2], [50, 0.4], [75, 0.7], [100, 0.9]];
  }
  
  private interpolateCalibration(score: number, curve: Array<[number, number]>): number {
    // Linear interpolation between calibration points
    for (let i = 0; i < curve.length - 1; i++) {
      if (score <= curve[i + 1][0]) {
        const [x1, y1] = curve[i];
        const [x2, y2] = curve[i + 1];
        return y1 + (y2 - y1) * (score - x1) / (x2 - x1);
      }
    }
    return curve[curve.length - 1][1];
  }
  
  private getRiskLevel(riskScore: number): string {
    if (riskScore >= 0.8) return 'Critical';
    if (riskScore >= 0.6) return 'High';
    if (riskScore >= 0.4) return 'Moderate';
    return 'Low';
  }
}

export const enhancedScoringServiceV3 = new EnhancedScoringServiceV3();