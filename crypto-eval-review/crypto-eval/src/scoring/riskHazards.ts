/**
 * Risk Hazard Assessment System
 * 
 * Identifies and scores specific risk factors that can severely impact crypto projects.
 * Uses convex penalty functions to ensure that high-risk factors dramatically reduce scores.
 */

export type Hazard = 'liquidity' | 'unlock' | 'centralization' | 'regulatory' | 'keyperson' | 'contract';

export type HazardScores = Record<Hazard, number>; // 0-5 scale

export interface HazardDefinitions {
  liquidity: {
    name: 'Liquidity Risk';
    description: 'Low trading volume, thin order books, poor market depth';
    indicators: string[];
  };
  unlock: {
    name: 'Token Unlock Risk';
    description: 'Large token unlocks, poor vesting schedules, supply inflation';
    indicators: string[];
  };
  centralization: {
    name: 'Centralization Risk';
    description: 'Whale concentration, few validators, centralized control';
    indicators: string[];
  };
  regulatory: {
    name: 'Regulatory Risk';
    description: 'Legal uncertainty, compliance issues, regulatory pressure';
    indicators: string[];
  };
  keyperson: {
    name: 'Key Person Risk';
    description: 'Dependence on few individuals, team instability, founder risk';
    indicators: string[];
  };
  contract: {
    name: 'Smart Contract Risk';
    description: 'Unaudited code, complex contracts, upgrade risks, bugs';
    indicators: string[];
  };
}

export const HAZARD_DEFINITIONS: HazardDefinitions = {
  liquidity: {
    name: 'Liquidity Risk',
    description: 'Low trading volume, thin order books, poor market depth',
    indicators: [
      'Daily volume < $100K',
      'Bid-ask spread > 5%',
      'Less than 3 major exchanges',
      'Order book depth < $50K at 2%',
      'High price volatility (>20% daily)'
    ]
  },
  unlock: {
    name: 'Token Unlock Risk', 
    description: 'Large token unlocks, poor vesting schedules, supply inflation',
    indicators: [
      'Major unlock events (>10% supply)',
      'Team/VC tokens unlock soon',
      'High inflation rate (>50% annually)',
      'Poor vesting schedule design',
      'FDV/MC ratio > 10x'
    ]
  },
  centralization: {
    name: 'Centralization Risk',
    description: 'Whale concentration, few validators, centralized control',
    indicators: [
      'Top 10 holders own >50%',
      'Single entity controls >33%',
      'Few active validators (<100)',
      'Centralized infrastructure dependency',
      'Admin keys with unlimited power'
    ]
  },
  regulatory: {
    name: 'Regulatory Risk',
    description: 'Legal uncertainty, compliance issues, regulatory pressure',
    indicators: [
      'Operating in restricted jurisdictions',
      'Unclear legal status',
      'Privacy coin characteristics',
      'No KYC/AML compliance',
      'Under regulatory investigation'
    ]
  },
  keyperson: {
    name: 'Key Person Risk',
    description: 'Dependence on few individuals, team instability, founder risk',
    indicators: [
      'Anonymous team',
      'Single founder dependency',
      'High team turnover',
      'Key developers leaving',
      'Founder legal issues'
    ]
  },
  contract: {
    name: 'Smart Contract Risk',
    description: 'Unaudited code, complex contracts, upgrade risks, bugs',
    indicators: [
      'No security audits',
      'Complex contract logic',
      'Upgradeable contracts',
      'Recent exploit history',
      'Unproven technology stack'
    ]
  }
};

/**
 * Calculate convex penalty from hazard scores
 * 
 * Uses the worst hazard score to apply a convex penalty.
 * This ensures that one severe risk factor heavily impacts the overall score.
 * 
 * Penalty function: -(worst_hazard^2) / 25
 * - Score 0: No penalty (0%)
 * - Score 1: -4% penalty  
 * - Score 2: -16% penalty
 * - Score 3: -36% penalty
 * - Score 4: -64% penalty
 * - Score 5: -100% penalty (project fails)
 */
export function riskPenalty(hazardScores: HazardScores): number {
  const scores = Object.values(hazardScores);
  const worstHazard = Math.max(...scores);
  
  // Convex penalty: worst hazard dominates
  const penalty = -(worstHazard ** 2) / 25;
  
  return penalty;
}

/**
 * Calculate weighted risk penalty considering multiple hazards
 * 
 * Alternative penalty function that considers all hazards but still
 * emphasizes the worst ones through exponential weighting.
 */
export function weightedRiskPenalty(hazardScores: HazardScores): number {
  const scores = Object.values(hazardScores);
  
  // Exponential weighting: higher scores get much more weight
  const weightedSum = scores.reduce((sum, score) => {
    return sum + (score ** 2);
  }, 0);
  
  const maxPossibleSum = scores.length * (5 ** 2); // All hazards at max (5)
  const normalizedRisk = weightedSum / maxPossibleSum;
  
  // Apply penalty: 0 to -80% based on overall risk
  return -normalizedRisk * 0.8;
}

/**
 * Assess specific hazard based on project data
 */
export function assessLiquidityRisk(data: {
  dailyVolume?: number;
  bidAskSpread?: number;
  exchangeCount?: number;
  orderBookDepth?: number;
  volatility?: number;
}): number {
  let score = 0;
  
  // Volume risk
  if (data.dailyVolume !== undefined) {
    if (data.dailyVolume < 10000) score += 2;
    else if (data.dailyVolume < 100000) score += 1;
  }
  
  // Spread risk
  if (data.bidAskSpread !== undefined) {
    if (data.bidAskSpread > 0.1) score += 2; // >10%
    else if (data.bidAskSpread > 0.05) score += 1; // >5%
  }
  
  // Exchange diversity
  if (data.exchangeCount !== undefined) {
    if (data.exchangeCount < 2) score += 2;
    else if (data.exchangeCount < 5) score += 1;
  }
  
  return Math.min(5, score);
}

export function assessUnlockRisk(data: {
  fdvMcRatio?: number;
  upcomingUnlocks?: number;
  inflationRate?: number;
  vestingQuality?: number;
}): number {
  let score = 0;
  
  // FDV/MC ratio risk
  if (data.fdvMcRatio !== undefined) {
    if (data.fdvMcRatio > 20) score += 2;
    else if (data.fdvMcRatio > 10) score += 1;
  }
  
  // Upcoming unlock percentage
  if (data.upcomingUnlocks !== undefined) {
    if (data.upcomingUnlocks > 0.2) score += 2; // >20%
    else if (data.upcomingUnlocks > 0.1) score += 1; // >10%
  }
  
  // Inflation rate
  if (data.inflationRate !== undefined) {
    if (data.inflationRate > 1.0) score += 2; // >100%
    else if (data.inflationRate > 0.5) score += 1; // >50%
  }
  
  return Math.min(5, score);
}

export function assessCentralizationRisk(data: {
  whaleConcentration?: number;
  validatorCount?: number;
  giniCoefficient?: number;
  adminKeyRisk?: boolean;
}): number {
  let score = 0;
  
  // Whale concentration
  if (data.whaleConcentration !== undefined) {
    if (data.whaleConcentration > 0.7) score += 2; // >70%
    else if (data.whaleConcentration > 0.5) score += 1; // >50%
  }
  
  // Validator diversity
  if (data.validatorCount !== undefined) {
    if (data.validatorCount < 50) score += 2;
    else if (data.validatorCount < 100) score += 1;
  }
  
  // Admin key risk
  if (data.adminKeyRisk) {
    score += 1;
  }
  
  return Math.min(5, score);
}

export function assessRegulatoryRisk(data: {
  jurisdictionRisk?: number;
  complianceScore?: number;
  privacyFeatures?: boolean;
  regulatoryPressure?: boolean;
}): number {
  let score = 0;
  
  // Jurisdiction risk
  if (data.jurisdictionRisk !== undefined) {
    score += Math.floor(data.jurisdictionRisk * 2); // 0-5 scale
  }
  
  // Compliance
  if (data.complianceScore !== undefined) {
    if (data.complianceScore < 2) score += 2;
    else if (data.complianceScore < 3) score += 1;
  }
  
  // Privacy features (can attract regulatory attention)
  if (data.privacyFeatures) {
    score += 1;
  }
  
  // Active regulatory pressure
  if (data.regulatoryPressure) {
    score += 2;
  }
  
  return Math.min(5, score);
}

export function assessKeyPersonRisk(data: {
  teamTransparency?: number;
  founderDependency?: boolean;
  teamStability?: number;
  keyPersonIssues?: boolean;
}): number {
  let score = 0;
  
  // Team transparency
  if (data.teamTransparency !== undefined) {
    if (data.teamTransparency < 2) score += 2; // Anonymous
    else if (data.teamTransparency < 3) score += 1; // Partial
  }
  
  // Founder dependency
  if (data.founderDependency) {
    score += 1;
  }
  
  // Team stability
  if (data.teamStability !== undefined) {
    if (data.teamStability < 2) score += 2; // High turnover
    else if (data.teamStability < 3) score += 1; // Some turnover
  }
  
  // Key person issues
  if (data.keyPersonIssues) {
    score += 2;
  }
  
  return Math.min(5, score);
}

export function assessContractRisk(data: {
  auditScore?: number;
  contractComplexity?: number;
  upgradeability?: boolean;
  exploitHistory?: boolean;
  technologyMaturity?: number;
}): number {
  let score = 0;
  
  // Audit coverage
  if (data.auditScore !== undefined) {
    if (data.auditScore < 2) score += 2; // No audits
    else if (data.auditScore < 3) score += 1; // Limited audits
  }
  
  // Contract complexity
  if (data.contractComplexity !== undefined) {
    if (data.contractComplexity > 4) score += 1; // Very complex
  }
  
  // Upgradeability risk
  if (data.upgradeability) {
    score += 1;
  }
  
  // Exploit history
  if (data.exploitHistory) {
    score += 2;
  }
  
  // Technology maturity
  if (data.technologyMaturity !== undefined) {
    if (data.technologyMaturity < 2) score += 1; // Experimental
  }
  
  return Math.min(5, score);
}

/**
 * Comprehensive risk assessment from project data
 */
export function assessAllHazards(projectData: {
  // Liquidity data
  dailyVolume?: number;
  bidAskSpread?: number;
  exchangeCount?: number;
  orderBookDepth?: number;
  volatility?: number;
  
  // Unlock data
  fdvMcRatio?: number;
  upcomingUnlocks?: number;
  inflationRate?: number;
  vestingQuality?: number;
  
  // Centralization data
  whaleConcentration?: number;
  validatorCount?: number;
  giniCoefficient?: number;
  adminKeyRisk?: boolean;
  
  // Regulatory data
  jurisdictionRisk?: number;
  complianceScore?: number;
  privacyFeatures?: boolean;
  regulatoryPressure?: boolean;
  
  // Key person data
  teamTransparency?: number;
  founderDependency?: boolean;
  teamStability?: number;
  keyPersonIssues?: boolean;
  
  // Contract data
  auditScore?: number;
  contractComplexity?: number;
  upgradeability?: boolean;
  exploitHistory?: boolean;
  technologyMaturity?: number;
}): HazardScores {
  return {
    liquidity: assessLiquidityRisk(projectData),
    unlock: assessUnlockRisk(projectData),
    centralization: assessCentralizationRisk(projectData),
    regulatory: assessRegulatoryRisk(projectData),
    keyperson: assessKeyPersonRisk(projectData),
    contract: assessContractRisk(projectData)
  };
}

/**
 * Get risk assessment summary with explanations
 */
export function getRiskSummary(hazardScores: HazardScores): {
  overallRisk: 'Low' | 'Medium' | 'High' | 'Critical';
  worstHazard: Hazard;
  worstScore: number;
  penalty: number;
  warnings: string[];
  recommendations: string[];
} {
  const scores = Object.entries(hazardScores);
  const [worstHazard, worstScore] = scores.reduce((worst, [hazard, score]) => 
    score > worst[1] ? [hazard as Hazard, score] : worst
  , ['liquidity', 0] as [Hazard, number]);
  
  const penalty = riskPenalty(hazardScores);
  
  let overallRisk: 'Low' | 'Medium' | 'High' | 'Critical';
  if (worstScore <= 1) overallRisk = 'Low';
  else if (worstScore <= 2) overallRisk = 'Medium';
  else if (worstScore <= 4) overallRisk = 'High';
  else overallRisk = 'Critical';
  
  const warnings: string[] = [];
  const recommendations: string[] = [];
  
  // Generate warnings and recommendations based on hazards
  scores.forEach(([hazard, score]) => {
    if (score >= 4) {
      warnings.push(`Critical ${HAZARD_DEFINITIONS[hazard as Hazard].name}: ${HAZARD_DEFINITIONS[hazard as Hazard].description}`);
      recommendations.push(`Immediate attention required for ${hazard} risk mitigation`);
    } else if (score >= 3) {
      warnings.push(`High ${HAZARD_DEFINITIONS[hazard as Hazard].name}: Monitor closely`);
      recommendations.push(`Develop mitigation strategy for ${hazard} risk`);
    }
  });
  
  return {
    overallRisk,
    worstHazard,
    worstScore,
    penalty,
    warnings,
    recommendations
  };
}