import { z } from 'zod';
import type { ScoringConfig } from '../scoring/engine';

// Configuration schemas
export const WeightsConfigSchema = z.object({
  version: z.string(),
  name: z.string(),
  description: z.string(),
  
  weights: z.object({
    technology: z.number().min(0).max(1),
    team: z.number().min(0).max(1),
    traction: z.number().min(0).max(1),
    tokenomics: z.number().min(0).max(1),
    market: z.number().min(0).max(1),
    risk: z.number().min(0).max(1)
  }),
  
  categoryWeights: z.object({
    technology: z.object({
      codeQuality: z.number().min(0).max(1),
      innovation: z.number().min(0).max(1),
      smartContracts: z.number().min(0).max(1),
      documentation: z.number().min(0).max(1)
    }),
    team: z.object({
      teamVerification: z.number().min(0).max(1),
      transparency: z.number().min(0).max(1),
      communityEngagement: z.number().min(0).max(1),
      fundingTransparency: z.number().min(0).max(1)
    }),
    traction: z.object({
      activeUsers: z.number().min(0).max(1),
      partnerships: z.number().min(0).max(1),
      realWorldAdoption: z.number().min(0).max(1),
      tvlVolume: z.number().min(0).max(1),
      transactionVolume: z.number().min(0).max(1)
    }),
    tokenomics: z.object({
      distributionFairness: z.number().min(0).max(1),
      inflationMechanisms: z.number().min(0).max(1),
      vestingSchedules: z.number().min(0).max(1),
      incentiveAlignment: z.number().min(0).max(1)
    }),
    market: z.object({
      whaleConcentration: z.number().min(0).max(1),
      exchangeFlows: z.number().min(0).max(1),
      stakingParticipation: z.number().min(0).max(1)
    }),
    risk: z.object({
      amlKyc: z.number().min(0).max(1),
      securityHistory: z.number().min(0).max(1),
      regulatoryCompliance: z.number().min(0).max(1),
      governanceProtection: z.number().min(0).max(1)
    })
  }),
  
  scaling: z.object({
    technology: z.object({
      baseMultiplier: z.number().min(0),
      maxScore: z.number().min(0)
    }),
    team: z.object({
      baseMultiplier: z.number().min(0),
      maxScore: z.number().min(0)
    }),
    traction: z.object({
      baseMultiplier: z.number().min(0),
      maxScore: z.number().min(0)
    }),
    tokenomics: z.object({
      baseMultiplier: z.number().min(0),
      maxScore: z.number().min(0)
    }),
    market: z.object({
      baseMultiplier: z.number().min(0),
      maxScore: z.number().min(0)
    }),
    risk: z.object({
      baseMultiplier: z.number().min(0),
      maxScore: z.number().min(0)
    })
  })
});

export const ThresholdsConfigSchema = z.object({
  version: z.string(),
  name: z.string(),
  description: z.string(),
  
  recommendations: z.object({
    strongBuy: z.number().min(0).max(100),
    buy: z.number().min(0).max(100),
    hold: z.number().min(0).max(100),
    sell: z.number().min(0).max(100),
    strongSell: z.number().min(0).max(100)
  }),
  
  confidence: z.object({
    high: z.object({
      minCompletionRatio: z.number().min(0).max(1),
      minCriticalFields: z.number().min(0)
    }),
    medium: z.object({
      minCompletionRatio: z.number().min(0).max(1),
      minCriticalFields: z.number().min(0)
    }),
    low: z.object({
      minCompletionRatio: z.number().min(0).max(1),
      minCriticalFields: z.number().min(0)
    }),
    veryLow: z.object({
      minCompletionRatio: z.number().min(0).max(1),
      minCriticalFields: z.number().min(0)
    })
  }),
  
  riskOverrides: z.object({
    criticalRiskFactors: z.number().min(0),
    highRiskFactors: z.number().min(0),
    moderateRiskFactors: z.number().min(0),
    actions: z.object({
      criticalRiskFactors: z.string(),
      highRiskFactors: z.string(),
      moderateRiskFactors: z.string()
    })
  }),
  
  categoryMinimums: z.object({
    technology: z.number().min(0).max(100),
    team: z.number().min(0).max(100),
    traction: z.number().min(0).max(100),
    tokenomics: z.number().min(0).max(100),
    market: z.number().min(0).max(100),
    risk: z.number().min(0).max(100)
  })
});

export const PenaltiesConfigSchema = z.object({
  version: z.string(),
  name: z.string(),
  description: z.string(),
  
  confidence: z.object({
    high: z.number().min(0).max(2),
    medium: z.number().min(0).max(2),
    low: z.number().min(0).max(2),
    veryLow: z.number().min(0).max(2)
  }),
  
  riskMultipliers: z.object({
    lowRisk: z.number().min(0).max(2),
    mediumRisk: z.number().min(0).max(2),
    highRisk: z.number().min(0).max(2),
    criticalRisk: z.number().min(0).max(2)
  }),
  
  concentrationThresholds: z.object({
    whale: z.number().min(0).max(5),
    team: z.number().min(0).max(5),
    earlyInvestor: z.number().min(0).max(5)
  }),
  
  hazardPenalties: z.object({
    enabled: z.boolean(),
    convexFunction: z.string(),
    maxPenalty: z.number().min(0).max(1),
    formula: z.string()
  }),
  
  dataQuality: z.object({
    incompletePenalty: z.number().min(0).max(1),
    minFieldsRequired: z.number().min(0),
    criticalFieldsMissing: z.number().min(0).max(1)
  }),
  
  marketConditions: z.object({
    bearMarket: z.number().min(0).max(2),
    bullMarket: z.number().min(0).max(2),
    volatileMarket: z.number().min(0).max(2),
    stableMarket: z.number().min(0).max(2)
  }),
  
  categorySpecific: z.record(z.record(z.number().min(0).max(1)))
});

export const HazardsConfigSchema = z.object({
  version: z.string(),
  name: z.string(),
  description: z.string(),
  
  hazardWeights: z.object({
    liquidity: z.number().min(0).max(5),
    unlock: z.number().min(0).max(5),
    centralization: z.number().min(0).max(5),
    regulatory: z.number().min(0).max(5),
    keyperson: z.number().min(0).max(5),
    contract: z.number().min(0).max(5)
  }),
  
  penaltyFunction: z.object({
    type: z.string(),
    formula: z.string(),
    alternativeFormula: z.string(),
    maxPenalty: z.number().min(0).max(1)
  }),
  
  hazardThresholds: z.record(z.object({
    critical: z.number().min(0).max(5),
    high: z.number().min(0).max(5),
    medium: z.number().min(0).max(5),
    low: z.number().min(0).max(5),
    minimal: z.number().min(0).max(5)
  })),
  
  assessmentRules: z.record(z.record(z.array(z.number())))
});

// Type definitions
export type WeightsConfig = z.infer<typeof WeightsConfigSchema>;
export type ThresholdsConfig = z.infer<typeof ThresholdsConfigSchema>;
export type PenaltiesConfig = z.infer<typeof PenaltiesConfigSchema>;
export type HazardsConfig = z.infer<typeof HazardsConfigSchema>;

export interface FullScoringConfig {
  weights: WeightsConfig;
  thresholds: ThresholdsConfig;
  penalties: PenaltiesConfig;
  hazards: HazardsConfig;
}

export class ConfigLoader {
  private static configCache = new Map<string, any>();
  
  /**
   * Load configuration from JSON file with caching
   */
  static async loadConfig<T>(
    filePath: string,
    schema: z.ZodSchema<T>,
    useCache: boolean = true
  ): Promise<T> {
    const cacheKey = `${filePath}:${schema}`;
    
    if (useCache && this.configCache.has(cacheKey)) {
      return this.configCache.get(cacheKey);
    }
    
    try {
      const fs = await import('fs/promises');
      const configData = await fs.readFile(filePath, 'utf-8');
      const parsed = JSON.parse(configData);
      const validated = schema.parse(parsed);
      
      if (useCache) {
        this.configCache.set(cacheKey, validated);
      }
      
      return validated;
    } catch (error) {
      throw new Error(`Failed to load config from ${filePath}: ${error}`);
    }
  }
  
  /**
   * Load weights configuration
   */
  static async loadWeights(version: string = 'v2.1'): Promise<WeightsConfig> {
    const filePath = `config/weights-${version}.json`;
    return this.loadConfig(filePath, WeightsConfigSchema);
  }
  
  /**
   * Load thresholds configuration
   */
  static async loadThresholds(version: string = 'v2.1'): Promise<ThresholdsConfig> {
    const filePath = `config/thresholds-${version}.json`;
    return this.loadConfig(filePath, ThresholdsConfigSchema);
  }
  
  /**
   * Load penalties configuration
   */
  static async loadPenalties(version: string = 'v2.1'): Promise<PenaltiesConfig> {
    const filePath = `config/penalties-${version}.json`;
    return this.loadConfig(filePath, PenaltiesConfigSchema);
  }
  
  /**
   * Load hazards configuration
   */
  static async loadHazards(version: string = 'v2.1'): Promise<HazardsConfig> {
    const filePath = `config/hazards-${version}.json`;
    return this.loadConfig(filePath, HazardsConfigSchema);
  }
  
  /**
   * Load complete scoring configuration
   */
  static async loadFullConfig(version: string = 'v2.1'): Promise<FullScoringConfig> {
    const [weights, thresholds, penalties, hazards] = await Promise.all([
      this.loadWeights(version),
      this.loadThresholds(version),
      this.loadPenalties(version),
      this.loadHazards(version)
    ]);
    
    return {
      weights,
      thresholds,
      penalties,
      hazards
    };
  }
  
  /**
   * Convert full config to legacy ScoringConfig format
   */
  static toLegacyScoringConfig(fullConfig: FullScoringConfig): ScoringConfig {
    return {
      version: fullConfig.weights.version,
      weights: fullConfig.weights.weights,
      penalties: {
        lowConfidence: fullConfig.penalties.confidence.low,
        riskMultiplier: fullConfig.penalties.riskMultipliers.highRisk,
        concentrationThreshold: fullConfig.penalties.concentrationThresholds.whale
      },
      thresholds: {
        strongBuy: fullConfig.thresholds.recommendations.strongBuy,
        buy: fullConfig.thresholds.recommendations.buy,
        hold: fullConfig.thresholds.recommendations.hold,
        sell: fullConfig.thresholds.recommendations.sell
      }
    };
  }
  
  /**
   * List available configurations
   */
  static async listConfigurations(): Promise<{
    weights: string[];
    thresholds: string[];
    penalties: string[];
    hazards: string[];
  }> {
    try {
      const fs = await import('fs/promises');
      const files = await fs.readdir('config');
      
      const configs = {
        weights: files.filter(f => f.startsWith('weights-') && f.endsWith('.json')),
        thresholds: files.filter(f => f.startsWith('thresholds-') && f.endsWith('.json')),
        penalties: files.filter(f => f.startsWith('penalties-') && f.endsWith('.json')),
        hazards: files.filter(f => f.startsWith('hazards-') && f.endsWith('.json'))
      };
      
      return configs;
    } catch (error) {
      throw new Error(`Failed to list configurations: ${error}`);
    }
  }
  
  /**
   * Validate configuration compatibility
   */
  static validateCompatibility(config: FullScoringConfig): {
    valid: boolean;
    issues: string[];
    warnings: string[];
  } {
    const issues: string[] = [];
    const warnings: string[] = [];
    
    // Check version consistency
    const versions = [
      config.weights.version,
      config.thresholds.version,
      config.penalties.version,
      config.hazards.version
    ];
    
    const uniqueVersions = new Set(versions);
    if (uniqueVersions.size > 1) {
      warnings.push(`Version mismatch: ${Array.from(uniqueVersions).join(', ')}`);
    }
    
    // Check weight normalization
    const weightSum = Object.values(config.weights.weights).reduce((a, b) => a + b, 0);
    if (Math.abs(weightSum - 1.0) > 0.001) {
      issues.push(`Weights do not sum to 1.0 (sum: ${weightSum})`);
    }
    
    // Check category weight normalization
    for (const [category, weights] of Object.entries(config.weights.categoryWeights)) {
      const categorySum = Object.values(weights).reduce((a, b) => a + b, 0);
      if (Math.abs(categorySum - 1.0) > 0.001) {
        issues.push(`${category} category weights do not sum to 1.0 (sum: ${categorySum})`);
      }
    }
    
    // Check threshold ordering
    const thresholds = config.thresholds.recommendations;
    if (thresholds.strongBuy <= thresholds.buy || 
        thresholds.buy <= thresholds.hold || 
        thresholds.hold <= thresholds.sell) {
      issues.push('Recommendation thresholds are not properly ordered');
    }
    
    return {
      valid: issues.length === 0,
      issues,
      warnings
    };
  }
  
  /**
   * Clear configuration cache
   */
  static clearCache(): void {
    this.configCache.clear();
  }
  
  /**
   * Get configuration info
   */
  static async getConfigInfo(version: string = 'v2.1'): Promise<{
    weights: { name: string; description: string; version: string };
    thresholds: { name: string; description: string; version: string };
    penalties: { name: string; description: string; version: string };
    hazards: { name: string; description: string; version: string };
  }> {
    const fullConfig = await this.loadFullConfig(version);
    
    return {
      weights: {
        name: fullConfig.weights.name,
        description: fullConfig.weights.description,
        version: fullConfig.weights.version
      },
      thresholds: {
        name: fullConfig.thresholds.name,
        description: fullConfig.thresholds.description,
        version: fullConfig.thresholds.version
      },
      penalties: {
        name: fullConfig.penalties.name,
        description: fullConfig.penalties.description,
        version: fullConfig.penalties.version
      },
      hazards: {
        name: fullConfig.hazards.name,
        description: fullConfig.hazards.description,
        version: fullConfig.hazards.version
      }
    };
  }
}