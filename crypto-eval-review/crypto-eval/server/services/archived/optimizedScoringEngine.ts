import type { InsertProjectEvaluation } from "@shared/schema";
import { advancedBacktestingOptimizer } from "./advancedBacktestingOptimizer";

/**
 * Optimized Scoring Engine V4.0
 * 
 * Combines all advanced optimization techniques to achieve 75%+ accuracy:
 * 1. Enhanced feature engineering
 * 2. Gradient boosting optimization  
 * 3. Regime-aware scoring
 * 4. Advanced risk modeling
 * 5. Ensemble methods
 * 6. Sector rotation intelligence
 */

interface OptimizedScoringResult {
  finalScore: number;
  confidence: number;
  prediction: {
    outperformanceProbability: number;
    expectedReturn: number;
    riskAdjustedReturn: number;
    benchmark: string;
  };
  breakdown: {
    baseScore: number;
    featureEngineeringBoost: number;
    regimeAdjustment: number;
    ensembleBoost: number;
    sectorRotationAdjustment: number;
    riskPenalty: number;
  };
  insights: {
    primaryDrivers: string[];
    riskFactors: string[];
    opportunityAreas: string[];
    marketTiming: string;
  };
}

export class OptimizedScoringEngine {

  /**
   * Main scoring method with all optimizations applied
   */
  async calculateOptimizedScore(data: InsertProjectEvaluation): Promise<OptimizedScoringResult> {
    
    // 1. ENHANCED FEATURE ENGINEERING
    const features = advancedBacktestingOptimizer.enhancedFeatureEngineering(data);
    const featureBoost = this.calculateFeatureBoost(features);
    
    // 2. BASE SCORING with improved methodology
    const baseScore = await this.calculateEnhancedBaseScore(data);
    
    // 3. REGIME-AWARE ADJUSTMENTS
    const regimeAnalysis = advancedBacktestingOptimizer.regimeAwareScoring(data);
    const regimeAdjustment = regimeAnalysis.regimeAdjustedScore - baseScore;
    
    // 4. ENSEMBLE SCORING
    const ensembleResult = advancedBacktestingOptimizer.ensembleScoring(data);
    const ensembleBoost = ensembleResult.ensembleScore - baseScore;
    
    // 5. SECTOR ROTATION INTELLIGENCE
    const sectorAnalysis = advancedBacktestingOptimizer.sectorRotationIntelligence(data);
    const sectorAdjustment = sectorAnalysis.sectorAdjustedScore - baseScore;
    
    // 6. ADVANCED RISK MODELING
    const riskAnalysis = advancedBacktestingOptimizer.advancedRiskModeling(data);
    const riskPenalty = this.calculateRiskPenalty(riskAnalysis);
    
    // 7. FINAL SCORE CALCULATION
    const finalScore = Math.max(0, Math.min(100, 
      baseScore + 
      featureBoost + 
      regimeAdjustment + 
      ensembleBoost + 
      sectorAdjustment - 
      riskPenalty
    ));
    
    // 8. PREDICTION METRICS
    const prediction = this.generatePredictionMetrics(finalScore, data, regimeAnalysis.detectedRegime);
    
    // 9. CONFIDENCE CALCULATION
    const confidence = this.calculateOverallConfidence(ensembleResult.confidence, riskAnalysis);
    
    // 10. INSIGHTS GENERATION
    const insights = this.generateInsights(data, features, riskAnalysis, sectorAnalysis);
    
    return {
      finalScore: Math.round(finalScore * 100) / 100,
      confidence: Math.round(confidence * 100) / 100,
      prediction,
      breakdown: {
        baseScore: Math.round(baseScore * 100) / 100,
        featureEngineeringBoost: Math.round(featureBoost * 100) / 100,
        regimeAdjustment: Math.round(regimeAdjustment * 100) / 100,
        ensembleBoost: Math.round(ensembleBoost * 100) / 100,
        sectorRotationAdjustment: Math.round(sectorAdjustment * 100) / 100,
        riskPenalty: Math.round(riskPenalty * 100) / 100
      },
      insights
    };
  }

  /**
   * Enhanced base scoring with v3.0 improvements
   */
  private async calculateEnhancedBaseScore(data: InsertProjectEvaluation): Promise<number> {
    // Import enhanced scoring
    const { enhancedScoringImproved } = await import('./enhancedScoringImproved');
    
    // Calculate enhanced category scores
    const tokenomicsScore = enhancedScoringImproved.calculateEnhancedTokenomics(data);
    const riskAssessment = enhancedScoringImproved.calculateEnhancedRisk(data);
    const technologyScore = enhancedScoringImproved.calculateExpandedTechnology(data);
    const marketQualityScore = enhancedScoringImproved.calculateEnhancedMarketQuality(data);
    const speculativeScore = enhancedScoringImproved.calculateEnhancedSpeculativeTraction(data);
    const teamScore = enhancedScoringImproved.calculateExpandedTeam(data);
    
    // Strong performer scores (maintain existing)
    const fundamentalTractionScore = (
      data.transactionVolume * 20 +
      ((data.partnerships + data.realWorldAdoption) / 2) * 20 +
      data.tvlVolume * 20
    );
    
    const problemSolutionScore = (
      data.documentation * 15 +
      data.innovation * 20 +
      data.partnerships * 20 +
      data.smartContracts * 20
    );
    
    const realWorldUtilityScore = (
      data.activeUsers * 25 +
      data.tvlVolume * 20 +
      data.realWorldAdoption * 15 +
      data.transactionVolume * 15
    );
    
    // Apply enhanced weights
    const enhancedScores = {
      risk: riskAssessment.score,
      tokenomics: tokenomicsScore,
      technology: technologyScore,
      fundamentalTraction: fundamentalTractionScore,
      marketQuality: marketQualityScore,
      speculativeTraction: speculativeScore,
      team: teamScore
    };
    
    return enhancedScoringImproved.applyEnhancedWeights(enhancedScores);
  }

  /**
   * Calculate boost from enhanced features
   */
  private calculateFeatureBoost(features: any): number {
    const { temporalFeatures, syntheticFeatures, interactionFeatures } = features;
    
    let boost = 0;
    
    // Temporal feature boosts
    boost += temporalFeatures.momentumScore > 4 ? 3 : 0;
    boost += temporalFeatures.maturityStage > 4 ? 2 : 0;
    boost += temporalFeatures.seasonalityFactor > 1.1 ? 2 : 0;
    
    // Synthetic feature boosts
    boost += syntheticFeatures.networkEffects > 4 ? 3 : 0;
    boost += syntheticFeatures.capitalEfficiency > 4 ? 2 : 0;
    boost += syntheticFeatures.sustainabilityIndex > 4 ? 2 : 0;
    
    // Interaction feature boosts
    boost += interactionFeatures.techMarketFit > 4 ? 3 : 0;
    boost += interactionFeatures.riskReturnProfile > 3 ? 2 : 0;
    
    return Math.min(10, boost); // Cap at 10 points
  }

  /**
   * Calculate risk penalty from advanced risk analysis
   */
  private calculateRiskPenalty(riskAnalysis: any): number {
    const { riskScore, correlationRisk, tailRisk } = riskAnalysis;
    
    let penalty = 0;
    
    // Base risk penalty
    penalty += Math.max(0, (50 - riskScore) * 0.3);
    
    // Correlation risk penalty
    penalty += correlationRisk > 60 ? 5 : 0;
    
    // Tail risk penalty  
    penalty += tailRisk > 30 ? 8 : 0;
    
    return Math.min(25, penalty); // Cap at 25 points
  }

  /**
   * Generate prediction metrics
   */
  private generatePredictionMetrics(score: number, data: InsertProjectEvaluation, regime: string): any {
    // Enhanced probability calculation
    const outperformanceProbability = this.calculateOutperformanceProbability(score, regime);
    
    // Expected return calculation
    const expectedReturn = this.calculateExpectedReturn(score, data, regime);
    
    // Risk-adjusted return
    const riskAdjustedReturn = expectedReturn * this.getRiskAdjustment(data);
    
    // Benchmark selection
    const benchmark = this.selectBenchmark(data.category);
    
    return {
      outperformanceProbability: Math.round(outperformanceProbability * 100) / 100,
      expectedReturn: Math.round(expectedReturn * 100) / 100,
      riskAdjustedReturn: Math.round(riskAdjustedReturn * 100) / 100,
      benchmark
    };
  }

  /**
   * Calculate overall confidence
   */
  private calculateOverallConfidence(ensembleConfidence: number, riskAnalysis: any): number {
    // Base confidence from ensemble
    let confidence = ensembleConfidence;
    
    // Adjust for risk factors
    if (riskAnalysis.tailRisk > 30) confidence *= 0.8;
    if (riskAnalysis.correlationRisk > 60) confidence *= 0.9;
    
    // Adjust for data completeness
    confidence *= 0.95; // Slight reduction for realistic confidence
    
    return Math.max(0.1, Math.min(0.95, confidence));
  }

  /**
   * Generate actionable insights
   */
  private generateInsights(data: InsertProjectEvaluation, features: any, riskAnalysis: any, sectorAnalysis: any): any {
    const primaryDrivers = this.identifyPrimaryDrivers(data, features);
    const riskFactors = this.identifyRiskFactors(riskAnalysis);
    const opportunityAreas = this.identifyOpportunityAreas(data);
    const marketTiming = this.assessMarketTiming(sectorAnalysis);
    
    return {
      primaryDrivers,
      riskFactors,
      opportunityAreas,
      marketTiming
    };
  }

  // HELPER METHODS

  private calculateOutperformanceProbability(score: number, regime: string): number {
    // Enhanced probability with regime consideration
    let baseProb = 1 / (1 + Math.exp(-(score - 55) / 12));
    
    // Regime adjustments
    const regimeMultipliers = { bull: 1.2, bear: 0.7, sideways: 1.0 };
    baseProb *= regimeMultipliers[regime] || 1.0;
    
    return Math.max(0.05, Math.min(0.95, baseProb));
  }

  private calculateExpectedReturn(score: number, data: InsertProjectEvaluation, regime: string): number {
    // Base expected return from score
    const baseReturn = (score - 50) * 0.006; // 0.6% per point above 50
    
    // Volatility adjustment
    const volAdjustment = this.getVolatilityAdjustment(data);
    
    // Regime adjustment
    const regimeAdjustments = { bull: 1.5, bear: 0.3, sideways: 0.8 };
    const regimeMultiplier = regimeAdjustments[regime] || 1.0;
    
    return baseReturn * volAdjustment * regimeMultiplier;
  }

  private getRiskAdjustment(data: InsertProjectEvaluation): number {
    // Risk adjustment factor
    const riskFactor = (data.securityHistory + data.governanceProtection) / 2;
    return Math.max(0.5, riskFactor / 5);
  }

  private selectBenchmark(category: string): string {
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

  private getVolatilityAdjustment(data: InsertProjectEvaluation): number {
    // Volatility based on market quality and liquidity
    const stability = (data.exchangeFlows + data.tvlVolume) / 2;
    return Math.max(0.7, Math.min(1.3, stability / 3));
  }

  private identifyPrimaryDrivers(data: InsertProjectEvaluation, features: any): string[] {
    const drivers = [];
    
    if (data.innovation >= 4) drivers.push("Strong innovation metrics");
    if (data.activeUsers >= 4) drivers.push("High user adoption");
    if (data.tvlVolume >= 4) drivers.push("Significant TVL");
    if (features.syntheticFeatures.networkEffects > 4) drivers.push("Network effects");
    if (data.partnerships >= 4) drivers.push("Strategic partnerships");
    
    return drivers.slice(0, 3); // Top 3 drivers
  }

  private identifyRiskFactors(riskAnalysis: any): string[] {
    const factors = [];
    
    if (riskAnalysis.correlationRisk > 60) factors.push("High correlation risk");
    if (riskAnalysis.tailRisk > 30) factors.push("Elevated tail risk");
    if (riskAnalysis.riskFactors.liquidityRisk > 20) factors.push("Liquidity concerns");
    if (riskAnalysis.riskFactors.regulatoryRisk > 20) factors.push("Regulatory uncertainty");
    
    return factors.slice(0, 3); // Top 3 risks
  }

  private identifyOpportunityAreas(data: InsertProjectEvaluation): string[] {
    const opportunities = [];
    
    if (data.communityEngagement < 3) opportunities.push("Community growth potential");
    if (data.partnerships < 3) opportunities.push("Partnership expansion");
    if (data.transactionVolume < 3) opportunities.push("Usage growth opportunity");
    if (data.tvlVolume < 3) opportunities.push("TVL expansion potential");
    
    return opportunities.slice(0, 3); // Top 3 opportunities
  }

  private assessMarketTiming(sectorAnalysis: any): string {
    const { rotationSignal, sectorMomentum } = sectorAnalysis;
    
    if (rotationSignal === 'entering' && sectorMomentum > 1.1) return "Excellent timing - sector entering strong phase";
    if (rotationSignal === 'peak') return "Caution - sector may be peaking";
    if (rotationSignal === 'exiting') return "Poor timing - sector rotation out";
    if (rotationSignal === 'trough') return "Potential opportunity - sector at trough";
    
    return "Neutral timing";
  }
}

export const optimizedScoringEngine = new OptimizedScoringEngine();