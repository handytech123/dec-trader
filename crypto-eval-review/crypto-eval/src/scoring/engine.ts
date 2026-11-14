import { z } from 'zod';
import { 
  riskPenalty, 
  assessAllHazards, 
  getRiskSummary,
  type HazardScores,
  type Hazard 
} from './riskHazards';

// Core data structures
export const ProjectFeaturesSchema = z.object({
  // Technology & Innovation
  codeQuality: z.number().min(0).max(5),
  innovation: z.number().min(0).max(5),
  smartContracts: z.number().min(0).max(5),
  documentation: z.number().min(0).max(5),
  
  // Team & Transparency
  teamVerification: z.number().min(0).max(5),
  transparency: z.number().min(0).max(5),
  communityEngagement: z.number().min(0).max(5),
  fundingTransparency: z.number().min(0).max(5),
  
  // Traction & Adoption
  activeUsers: z.number().min(0).max(5),
  partnerships: z.number().min(0).max(5),
  realWorldAdoption: z.number().min(0).max(5),
  tvlVolume: z.number().min(0).max(5),
  transactionVolume: z.number().min(0).max(5),
  
  // Tokenomics
  distributionFairness: z.number().min(0).max(5),
  inflationMechanisms: z.number().min(0).max(5),
  vestingSchedules: z.number().min(0).max(5),
  incentiveAlignment: z.number().min(0).max(5),
  
  // Market & Liquidity
  whaleConcentration: z.number().min(0).max(5),
  exchangeFlows: z.number().min(0).max(5),
  stakingParticipation: z.number().min(0).max(5),
  
  // Risk & Compliance
  amlKyc: z.number().min(0).max(5),
  securityHistory: z.number().min(0).max(5),
  regulatoryCompliance: z.number().min(0).max(5),
  governanceProtection: z.number().min(0).max(5),
  
  // Macroeconomic
  m2MoneySupply: z.number().min(0).max(5),
  
  // Project metadata
  projectName: z.string(),
  tokenSymbol: z.string(),
  blockchain: z.string().optional(),
  category: z.string()
});

export const CategoryScoreSchema = z.object({
  score: z.number().min(0).max(100),
  weight: z.number().min(0).max(1),
  details: z.record(z.unknown()).optional()
});

export const ProjectScoreSchema = z.object({
  overall: z.number().min(0).max(100),
  confidence: z.enum(['High', 'Medium', 'Low', 'VeryLow']),
  categories: z.object({
    technology: CategoryScoreSchema,
    team: CategoryScoreSchema,
    traction: CategoryScoreSchema,
    tokenomics: CategoryScoreSchema,
    market: CategoryScoreSchema,
    risk: CategoryScoreSchema
  }),
  riskFactors: z.array(z.string()),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  recommendation: z.enum(['Strong Buy', 'Buy', 'Hold', 'Sell', 'Strong Sell']),
  version: z.string(),
  // Risk hazard analysis
  hazardScores: z.record(z.number()).optional(),
  riskPenalty: z.number().optional(),
  overallRisk: z.enum(['Low', 'Medium', 'High', 'Critical']).optional()
});

export const ScoringConfigSchema = z.object({
  version: z.string(),
  weights: z.object({
    technology: z.number().min(0).max(1),
    team: z.number().min(0).max(1),
    traction: z.number().min(0).max(1),
    tokenomics: z.number().min(0).max(1),
    market: z.number().min(0).max(1),
    risk: z.number().min(0).max(1)
  }),
  penalties: z.object({
    lowConfidence: z.number().min(0).max(1),
    riskMultiplier: z.number().min(0).max(1),
    concentrationThreshold: z.number().min(0).max(5)
  }),
  thresholds: z.object({
    strongBuy: z.number().min(0).max(100),
    buy: z.number().min(0).max(100),
    hold: z.number().min(0).max(100),
    sell: z.number().min(0).max(100)
  })
});

// Type definitions
export type ProjectFeatures = z.infer<typeof ProjectFeaturesSchema>;
export type CategoryScore = z.infer<typeof CategoryScoreSchema>;
export type ProjectScore = z.infer<typeof ProjectScoreSchema>;
export type ScoringConfig = z.infer<typeof ScoringConfigSchema>;

// Main scoring strategy interface
export interface ScoringStrategy {
  version: string;
  score(input: ProjectFeatures): ProjectScore;
}

// Unified Scoring Engine
export class ScoringEngine implements ScoringStrategy {
  public readonly version: string;
  private readonly config: ScoringConfig;

  constructor(config: ScoringConfig) {
    this.config = ScoringConfigSchema.parse(config);
    this.version = this.config.version;
  }

  /**
   * Main scoring method - processes project features and returns comprehensive score
   */
  score(input: ProjectFeatures): ProjectScore {
    const features = ProjectFeaturesSchema.parse(input);
    
    // Calculate category scores
    const categoryScores = {
      technology: this.scoreTechnology(features),
      team: this.scoreTeam(features),
      traction: this.scoreTraction(features),
      tokenomics: this.scoreTokenomics(features),
      market: this.scoreMarket(features),
      risk: this.scoreRisk(features)
    };

    // Calculate weighted overall score
    const overall = this.calculateWeightedScore(categoryScores);
    
    // Determine confidence level
    const confidence = this.assessConfidence(features);
    
    // Assess risk hazards
    const hazardScores = this.assessRiskHazards(features);
    const hazardPenalty = riskPenalty(hazardScores);
    const riskSummary = getRiskSummary(hazardScores);
    
    // Apply penalties and adjustments (including hazard penalty)
    const adjustedScore = this.applyPenalties(overall, confidence, categoryScores, hazardPenalty);
    
    // Identify risk factors, strengths, and weaknesses
    const riskFactors = this.identifyRiskFactors(features, categoryScores, riskSummary);
    const strengths = this.identifyStrengths(features, categoryScores);
    const weaknesses = this.identifyWeaknesses(features, categoryScores);
    
    // Determine recommendation
    const recommendation = this.getRecommendation(adjustedScore, riskFactors.length);

    return {
      overall: Math.round(adjustedScore),
      confidence,
      categories: categoryScores,
      riskFactors,
      strengths,
      weaknesses,
      recommendation,
      version: this.version,
      // Risk hazard analysis results
      hazardScores,
      riskPenalty: hazardPenalty,
      overallRisk: riskSummary.overallRisk
    };
  }

  private scoreTechnology(features: ProjectFeatures): CategoryScore {
    const rawScore = (
      features.codeQuality * 25 +
      features.innovation * 30 +
      features.smartContracts * 25 +
      features.documentation * 20
    );
    
    return {
      score: Math.min(100, rawScore),
      weight: this.config.weights.technology,
      details: {
        codeQuality: features.codeQuality * 20,
        innovation: features.innovation * 20,
        smartContracts: features.smartContracts * 20,
        documentation: features.documentation * 20
      }
    };
  }

  private scoreTeam(features: ProjectFeatures): CategoryScore {
    const rawScore = (
      features.teamVerification * 30 +
      features.transparency * 30 +
      features.communityEngagement * 20 +
      features.fundingTransparency * 20
    );
    
    return {
      score: Math.min(100, rawScore),
      weight: this.config.weights.team,
      details: {
        teamVerification: features.teamVerification * 20,
        transparency: features.transparency * 20,
        communityEngagement: features.communityEngagement * 20,
        fundingTransparency: features.fundingTransparency * 20
      }
    };
  }

  private scoreTraction(features: ProjectFeatures): CategoryScore {
    const rawScore = (
      features.activeUsers * 25 +
      features.partnerships * 20 +
      features.realWorldAdoption * 25 +
      features.tvlVolume * 15 +
      features.transactionVolume * 15
    );
    
    return {
      score: Math.min(100, rawScore),
      weight: this.config.weights.traction,
      details: {
        activeUsers: features.activeUsers * 20,
        partnerships: features.partnerships * 20,
        realWorldAdoption: features.realWorldAdoption * 20,
        tvlVolume: features.tvlVolume * 20,
        transactionVolume: features.transactionVolume * 20
      }
    };
  }

  private scoreTokenomics(features: ProjectFeatures): CategoryScore {
    const rawScore = (
      features.distributionFairness * 25 +
      (5 - features.inflationMechanisms) * 20 + // Lower inflation = better
      (5 - features.vestingSchedules) * 25 + // Less vesting pressure = better
      features.incentiveAlignment * 25 +
      features.stakingParticipation * 5
    );
    
    return {
      score: Math.min(100, rawScore),
      weight: this.config.weights.tokenomics,
      details: {
        distributionFairness: features.distributionFairness * 20,
        inflationControl: (5 - features.inflationMechanisms) * 20,
        vestingHealth: (5 - features.vestingSchedules) * 20,
        incentiveAlignment: features.incentiveAlignment * 20,
        stakingParticipation: features.stakingParticipation * 20
      }
    };
  }

  private scoreMarket(features: ProjectFeatures): CategoryScore {
    const rawScore = (
      (5 - features.whaleConcentration) * 40 + // Less concentration = better
      features.exchangeFlows * 35 +
      features.m2MoneySupply * 25
    );
    
    return {
      score: Math.min(100, rawScore),
      weight: this.config.weights.market,
      details: {
        concentrationHealth: (5 - features.whaleConcentration) * 20,
        exchangeQuality: features.exchangeFlows * 20,
        macroEnvironment: features.m2MoneySupply * 20
      }
    };
  }

  private scoreRisk(features: ProjectFeatures): CategoryScore {
    const rawScore = (
      features.amlKyc * 25 +
      features.securityHistory * 30 +
      features.regulatoryCompliance * 25 +
      features.governanceProtection * 20
    );
    
    return {
      score: Math.min(100, rawScore),
      weight: this.config.weights.risk,
      details: {
        amlKyc: features.amlKyc * 20,
        securityHistory: features.securityHistory * 20,
        regulatoryCompliance: features.regulatoryCompliance * 20,
        governanceProtection: features.governanceProtection * 20
      }
    };
  }

  private calculateWeightedScore(categories: { [key: string]: CategoryScore }): number {
    let totalScore = 0;
    let totalWeight = 0;

    for (const [key, category] of Object.entries(categories)) {
      totalScore += category.score * category.weight;
      totalWeight += category.weight;
    }

    return totalWeight > 0 ? totalScore / totalWeight : 0;
  }

  private assessConfidence(features: ProjectFeatures): 'High' | 'Medium' | 'Low' | 'VeryLow' {
    const fields = [
      features.codeQuality, features.innovation, features.smartContracts, features.documentation,
      features.teamVerification, features.transparency, features.activeUsers, features.partnerships,
      features.realWorldAdoption, features.securityHistory, features.regulatoryCompliance
    ];

    const nonZeroFields = fields.filter(field => field > 0).length;
    const completionRatio = nonZeroFields / fields.length;

    if (completionRatio >= 0.9) return 'High';
    if (completionRatio >= 0.7) return 'Medium';
    if (completionRatio >= 0.5) return 'Low';
    return 'VeryLow';
  }

  private applyPenalties(
    score: number, 
    confidence: string, 
    categories: { [key: string]: CategoryScore },
    hazardPenalty: number
  ): number {
    let adjustedScore = score;

    // Confidence penalty
    const confidenceMultipliers = { High: 1.0, Medium: 0.95, Low: 0.85, VeryLow: 0.7 };
    adjustedScore *= confidenceMultipliers[confidence as keyof typeof confidenceMultipliers];

    // Legacy risk penalty (for backward compatibility)
    if (categories.risk.score < 40) {
      adjustedScore *= this.config.penalties.riskMultiplier;
    }

    // NEW: Apply convex hazard penalty
    // This is the key innovation - one bad hazard can severely impact score
    if (hazardPenalty < 0) {
      // Convert penalty to multiplier: -100% penalty = 0x multiplier, -36% penalty = 0.64x multiplier
      const hazardMultiplier = 1 + hazardPenalty;
      adjustedScore *= Math.max(0, hazardMultiplier);
    }

    return Math.max(0, Math.min(100, adjustedScore));
  }

  private identifyRiskFactors(
    features: ProjectFeatures, 
    categories: { [key: string]: CategoryScore },
    riskSummary: any
  ): string[] {
    const risks: string[] = [];

    // Legacy risk factors
    if (features.regulatoryCompliance < 3) risks.push('Regulatory compliance concerns');
    if (features.securityHistory < 3) risks.push('Limited security track record');
    if (features.whaleConcentration > this.config.penalties.concentrationThreshold) risks.push('High token concentration');
    if (features.vestingSchedules > 3) risks.push('Significant token unlocks pending');
    if (features.teamVerification < 2) risks.push('Anonymous or unverified team');
    if (categories.tokenomics.score < 40) risks.push('Poor tokenomics structure');

    // NEW: Add hazard-specific risk factors
    if (riskSummary.warnings) {
      risks.push(...riskSummary.warnings);
    }

    return risks;
  }

  private identifyStrengths(features: ProjectFeatures, categories: { [key: string]: CategoryScore }): string[] {
    const strengths: string[] = [];

    if (features.innovation > 4) strengths.push('High innovation score');
    if (features.partnerships > 4) strengths.push('Strong partnership network');
    if (features.activeUsers > 4) strengths.push('Large active user base');
    if (features.securityHistory > 4) strengths.push('Excellent security track record');
    if (features.transparency > 4) strengths.push('High transparency standards');
    if (categories.technology.score > 80) strengths.push('Strong technology foundation');

    return strengths;
  }

  private identifyWeaknesses(features: ProjectFeatures, categories: { [key: string]: CategoryScore }): string[] {
    const weaknesses: string[] = [];

    if (features.codeQuality < 3) weaknesses.push('Code quality concerns');
    if (features.documentation < 3) weaknesses.push('Poor documentation');
    if (features.transactionVolume < 3) weaknesses.push('Low transaction volume');
    if (features.tvlVolume < 3) weaknesses.push('Limited total value locked');
    if (features.communityEngagement < 3) weaknesses.push('Weak community engagement');
    if (categories.market.score < 40) weaknesses.push('Poor market conditions');

    return weaknesses;
  }

  /**
   * NEW: Assess risk hazards from project features
   */
  private assessRiskHazards(features: ProjectFeatures): HazardScores {
    // Map project features to hazard assessment data
    const hazardData = {
      // Liquidity risk data
      dailyVolume: this.estimateVolume(features),
      exchangeCount: this.estimateExchanges(features),
      volatility: this.estimateVolatility(features),
      
      // Unlock risk data
      fdvMcRatio: this.estimateFdvMcRatio(features),
      upcomingUnlocks: this.mapVestingToUnlocks(features.vestingSchedules),
      inflationRate: this.mapInflationMechanisms(features.inflationMechanisms),
      
      // Centralization risk data  
      whaleConcentration: features.whaleConcentration / 5, // Convert to 0-1 scale
      validatorCount: this.estimateValidators(features),
      adminKeyRisk: features.governanceProtection < 3,
      
      // Regulatory risk data
      jurisdictionRisk: this.assessJurisdictionRisk(features),
      complianceScore: features.amlKyc,
      regulatoryPressure: features.regulatoryCompliance < 3,
      
      // Key person risk data
      teamTransparency: features.teamVerification,
      founderDependency: features.teamVerification < 3,
      teamStability: features.transparency,
      keyPersonIssues: features.teamVerification < 2,
      
      // Contract risk data
      auditScore: features.securityHistory,
      contractComplexity: features.smartContracts,
      upgradeability: features.governanceProtection < 4,
      exploitHistory: features.securityHistory < 3,
      technologyMaturity: features.codeQuality
    };

    return assessAllHazards(hazardData);
  }

  // Helper methods for hazard assessment
  private estimateVolume(features: ProjectFeatures): number {
    // Estimate daily volume based on transaction volume and TVL
    const volumeScore = (features.transactionVolume + features.tvlVolume) / 2;
    return volumeScore * 1000000; // Scale to reasonable volume estimate
  }

  private estimateExchanges(features: ProjectFeatures): number {
    // Estimate exchange count based on market liquidity
    return Math.max(1, Math.floor(features.exchangeFlows));
  }

  private estimateVolatility(features: ProjectFeatures): number {
    // Higher volatility for lower market scores
    return Math.max(10, (5 - features.whaleConcentration) * 20);
  }

  private estimateFdvMcRatio(features: ProjectFeatures): number {
    // Higher ratio for projects with poor vesting schedules
    return 1 + (features.vestingSchedules * 2);
  }

  private mapVestingToUnlocks(vestingScore: number): number {
    // Convert vesting score to unlock percentage
    return Math.max(0, (vestingScore - 2) / 3 * 0.3); // 0-30% unlock risk
  }

  private mapInflationMechanisms(inflationScore: number): number {
    // Convert inflation score to annual rate
    return inflationScore / 5 * 2; // 0-200% inflation rate
  }

  private estimateValidators(features: ProjectFeatures): number {
    // Estimate validator count based on network health indicators
    const networkHealth = (features.stakingParticipation + features.governanceProtection) / 2;
    return Math.max(1, networkHealth * 200); // 1-1000 validators
  }

  private assessJurisdictionRisk(features: ProjectFeatures): number {
    // Risk based on regulatory compliance
    return Math.max(0, (5 - features.regulatoryCompliance) / 5);
  }

  private getRecommendation(score: number, riskFactorCount: number): 'Strong Buy' | 'Buy' | 'Hold' | 'Sell' | 'Strong Sell' {
    // Critical or high risk factors override score (hazard analysis takes precedence)
    if (riskFactorCount >= 5) return 'Strong Sell';
    if (riskFactorCount >= 4) return 'Sell';
    if (riskFactorCount >= 3) return 'Hold'; // Downgrade instead of immediate sell

    if (score >= this.config.thresholds.strongBuy) return 'Strong Buy';
    if (score >= this.config.thresholds.buy) return 'Buy';
    if (score >= this.config.thresholds.hold) return 'Hold';
    if (score >= this.config.thresholds.sell) return 'Sell';
    return 'Strong Sell';
  }
}

// Factory function to create scoring engine from config
export async function createScoringEngine(configPath: string): Promise<ScoringEngine> {
  try {
    const fs = await import('fs/promises');
    const configData = await fs.readFile(configPath, 'utf-8');
    const config = JSON.parse(configData);
    return new ScoringEngine(config);
  } catch (error) {
    throw new Error(`Failed to load scoring config from ${configPath}: ${error}`);
  }
}

// Default engine factory
export function createDefaultEngine(): ScoringEngine {
  const defaultConfig: ScoringConfig = {
    version: "v2.1.0",
    weights: {
      technology: 0.20,
      team: 0.15,
      traction: 0.25,
      tokenomics: 0.20,
      market: 0.10,
      risk: 0.10
    },
    penalties: {
      lowConfidence: 0.85,
      riskMultiplier: 0.75,
      concentrationThreshold: 3.5
    },
    thresholds: {
      strongBuy: 80,
      buy: 65,
      hold: 45,
      sell: 30
    }
  };

  return new ScoringEngine(defaultConfig);
}

// NEW: Configuration-driven engine factory
export async function createConfigurableEngine(version: string = 'v2.1'): Promise<ScoringEngine> {
  const { ConfigLoader } = await import('../config/ConfigLoader');
  
  try {
    const fullConfig = await ConfigLoader.loadFullConfig(version);
    const legacyConfig = ConfigLoader.toLegacyScoringConfig(fullConfig);
    
    return new ScoringEngine(legacyConfig);
  } catch (error) {
    console.warn(`Failed to load config ${version}, falling back to default:`, error);
    return createDefaultEngine();
  }
}