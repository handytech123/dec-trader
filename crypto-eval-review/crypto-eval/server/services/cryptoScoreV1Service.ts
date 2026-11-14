import type { 
  CryptoScoreEvaluation, 
  Meta, 
  Project, 
  MarketData, 
  Tokenomics, 
  GovernanceSecurity, 
  Scoring,
  MarketRegime,
  ConfidenceLevel,
  ProjectCategory
} from "@shared/cryptoscore-schema-v1";
import { 
  getConfidenceMultiplier, 
  determineRiskLevel, 
  getRecommendation 
} from "@shared/cryptoscore-schema-v1";
import type { SelectProjectEvaluation } from "@shared/schema";

export class CryptoScoreV1Service {
  
  /**
   * Transform legacy evaluation data to new v1 schema format
   */
  static transformToV1Schema(
    evaluation: SelectProjectEvaluation,
    marketData?: any,
    coinData?: any
  ): CryptoScoreEvaluation {
    
    // Determine market regime (simplified logic)
    const regime: MarketRegime = marketData?.change_30d_pct > 10 ? "bull" : "bear";
    
    // Calculate confidence based on data completeness
    const confidence = this.calculateConfidence(evaluation);
    
    // Build the v1 schema structure
    const result: CryptoScoreEvaluation = {
      meta: {
        version: "v1.0.0",
        generated_at: new Date().toISOString(),
        regime,
        notes: `Enhanced Framework v4.0 Analysis - ${evaluation.projectName}`,
        confidence
      },
      
      project: {
        symbol: evaluation.tokenSymbol,
        name: evaluation.projectName,
        chain: evaluation.blockchain || "Unknown",
        categories: [this.mapCategory(evaluation.category)],
        links: {}
      },
      
      market_data: {
        price_usd: marketData?.price_usd || 0,
        market_cap_usd: marketData?.market_cap_usd || 0,
        volume_24h_usd: marketData?.volume_24h_usd || 0,
        rank: marketData?.rank || 999,
        circulating_supply: marketData?.circulating_supply,
        fully_diluted_valuation_usd: marketData?.fully_diluted_valuation_usd,
        exchanges: this.buildExchangesList(marketData),
        momentum: {
          change_7d_pct: marketData?.change_7d_pct,
          change_30d_pct: marketData?.change_30d_pct
        }
      },
      
      tokenomics: this.buildTokenomics(evaluation, marketData),
      governance_security: this.buildGovernanceSecurity(evaluation),
      scoring: this.buildScoring(evaluation)
    };
    
    return result;
  }
  
  /**
   * Calculate confidence level based on data completeness
   */
  private static calculateConfidence(evaluation: SelectProjectEvaluation): Meta['confidence'] {
    const fields = [
      'codeQuality', 'innovation', 'smartContracts', 'documentation',
      'teamVerification', 'transparency', 'fundingTransparency',
      'activeUsers', 'partnerships', 'tvlVolume', 'transactionVolume',
      'regulatoryCompliance', 'securityHistory'
    ];
    
    const missingFields: string[] = [];
    let completedFields = 0;
    
    for (const field of fields) {
      const value = evaluation[field as keyof SelectProjectEvaluation];
      if (value === null || value === undefined || value === 0) {
        missingFields.push(field);
      } else {
        completedFields++;
      }
    }
    
    const completionRatio = completedFields / fields.length;
    
    let level: ConfidenceLevel;
    if (completionRatio >= 0.9) level = "High";
    else if (completionRatio >= 0.7) level = "Medium";
    else if (completionRatio >= 0.5) level = "Low";
    else level = "VeryLow";
    
    return {
      level,
      multiplier: getConfidenceMultiplier(level),
      missing_fields: missingFields
    };
  }
  
  /**
   * Map legacy category to new enum
   */
  private static mapCategory(category: string): ProjectCategory {
    const categoryMap: Record<string, ProjectCategory> = {
      'defi': 'DeFi',
      'ai': 'AI',
      'rwa': 'RWA',
      'gaming': 'GameFi',
      'gamefi': 'GameFi',
      'layer2': 'Layer2',
      'l2': 'Layer2',
      'metaverse': 'Metaverse',
      'depin': 'DePIN',
      'meme': 'Memecoins',
      'memecoin': 'Memecoins',
      'privacy': 'Privacy',
      'oracle': 'Oracles',
      'oracles': 'Oracles',
      'infrastructure': 'Infrastructure',
      'dex': 'DEX',
      'lending': 'Lending'
    };
    
    return categoryMap[category.toLowerCase()] || 'DeFi';
  }
  
  /**
   * Build exchanges list from market data
   */
  private static buildExchangesList(marketData?: any) {
    if (!marketData?.exchanges) return [];
    
    // This would be populated from real market data APIs
    return marketData.exchanges.map((exchange: any) => ({
      name: exchange.name,
      type: exchange.type || 'CEX',
      pairs: exchange.pairs || 1,
      quality_tier: this.determineExchangeTier(exchange.name)
    }));
  }
  
  /**
   * Determine exchange quality tier
   */
  private static determineExchangeTier(exchangeName: string): "tier1" | "tier2" | "other" {
    const tier1Exchanges = ['binance', 'coinbase', 'kraken', 'okx', 'kucoin'];
    const tier2Exchanges = ['gate.io', 'huobi', 'bybit', 'bitget'];
    
    const name = exchangeName.toLowerCase();
    if (tier1Exchanges.some(t1 => name.includes(t1))) return 'tier1';
    if (tier2Exchanges.some(t2 => name.includes(t2))) return 'tier2';
    return 'other';
  }
  
  /**
   * Build tokenomics section
   */
  private static buildTokenomics(evaluation: SelectProjectEvaluation, marketData?: any): Tokenomics {
    return {
      supply: {
        total_supply: marketData?.total_supply,
        circulating_supply: marketData?.circulating_supply,
        max_supply: marketData?.max_supply,
        burn_mechanism: false // Would need additional data source
      },
      vesting_unlocks: {
        tokens_unlocking_30d: 0, // Would calculate from vesting data
        avg_price_usd: marketData?.price_usd || 0,
        avg_daily_spot_volume_usd: marketData?.volume_24h_usd || 0
      },
      distribution: {
        team_allocation_pct: 15, // Default estimates - would need real data
        investor_allocation_pct: 20,
        public_allocation_pct: 65
      },
      float_concentration: {
        top10_share_percent: evaluation.whaleConcentration * 10, // Rough mapping
        cex_addresses_excluded: true
      }
    };
  }
  
  /**
   * Build governance and security section
   */
  private static buildGovernanceSecurity(evaluation: SelectProjectEvaluation): GovernanceSecurity {
    return {
      admin_is_multisig: evaluation.governanceProtection > 3,
      multisig_threshold: evaluation.governanceProtection > 3 ? 3 : 1,
      has_timelock: evaluation.governanceProtection > 4,
      upgradable_contracts: evaluation.smartContracts > 3,
      audit: {
        audited: evaluation.securityHistory > 2,
        firms: evaluation.securityHistory > 3 ? ['Multiple Auditors'] : [],
        reports: []
      }
    };
  }
  
  /**
   * Build scoring section with all category details
   */
  private static buildScoring(evaluation: SelectProjectEvaluation): Scoring {
    const categoryScores = {
      technology_innovation: {
        score: evaluation.technologyScore || 0,
        contributors: Math.floor(evaluation.codeQuality * 10), // Rough estimate
        interoperability: evaluation.innovation > 4 ? "High" : "Medium"
      },
      team_transparency: {
        score: evaluation.teamScore || 0,
        team_public: evaluation.teamVerification > 3,
        governance_model: evaluation.governanceProtection > 3 ? "DAO" : "Centralized"
      },
      fundamental_traction: {
        score: evaluation.fundamentalTractionScore || 0,
        active_addresses: evaluation.activeUsers * 1000, // Scale up
        tx_volume_30d: evaluation.transactionVolume * 1000000,
        dau_approx: evaluation.activeUsers * 500
      },
      tokenomics_quality: {
        score: evaluation.tokenomicsScore || 0,
        up_adv_subscore: (5 - evaluation.vestingSchedules) * 20,
        float_concentration_subscore: (5 - evaluation.whaleConcentration) * 20
      },
      market_access_liquidity: {
        score: evaluation.marketQualityScore || 0,
        tier1_exchanges: evaluation.exchangeFlows > 3 ? 3 : 1,
        total_pairs: evaluation.exchangeFlows * 5
      },
      regulatory_risk: {
        score: evaluation.regulatoryCompliance * 20,
        compliance_status: evaluation.regulatoryCompliance > 3 ? "Compliant" : "Pending",
        jurisdiction_risk: evaluation.regulatoryCompliance < 3 ? "High" : "Low"
      }
    };
    
    const overallScore = evaluation.overallScore || 50;
    const riskLevel = determineRiskLevel(overallScore);
    const recommendation = getRecommendation(overallScore, riskLevel);
    
    return {
      overall_score: overallScore,
      risk_level: riskLevel,
      recommendation,
      categories: categoryScores,
      risk_factors: this.identifyRiskFactors(evaluation),
      key_strengths: this.identifyStrengths(evaluation),
      key_weaknesses: this.identifyWeaknesses(evaluation)
    };
  }
  
  /**
   * Identify risk factors based on evaluation scores
   */
  private static identifyRiskFactors(evaluation: SelectProjectEvaluation): string[] {
    const risks: string[] = [];
    
    if (evaluation.regulatoryCompliance < 3) risks.push("Regulatory compliance concerns");
    if (evaluation.securityHistory < 3) risks.push("Limited security track record");
    if (evaluation.whaleConcentration > 3) risks.push("High token concentration");
    if (evaluation.vestingSchedules < 3) risks.push("Significant token unlocks pending");
    if (evaluation.teamVerification < 3) risks.push("Limited team transparency");
    if (evaluation.liquidityRisk) risks.push("Liquidity risk identified");
    
    return risks;
  }
  
  /**
   * Identify key strengths
   */
  private static identifyStrengths(evaluation: SelectProjectEvaluation): string[] {
    const strengths: string[] = [];
    
    if (evaluation.innovation > 4) strengths.push("High innovation score");
    if (evaluation.partnerships > 4) strengths.push("Strong partnership network");
    if (evaluation.activeUsers > 4) strengths.push("Active user base");
    if (evaluation.securityHistory > 4) strengths.push("Excellent security track record");
    if (evaluation.transparency > 4) strengths.push("High transparency");
    
    return strengths;
  }
  
  /**
   * Identify key weaknesses
   */
  private static identifyWeaknesses(evaluation: SelectProjectEvaluation): string[] {
    const weaknesses: string[] = [];
    
    if (evaluation.codeQuality < 3) weaknesses.push("Code quality concerns");
    if (evaluation.documentation < 3) weaknesses.push("Poor documentation");
    if (evaluation.transactionVolume < 3) weaknesses.push("Low transaction volume");
    if (evaluation.tvlVolume < 3) weaknesses.push("Limited TVL");
    if (evaluation.communityEngagement < 3) weaknesses.push("Weak community engagement");
    
    return weaknesses;
  }
}