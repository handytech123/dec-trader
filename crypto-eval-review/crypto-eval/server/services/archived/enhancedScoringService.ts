import type { InsertProjectEvaluation } from "@shared/schema";

interface EnhancedScoringInput extends Omit<InsertProjectEvaluation, 'id' | 'createdAt'> {}

interface EnhancedRiskAssessment {
  regulatoryRisk: number;
  centralizationRisk: number;
  concentrationRisk: number;
  riskScoreModifier: number;
  riskLevel: 'low' | 'moderate' | 'high' | 'critical';
}

interface ProblemSolutionMetrics {
  problemValidation: number;
  solutionEffectiveness: number;
  marketAdoption: number;
  networkEffects: number;
  score: number;
}

interface TractionSeparation {
  fundamentalScore: number;
  speculativeScore: number;
  totalTractionScore: number;
}

export class EnhancedScoringService {
  
  /**
   * Calculate Problem-Solution Fit score (15pts)
   * NEW category focusing on real problem validation
   */
  calculateProblemSolutionFit(data: EnhancedScoringInput): ProblemSolutionMetrics {
    // Map form fields to problem-solution metrics
    const problemValidation = (data.realWorldAdoption + data.partnerships) / 2; // Market need evidence
    const solutionEffectiveness = (data.innovation + data.smartContracts) / 2; // Technical approach
    const marketAdoption = data.activeUsers; // Real usage outside speculation
    const networkEffects = data.tvlVolume; // Value increase with more users
    
    const score = (
      problemValidation * 5/5 +     // 5pts - Problem validation
      solutionEffectiveness * 5/5 + // 5pts - Solution effectiveness  
      marketAdoption * 3/5 +        // 3pts - Market adoption
      networkEffects * 2/5          // 2pts - Network effects
    );
    
    return {
      problemValidation,
      solutionEffectiveness,
      marketAdoption,
      networkEffects,
      score: Math.min(score, 15)
    };
  }
  
  /**
   * Separate fundamental vs speculative traction (20pts total: 15 + 5)
   */
  calculateTractionSeparation(data: EnhancedScoringInput): TractionSeparation {
    // Fundamental Traction (15pts) - Utility-driven
    const transactionUtility = data.transactionVolume; // Non-speculative usage
    const activeEcosystem = (data.partnerships + data.realWorldAdoption) / 2; // Integration depth
    const revenueGeneration = data.tvlVolume; // Actual business model validation
    
    const fundamentalScore = (
      transactionUtility * 5/5 +   // 5pts - Transaction utility
      activeEcosystem * 5/5 +      // 5pts - Active ecosystem
      revenueGeneration * 5/5      // 5pts - Revenue generation
    );
    
    // Speculative Indicators (5pts) - Hype-driven
    const communityMetrics = data.communityEngagement; // Social media engagement
    const hypeAssessment = data.stakingParticipation; // Retail interest proxy
    
    const speculativeScore = (
      communityMetrics * 3/5 +     // 3pts - Community metrics
      hypeAssessment * 2/5         // 2pts - Hype assessment
    );
    
    return {
      fundamentalScore: Math.min(fundamentalScore, 15),
      speculativeScore: Math.min(speculativeScore, 5),
      totalTractionScore: Math.min(fundamentalScore + speculativeScore, 20)
    };
  }
  
  /**
   * Enhanced risk assessment with expanded categories
   */
  calculateEnhancedRisk(data: EnhancedScoringInput): EnhancedRiskAssessment {
    // Regulatory Risk Assessment
    const regulatoryRisk = this.assessRegulatoryRisk(data);
    
    // Centralization Risk Assessment  
    const centralizationRisk = this.assessCentralizationRisk(data);
    
    // Token Concentration Risk Assessment
    const concentrationRisk = this.assessConcentrationRisk(data);
    
    // Calculate overall risk score modifier
    const totalRiskScore = regulatoryRisk + centralizationRisk + concentrationRisk + 
                          (data.supplyUnlockRisk || 0) + (data.liquidityRisk || 0) + (data.developmentRisk || 0);
    
    // Risk modifier impacts overall score
    let riskScoreModifier = 0;
    if (totalRiskScore >= 15) riskScoreModifier = -25; // Critical risk
    else if (totalRiskScore >= 10) riskScoreModifier = -15; // High risk
    else if (totalRiskScore >= 6) riskScoreModifier = -8; // Medium risk
    else if (totalRiskScore >= 3) riskScoreModifier = -3; // Low risk
    
    // Determine risk level
    let riskLevel: 'low' | 'moderate' | 'high' | 'critical' = 'low';
    if (totalRiskScore >= 15) riskLevel = 'critical';
    else if (totalRiskScore >= 10) riskLevel = 'high';
    else if (totalRiskScore >= 6) riskLevel = 'moderate';
    
    return {
      regulatoryRisk,
      centralizationRisk,
      concentrationRisk,
      riskScoreModifier,
      riskLevel
    };
  }
  
  private assessRegulatoryRisk(data: EnhancedScoringInput): number {
    let risk = 0;
    
    // SEC scrutiny indicators
    if (data.regulatoryCompliance < 3) risk += 3; // Poor compliance
    if (data.amlKyc < 3) risk += 2; // Weak AML/KYC
    if (data.transparency < 3) risk += 2; // Poor transparency
    
    return Math.min(risk, 5);
  }
  
  private assessCentralizationRisk(data: EnhancedScoringInput): number {
    let risk = 0;
    
    // Team control indicators
    if (data.teamVerification < 3) risk += 2; // Anonymous team
    if (data.governanceProtection < 3) risk += 2; // Weak governance
    if (data.fundingTransparency < 3) risk += 1; // Unclear funding
    
    return Math.min(risk, 5);
  }
  
  private assessConcentrationRisk(data: EnhancedScoringInput): number {
    let risk = 0;
    
    // Whale concentration indicators
    if (data.whaleConcentration > 3) risk += 3; // High concentration
    if (data.distributionFairness < 3) risk += 2; // Unfair distribution
    
    return Math.min(risk, 5);
  }
  
  /**
   * Calculate refined market quality score (5pts - quality focused)
   */
  calculateMarketQuality(data: EnhancedScoringInput): number {
    // Quality liquidity (deep order books, low slippage)
    const qualityLiquidity = (data.exchangeFlows + data.transactionVolume) / 2;
    
    // Market access (tier-1 exchanges, geographic availability)  
    const marketAccess = data.stakingParticipation; // Proxy for accessibility
    
    const score = (
      qualityLiquidity * 3/5 +     // 3pts - Quality liquidity
      marketAccess * 2/5           // 2pts - Market access
    );
    
    return Math.min(score, 5);
  }
  
  /**
   * Enhanced overall scoring with updated framework
   */
  calculateEnhancedOverallScore(data: EnhancedScoringInput) {
    // Technology & Innovation (15pts - reduced from 20)
    const technologyScore = (
      data.codeQuality * 4/5 +
      data.innovation * 4/5 +
      data.smartContracts * 4/5 +
      data.documentation * 3/5
    );
    
    // Team & Transparency (15pts - maintained)
    const teamScore = (
      data.teamVerification * 4/5 +
      data.transparency * 4/5 +
      data.communityEngagement * 4/5 +
      data.fundingTransparency * 3/5
    );
    
    // Problem-Solution Fit (15pts - NEW)
    const problemSolutionMetrics = this.calculateProblemSolutionFit(data);
    
    // Real-World Utility (15pts - refined from 20)
    const realWorldUtilityScore = (
      data.realWorldAdoption * 6/5 +   // Non-crypto usage
      data.partnerships * 4/5 +        // Integration depth
      data.activeUsers * 3/5 +         // Problem-solution evidence
      data.tvlVolume * 2/5             // Geographic reach
    );
    
    // Traction Analysis (20pts - split fundamental vs speculative)
    const tractionMetrics = this.calculateTractionSeparation(data);
    
    // Tokenomics & Economic Design (15pts - maintained)
    const tokenomicsScore = (
      data.incentiveAlignment * 5/5 +     // Utility connection
      data.inflationMechanisms * 4/5 +    // Economic sustainability  
      data.distributionFairness * 3/5 +   // Incentive alignment
      data.vestingSchedules * 3/5         // Supply dynamics
    );
    
    // Market Quality & Liquidity (5pts - reduced and refined)
    const marketQualityScore = this.calculateMarketQuality(data);
    
    // Calculate risk assessment
    const riskAssessment = this.calculateEnhancedRisk(data);
    
    // Base score calculation
    const baseScore = Math.min(
      technologyScore +
      teamScore +
      problemSolutionMetrics.score +
      Math.min(realWorldUtilityScore, 15) +
      tractionMetrics.totalTractionScore +
      Math.min(tokenomicsScore, 15) +
      marketQualityScore,
      100
    );
    
    // Apply risk modifier
    const overallScore = Math.max(baseScore + riskAssessment.riskScoreModifier, 0);
    
    return {
      overallScore,
      technologyScore: Math.min(technologyScore, 15),
      teamScore: Math.min(teamScore, 15),
      problemSolutionScore: problemSolutionMetrics.score,
      realWorldUtilityScore: Math.min(realWorldUtilityScore, 15),
      fundamentalTractionScore: tractionMetrics.fundamentalScore,
      speculativeTractionScore: tractionMetrics.speculativeScore,
      tokenomicsScore: Math.min(tokenomicsScore, 15),
      marketQualityScore,
      riskAssessment,
      
      // Detailed breakdowns for analysis
      problemSolutionMetrics,
      tractionMetrics
    };
  }
}

export const enhancedScoringService = new EnhancedScoringService();