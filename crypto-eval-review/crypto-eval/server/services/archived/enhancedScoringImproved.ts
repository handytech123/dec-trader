import type { InsertProjectEvaluation } from "@shared/schema";

/**
 * Enhanced Scoring Service V3.0 - Implementing Backtesting Feedback
 * 
 * Key Improvements:
 * 1. Enhanced Tokenomics (42% → 70% target accuracy)
 * 2. Enhanced Risk Model (46% → 65% target accuracy) 
 * 3. Expanded Scoring Range (addressing compression)
 * 4. Category Weight Rebalancing
 * 5. Improved Market Quality Assessment
 */

export class EnhancedScoringImproved {

  /**
   * ENHANCED TOKENOMICS - Major improvement area (was 42% accuracy)
   * Focus: FDV/MC ratios, unlock pressure, distribution fairness
   */
  calculateEnhancedTokenomics(data: InsertProjectEvaluation): number {
    // Supply Dynamics (40% weight) - FDV/MC ratio analysis
    const fdvMcRatio = this.estimateFdvMcRatio(data);
    const supplyScore = Math.max(0, 100 - Math.min(100, 30 * (fdvMcRatio - 1))); // Penalize high FDV/MC
    
    // Unlock Pressure (30% weight) - Critical for price prediction
    const unlockPressure = this.calculateUnlockPressure(data);
    const unlockScore = unlockPressure > 1.5 ? 0 : (100 - Math.min(100, unlockPressure * 60));
    
    // Distribution Quality (20% weight) - Whale concentration penalty
    const distributionScore = Math.max(0, 100 - (data.whaleConcentration - 1) * 25); // Heavy penalty for concentration
    
    // Utility Mechanics (10% weight) - Real demand drivers
    const utilityScore = (
      data.incentiveAlignment * 20 + 
      data.inflationMechanisms * 20 +
      ((data.tvlVolume + data.transactionVolume) / 2) * 10 // Real usage proxy
    );
    
    return Math.round(
      supplyScore * 0.4 +
      unlockScore * 0.3 +
      distributionScore * 0.2 +
      utilityScore * 0.1
    );
  }

  /**
   * ENHANCED RISK MODEL - Major improvement area (was 46% accuracy)
   * Focus: Hard caps, regulatory risks, security issues
   */
  calculateEnhancedRisk(data: InsertProjectEvaluation): { score: number; hardCaps: string[] } {
    const hardCaps: string[] = [];
    let riskPenalty = 0;
    
    // HARD CAP CONDITIONS - Auto-fail dangerous projects
    
    // Critical Unlock Risk
    const unlockPressure = this.calculateUnlockPressure(data);
    if (unlockPressure > 2.0) {
      hardCaps.push("Critical unlock pressure detected");
      return { score: 0, hardCaps }; // Auto-fail
    }
    
    // Security Risk
    if (data.securityHistory < 2 && data.smartContracts > 3) {
      hardCaps.push("Complex smart contracts without proper audits");
      return { score: 10, hardCaps }; // Minimal score
    }
    
    // Extreme Centralization
    if (data.governanceProtection < 2 && data.fundingTransparency < 2) {
      hardCaps.push("Extreme centralization risk");
      return { score: 15, hardCaps };
    }
    
    // GRADUATED RISK PENALTIES
    
    // Unlock pressure penalty
    if (unlockPressure > 1.0) {
      riskPenalty += Math.min(25, (unlockPressure - 1) * 40);
    }
    
    // Security penalty 
    riskPenalty += Math.max(0, (3 - data.securityHistory)) * 8;
    
    // Regulatory penalty
    riskPenalty += Math.max(0, (3 - data.regulatoryCompliance)) * 6;
    
    // Centralization penalty
    riskPenalty += Math.max(0, (3 - data.governanceProtection)) * 5;
    
    // Whale concentration penalty
    if (data.whaleConcentration > 3) {
      riskPenalty += (data.whaleConcentration - 3) * 4;
    }
    
    // Liquidity risk penalty
    if (data.exchangeFlows < 3 && data.transactionVolume < 3) {
      riskPenalty += 10;
    }
    
    const finalRiskScore = Math.max(0, 100 - riskPenalty);
    return { score: finalRiskScore, hardCaps };
  }

  /**
   * EXPANDED TECHNOLOGY SCORING - Addressing score compression
   * Better differentiation between projects
   */
  calculateExpandedTechnology(data: InsertProjectEvaluation): number {
    const baseScore = (
      data.codeQuality * 25 +
      data.innovation * 25 +
      data.smartContracts * 25 +
      data.documentation * 25
    );
    
    // SECTOR NORMALIZATION - Key improvement
    const sectorMultiplier = this.getTechnologySectorMultiplier(data.category);
    
    // EXCELLENCE BONUS - Expand scoring range
    const excellenceBonus = this.calculateExcellenceBonus([
      data.codeQuality,
      data.innovation, 
      data.smartContracts,
      data.documentation
    ]);
    
    return Math.min(100, Math.round((baseScore * sectorMultiplier) + excellenceBonus));
  }

  /**
   * ENHANCED MARKET QUALITY - Major improvement area (was 39% accuracy)
   * Focus: Liquidity depth, trading patterns, market maturity
   */
  calculateEnhancedMarketQuality(data: InsertProjectEvaluation): number {
    // Core Liquidity (50% weight)
    const liquidityScore = (data.exchangeFlows + data.transactionVolume) / 2 * 20;
    
    // Market Depth (30% weight) - TVL as proxy for depth
    const depthScore = data.tvlVolume * 20;
    
    // Stability Metrics (20% weight) - Participation and flows
    const stabilityScore = data.stakingParticipation * 20;
    
    // PROJECT SIZE ADJUSTMENT - Address cohort normalization
    const sizeAdjustment = this.getMarketSizeAdjustment(data);
    
    const rawScore = liquidityScore * 0.5 + depthScore * 0.3 + stabilityScore * 0.2;
    return Math.round(rawScore * sizeAdjustment);
  }

  /**
   * ENHANCED SPECULATIVE TRACTION - Improvement area (was 39% accuracy)
   * Better social sentiment integration
   */
  calculateEnhancedSpeculativeTraction(data: InsertProjectEvaluation): number {
    // Social Engagement (70% weight)
    const socialScore = data.communityEngagement * 20;
    
    // Hype Cycle Correlation (30% weight) - M2 money supply proxy
    const hypeScore = data.m2MoneySupply * 20;
    
    // MOMENTUM BONUS - Reward strong social metrics
    const momentumBonus = data.communityEngagement >= 4 ? 10 : 0;
    
    return Math.min(100, Math.round(socialScore * 0.7 + hypeScore * 0.3 + momentumBonus));
  }

  /**
   * EXPANDED TEAM SCORING - Address score compression
   */
  calculateExpandedTeam(data: InsertProjectEvaluation): number {
    // Regime-aware scoring based on project type
    if (['infrastructure', 'layer2'].includes(data.category)) {
      // Focus on development quality for infrastructure
      return Math.round((
        data.documentation * 30 +
        data.transparency * 25 +
        data.governanceProtection * 25 +
        data.securityHistory * 20
      ));
    } else {
      // Focus on team credentials for other projects
      return Math.round((
        data.teamVerification * 35 +
        data.transparency * 30 +
        data.fundingTransparency * 25 +
        data.communityEngagement * 10
      ));
    }
  }

  /**
   * NEW CATEGORY WEIGHTS - Addressing backtesting feedback
   */
  applyEnhancedWeights(scores: {
    risk: number;
    tokenomics: number;
    technology: number;
    fundamentalTraction: number;
    marketQuality: number;
    speculativeTraction: number;
    team: number;
  }): number {
    return (
      scores.risk * 0.25 +           // Increased from 10%
      scores.tokenomics * 0.20 +     // Increased from 15%
      scores.technology * 0.15 +     // Maintained
      scores.fundamentalTraction * 0.15 + // Maintained  
      scores.marketQuality * 0.10 +  // Reduced from 15%
      scores.speculativeTraction * 0.10 + // Reduced from 15%
      scores.team * 0.05             // Reduced from 15%
    );
  }

  // HELPER METHODS

  private estimateFdvMcRatio(data: InsertProjectEvaluation): number {
    // Estimate based on vesting and distribution
    const vestingFactor = (5 - data.vestingSchedules) / 4;
    const distributionFactor = (5 - data.distributionFairness) / 4;
    return 1 + (vestingFactor + distributionFactor) * 2; // Range 1-5
  }

  private calculateUnlockPressure(data: InsertProjectEvaluation): number {
    const vestingRisk = (5 - data.vestingSchedules) / 4;
    const volumeBuffer = Math.max(0.2, data.transactionVolume / 5);
    return vestingRisk / volumeBuffer;
  }

  private getTechnologySectorMultiplier(category: string): number {
    const multipliers: Record<string, number> = {
      infrastructure: 1.3,  // Higher tech requirements
      layer2: 1.2,
      oracles: 1.1,
      defi: 1.0,           // Baseline
      gamefi: 0.8,
      memecoins: 0.6       // Lower tech requirements
    };
    return multipliers[category] || 1.0;
  }

  private calculateExcellenceBonus(scores: number[]): number {
    const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
    return avgScore >= 4.5 ? 15 : avgScore >= 4.0 ? 10 : 0;
  }

  private getMarketSizeAdjustment(data: InsertProjectEvaluation): number {
    const avgVolume = (data.transactionVolume + data.tvlVolume) / 2;
    return avgVolume >= 4 ? 1.0 : avgVolume >= 3 ? 0.9 : 0.8;
  }
}

export const enhancedScoringImproved = new EnhancedScoringImproved();