import type { InsertProjectEvaluation } from "@shared/schema";

/**
 * Advanced Risk Intelligence Service - Framework v4.0 Enhancement
 * 
 * Implements sophisticated risk analysis beyond basic hard caps:
 * - Dynamic correlation analysis
 * - Regulatory intelligence
 * - Market regime detection
 * - Institutional risk factors
 */

export interface AdvancedRiskMetrics {
  correlationRisk: number;
  regulatoryRisk: number;
  liquidityRisk: number;
  concentrationRisk: number;
  regimeRisk: number;
  overallRiskScore: number;
  riskFactors: string[];
  recommendations: string[];
}

export class AdvancedRiskIntelligence {

  /**
   * Calculate comprehensive risk assessment with advanced factors
   */
  calculateAdvancedRisk(
    evaluation: InsertProjectEvaluation,
    portfolioContext?: any[]
  ): AdvancedRiskMetrics {
    
    const riskFactors: string[] = [];
    const recommendations: string[] = [];
    
    // 1. Correlation Risk Analysis
    const correlationRisk = this.calculateCorrelationRisk(evaluation, portfolioContext);
    if (correlationRisk > 70) {
      riskFactors.push("High correlation with existing portfolio positions");
      recommendations.push("Consider diversification across uncorrelated assets");
    }
    
    // 2. Advanced Regulatory Risk
    const regulatoryRisk = this.calculateRegulatoryIntelligence(evaluation);
    if (regulatoryRisk > 60) {
      riskFactors.push("Regulatory uncertainty in key jurisdictions");
      recommendations.push("Monitor regulatory developments closely");
    }
    
    // 3. Liquidity Depth Risk
    const liquidityRisk = this.calculateLiquidityDepthRisk(evaluation);
    if (liquidityRisk > 50) {
      riskFactors.push("Limited market depth for large transactions");
      recommendations.push("Consider position sizing based on liquidity constraints");
    }
    
    // 4. Concentration Risk
    const concentrationRisk = this.calculateConcentrationRisk(evaluation);
    if (concentrationRisk > 80) {
      riskFactors.push("High concentration in single asset or sector");
      recommendations.push("Implement position size limits");
    }
    
    // 5. Market Regime Risk
    const regimeRisk = this.calculateMarketRegimeRisk(evaluation);
    if (regimeRisk > 65) {
      riskFactors.push("Heightened risk in current market regime");
      recommendations.push("Adjust position sizing for market conditions");
    }
    
    // Calculate composite risk score
    const overallRiskScore = Math.round(
      correlationRisk * 0.25 +
      regulatoryRisk * 0.20 +
      liquidityRisk * 0.20 +
      concentrationRisk * 0.20 +
      regimeRisk * 0.15
    );
    
    return {
      correlationRisk,
      regulatoryRisk,
      liquidityRisk,
      concentrationRisk,
      regimeRisk,
      overallRiskScore,
      riskFactors,
      recommendations
    };
  }

  /**
   * Correlation risk with portfolio and sector
   */
  private calculateCorrelationRisk(
    evaluation: InsertProjectEvaluation,
    portfolioContext?: any[]
  ): number {
    
    // Sector concentration penalties
    const sectorRiskMultipliers: Record<string, number> = {
      'defi': 1.2,      // Higher correlation within DeFi
      'layer2': 1.1,    // Ethereum scaling correlation
      'memecoins': 1.5, // Extreme correlation in meme cycles
      'infrastructure': 0.8, // More independent
      'oracles': 0.9    // Specialized niche
    };
    
    const baseSectorRisk = sectorRiskMultipliers[evaluation.category] || 1.0;
    
    // Market cap correlation (smaller caps more correlated)
    const tvlScore = evaluation.tvlVolume || 1;
    const marketCapRisk = tvlScore < 3 ? 1.3 : tvlScore < 4 ? 1.1 : 1.0;
    
    // Geographic/regulatory correlation
    const regulatoryCorrelation = evaluation.regulatoryCompliance < 3 ? 1.2 : 1.0;
    
    const correlationScore = Math.min(100, 
      50 * baseSectorRisk * marketCapRisk * regulatoryCorrelation
    );
    
    return Math.round(correlationScore);
  }

  /**
   * Advanced regulatory intelligence scoring
   */
  private calculateRegulatoryIntelligence(evaluation: InsertProjectEvaluation): number {
    
    let regulatoryRisk = 0;
    
    // Base regulatory compliance
    const complianceGap = Math.max(0, 4 - evaluation.regulatoryCompliance);
    regulatoryRisk += complianceGap * 15;
    
    // AML/KYC implementation
    const amlGap = Math.max(0, 4 - evaluation.amlKyc);
    regulatoryRisk += amlGap * 10;
    
    // Governance protection
    const governanceGap = Math.max(0, 4 - evaluation.governanceProtection);
    regulatoryRisk += governanceGap * 12;
    
    // Category-specific regulatory risks
    const categoryRiskPremium: Record<string, number> = {
      'defi': 20,       // DeFi facing increasing regulation
      'privacy': 25,    // Privacy coins under scrutiny
      'memecoins': 15,  // Potential securities classification
      'infrastructure': 5, // Generally more accepted
      'oracles': 8      // Utility infrastructure
    };
    
    regulatoryRisk += categoryRiskPremium[evaluation.category] || 10;
    
    return Math.min(100, Math.round(regulatoryRisk));
  }

  /**
   * Liquidity depth and market structure risk
   */
  private calculateLiquidityDepthRisk(evaluation: InsertProjectEvaluation): number {
    
    // Exchange flow quality
    const exchangeQuality = evaluation.exchangeFlows || 1;
    const exchangeRisk = Math.max(0, (4 - exchangeQuality) * 15);
    
    // Transaction volume sustainability
    const volumeScore = evaluation.transactionVolume || 1;
    const volumeRisk = Math.max(0, (4 - volumeScore) * 12);
    
    // Market depth proxy (TVL as indicator)
    const tvlScore = evaluation.tvlVolume || 1;
    const depthRisk = Math.max(0, (4 - tvlScore) * 10);
    
    // Staking participation (locked supply)
    const stakingScore = evaluation.stakingParticipation || 1;
    const liquidityLockRisk = stakingScore > 4 ? 8 : 0; // High staking can reduce liquidity
    
    const totalLiquidityRisk = exchangeRisk + volumeRisk + depthRisk + liquidityLockRisk;
    
    return Math.min(100, Math.round(totalLiquidityRisk));
  }

  /**
   * Position concentration and sizing risk
   */
  private calculateConcentrationRisk(evaluation: InsertProjectEvaluation): number {
    
    // Whale concentration risk
    const whaleConcentration = evaluation.whaleConcentration || 1;
    const whaleRisk = whaleConcentration > 3 ? (whaleConcentration - 3) * 20 : 0;
    
    // Distribution fairness
    const distributionGap = Math.max(0, 4 - evaluation.distributionFairness);
    const distributionRisk = distributionGap * 15;
    
    // Founder/team concentration
    const teamTransparency = evaluation.transparency || 1;
    const teamRisk = teamTransparency < 3 ? (3 - teamTransparency) * 12 : 0;
    
    // Funding concentration
    const fundingTransparency = evaluation.fundingTransparency || 1;
    const fundingRisk = fundingTransparency < 3 ? (3 - fundingTransparency) * 10 : 0;
    
    const totalConcentrationRisk = whaleRisk + distributionRisk + teamRisk + fundingRisk;
    
    return Math.min(100, Math.round(totalConcentrationRisk));
  }

  /**
   * Market regime detection and risk adjustment
   */
  private calculateMarketRegimeRisk(evaluation: InsertProjectEvaluation): number {
    
    // Use M2 money supply as macro regime indicator
    const m2Level = evaluation.m2MoneySupply || 3;
    
    let regimeRisk = 0;
    
    // High liquidity environment (M2 > 4) - bubble risk
    if (m2Level > 4) {
      regimeRisk += 25; // Bubble formation risk
      
      // Speculative assets more at risk in high liquidity
      if (['memecoins', 'gamefi', 'metaverse'].includes(evaluation.category)) {
        regimeRisk += 15;
      }
    }
    
    // Low liquidity environment (M2 < 2) - liquidation risk
    if (m2Level < 2) {
      regimeRisk += 30; // Credit tightening risk
      
      // Leverage-sensitive categories more at risk
      if (['defi'].includes(evaluation.category)) {
        regimeRisk += 20;
      }
    }
    
    // Community engagement as sentiment indicator
    const communityEngagement = evaluation.communityEngagement || 1;
    if (communityEngagement < 2) {
      regimeRisk += 15; // Low engagement = market stress
    }
    
    return Math.min(100, Math.round(regimeRisk));
  }

  /**
   * Portfolio-level risk analysis
   */
  calculatePortfolioRisk(evaluations: InsertProjectEvaluation[]): {
    portfolioRisk: number;
    diversificationScore: number;
    riskContributions: Array<{
      project: string;
      riskContribution: number;
    }>;
    recommendations: string[];
  } {
    
    if (evaluations.length === 0) {
      return {
        portfolioRisk: 0,
        diversificationScore: 0,
        riskContributions: [],
        recommendations: []
      };
    }
    
    // Calculate individual risks
    const risks = evaluations.map(evaluation => ({
      project: evaluation.projectName,
      risk: this.calculateAdvancedRisk(evaluation, evaluations)
    }));
    
    // Sector diversification
    const sectors = evaluations.map(e => e.category);
    const uniqueSectors = new Set(sectors);
    const diversificationScore = Math.min(100, (uniqueSectors.size / sectors.length) * 100);
    
    // Weighted portfolio risk
    const portfolioRisk = risks.reduce((sum, r) => sum + r.risk.overallRiskScore, 0) / risks.length;
    
    // Risk contributions
    const riskContributions = risks.map(r => ({
      project: r.project,
      riskContribution: r.risk.overallRiskScore
    })).sort((a, b) => b.riskContribution - a.riskContribution);
    
    const recommendations = [];
    if (diversificationScore < 50) {
      recommendations.push("Increase sector diversification");
    }
    if (portfolioRisk > 70) {
      recommendations.push("Reduce overall portfolio risk exposure");
    }
    if (riskContributions[0]?.riskContribution > 80) {
      recommendations.push(`Consider reducing exposure to ${riskContributions[0].project}`);
    }
    
    return {
      portfolioRisk: Math.round(portfolioRisk),
      diversificationScore: Math.round(diversificationScore),
      riskContributions,
      recommendations
    };
  }
}

export const advancedRiskIntelligence = new AdvancedRiskIntelligence();