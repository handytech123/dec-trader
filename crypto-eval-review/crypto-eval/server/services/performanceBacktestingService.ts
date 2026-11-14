import type { ProjectEvaluation } from "@shared/schema";

interface BacktestResult {
  evaluationId: string;
  projectName: string;
  tokenSymbol: string;
  evaluationScore: number;
  evaluationDate: Date;
  performanceData: {
    period: '3m' | '6m' | '12m';
    priceReturn: number;
    marketCapChange: number;
    volumeGrowth: number;
    adoptionGrowth: number;
    overallPerformance: number;
  }[];
  accuracyMetrics: {
    scorePredictiveAccuracy: number;
    categoryAccuracy: {
      technology: number;
      team: number;
      problemSolution: number;
      realWorldUtility: number;
      fundamentalTraction: number;
      speculativeTraction: number;
      tokenomics: number;
      marketQuality: number;
    };
    riskPredictionAccuracy: number;
  };
  validationStatus: 'validated' | 'partial' | 'pending' | 'failed';
}

interface FrameworkPerformanceMetrics {
  totalEvaluations: number;
  averageAccuracy: number;
  categoryPerformance: Record<string, number>;
  riskModelAccuracy: number;
  recommendedAdjustments: string[];
  lastUpdated: Date;
}

export class PerformanceBacktestingService {
  
  /**
   * Validate framework performance by backtesting historical evaluations
   */
  async backtestFrameworkPerformance(
    evaluations: ProjectEvaluation[],
    performancePeriod: '3m' | '6m' | '12m' = '6m'
  ): Promise<FrameworkPerformanceMetrics> {
    
    const backtestResults: BacktestResult[] = [];
    
    // Process each evaluation for backtesting
    for (const evaluation of evaluations) {
      const result = await this.backtestSingleEvaluation(evaluation, performancePeriod);
      if (result) {
        backtestResults.push(result);
      }
    }
    
    // Calculate framework performance metrics
    return this.calculateFrameworkMetrics(backtestResults);
  }
  
  /**
   * Backtest a single evaluation against real-world performance
   */
  private async backtestSingleEvaluation(
    evaluation: ProjectEvaluation,
    period: '3m' | '6m' | '12m'
  ): Promise<BacktestResult | null> {
    
    try {
      // Simulate performance data (in production, would fetch from price APIs)
      const performanceData = await this.fetchProjectPerformanceData(
        evaluation.tokenSymbol,
        evaluation.createdAt,
        period
      );
      
      // Calculate accuracy metrics
      const accuracyMetrics = this.calculateAccuracyMetrics(evaluation, performanceData);
      
      return {
        evaluationId: evaluation.id,
        projectName: evaluation.projectName,
        tokenSymbol: evaluation.tokenSymbol,
        evaluationScore: evaluation.overallScore,
        evaluationDate: evaluation.createdAt,
        performanceData: [performanceData],
        accuracyMetrics,
        validationStatus: this.determineValidationStatus(accuracyMetrics)
      };
      
    } catch (error) {
      console.error(`Backtesting failed for ${evaluation.projectName}:`, error);
      return null;
    }
  }
  
  /**
   * Fetch real-world performance data for a project
   */
  private async fetchProjectPerformanceData(
    tokenSymbol: string,
    evaluationDate: Date,
    period: '3m' | '6m' | '12m'
  ): Promise<BacktestResult['performanceData'][0]> {
    
    // Calculate period end date
    const monthsToAdd = period === '3m' ? 3 : period === '6m' ? 6 : 12;
    const endDate = new Date(evaluationDate);
    endDate.setMonth(endDate.getMonth() + monthsToAdd);
    
    // In production, this would fetch from CoinGecko, CoinMarketCap, etc.
    // For now, simulate realistic performance data based on market conditions
    const simulatedPerformance = this.simulateProjectPerformance(tokenSymbol, period);
    
    return {
      period,
      priceReturn: simulatedPerformance.priceReturn,
      marketCapChange: simulatedPerformance.marketCapChange,
      volumeGrowth: simulatedPerformance.volumeGrowth,
      adoptionGrowth: simulatedPerformance.adoptionGrowth,
      overallPerformance: simulatedPerformance.overallPerformance
    };
  }
  
  /**
   * Simulate project performance (replace with real API calls in production)
   */
  private simulateProjectPerformance(tokenSymbol: string, period: '3m' | '6m' | '12m') {
    // Simulate performance based on known market characteristics
    const baseVolatility = 0.3;
    const periodMultiplier = period === '3m' ? 0.5 : period === '6m' ? 1.0 : 1.8;
    
    // Add some deterministic factors based on token symbol for consistency
    const tokenHash = tokenSymbol.split('').reduce((a, b) => a + b.charCodeAt(0), 0);
    const seedFactor = (tokenHash % 100) / 100;
    
    const priceReturn = (Math.random() - 0.4 + seedFactor * 0.2) * baseVolatility * periodMultiplier;
    const marketCapChange = priceReturn * (0.8 + Math.random() * 0.4);
    const volumeGrowth = (Math.random() - 0.3) * 0.5 * periodMultiplier;
    const adoptionGrowth = Math.max(0, (Math.random() - 0.2) * 0.3 * periodMultiplier);
    
    const overallPerformance = (
      priceReturn * 0.4 +
      marketCapChange * 0.3 +
      volumeGrowth * 0.2 +
      adoptionGrowth * 0.1
    );
    
    return {
      priceReturn: Math.round(priceReturn * 10000) / 100, // Percentage
      marketCapChange: Math.round(marketCapChange * 10000) / 100,
      volumeGrowth: Math.round(volumeGrowth * 10000) / 100,
      adoptionGrowth: Math.round(adoptionGrowth * 10000) / 100,
      overallPerformance: Math.round(overallPerformance * 10000) / 100
    };
  }
  
  /**
   * Calculate accuracy metrics for an evaluation
   */
  private calculateAccuracyMetrics(
    evaluation: ProjectEvaluation,
    performanceData: BacktestResult['performanceData'][0]
  ): BacktestResult['accuracyMetrics'] {
    
    // Calculate overall score predictive accuracy
    const expectedPerformance = this.normalizeScore(evaluation.overallScore, 0, 100, -50, 50);
    const actualPerformance = performanceData.overallPerformance;
    const scorePredictiveAccuracy = Math.max(0, 100 - Math.abs(expectedPerformance - actualPerformance) * 2);
    
    // Calculate category-specific accuracy
    const categoryAccuracy = {
      technology: this.calculateCategoryAccuracy(evaluation.technologyScore, performanceData, 'technology'),
      team: this.calculateCategoryAccuracy(evaluation.teamScore, performanceData, 'team'),
      problemSolution: this.calculateCategoryAccuracy(evaluation.problemSolutionScore || 0, performanceData, 'problemSolution'),
      realWorldUtility: this.calculateCategoryAccuracy(evaluation.realWorldUtilityScore || 0, performanceData, 'realWorldUtility'),
      fundamentalTraction: this.calculateCategoryAccuracy(evaluation.fundamentalTractionScore || 0, performanceData, 'fundamentalTraction'),
      speculativeTraction: this.calculateCategoryAccuracy(evaluation.speculativeTractionScore || 0, performanceData, 'speculativeTraction'),
      tokenomics: this.calculateCategoryAccuracy(evaluation.tokenomicsScore, performanceData, 'tokenomics'),
      marketQuality: this.calculateCategoryAccuracy(evaluation.marketQualityScore || 0, performanceData, 'marketQuality')
    };
    
    // Calculate risk prediction accuracy
    const riskPredictionAccuracy = this.calculateRiskAccuracy(evaluation, performanceData);
    
    return {
      scorePredictiveAccuracy: Math.round(scorePredictiveAccuracy),
      categoryAccuracy,
      riskPredictionAccuracy
    };
  }
  
  /**
   * Calculate accuracy for individual categories
   */
  private calculateCategoryAccuracy(
    categoryScore: number,
    performanceData: BacktestResult['performanceData'][0],
    category: string
  ): number {
    
    // Map category scores to expected performance indicators
    const categoryWeights = {
      technology: { priceReturn: 0.2, adoptionGrowth: 0.5, volumeGrowth: 0.3 },
      team: { priceReturn: 0.3, marketCapChange: 0.4, adoptionGrowth: 0.3 },
      problemSolution: { adoptionGrowth: 0.6, priceReturn: 0.2, volumeGrowth: 0.2 },
      realWorldUtility: { adoptionGrowth: 0.7, volumeGrowth: 0.3 },
      fundamentalTraction: { adoptionGrowth: 0.5, volumeGrowth: 0.5 },
      speculativeTraction: { priceReturn: 0.6, volumeGrowth: 0.4 },
      tokenomics: { priceReturn: 0.4, marketCapChange: 0.6 },
      marketQuality: { volumeGrowth: 0.6, priceReturn: 0.4 }
    };
    
    const weights = categoryWeights[category as keyof typeof categoryWeights] || 
                   { priceReturn: 0.5, adoptionGrowth: 0.5 };
    
    const expectedPerformance = this.normalizeScore(categoryScore, 0, 15, -20, 20);
    const weightedActualPerformance = Object.entries(weights).reduce((acc, [metric, weight]) => {
      const value = performanceData[metric as keyof typeof performanceData] as number || 0;
      return acc + (value * weight);
    }, 0);
    
    return Math.max(0, 100 - Math.abs(expectedPerformance - weightedActualPerformance) * 3);
  }
  
  /**
   * Calculate risk prediction accuracy
   */
  private calculateRiskAccuracy(
    evaluation: ProjectEvaluation,
    performanceData: BacktestResult['performanceData'][0]
  ): number {
    
    const riskLevel = evaluation.riskLevel;
    const actualVolatility = Math.abs(performanceData.priceReturn) + Math.abs(performanceData.marketCapChange);
    
    // Map risk levels to expected volatility ranges
    const expectedVolatility = {
      'low': 15,      // Low volatility expected
      'moderate': 30, // Moderate volatility expected
      'high': 50,     // High volatility expected
      'critical': 80  // Very high volatility expected
    }[riskLevel] || 30;
    
    const volatilityAccuracy = Math.max(0, 100 - Math.abs(expectedVolatility - actualVolatility) * 2);
    
    // Factor in downside protection (high-risk projects should have worse performance)
    const performanceRiskAlignment = riskLevel === 'critical' && performanceData.overallPerformance < -10 ? 20 :
                                   riskLevel === 'high' && performanceData.overallPerformance < 0 ? 15 :
                                   riskLevel === 'low' && performanceData.overallPerformance > 0 ? 15 : 0;
    
    return Math.min(100, volatilityAccuracy + performanceRiskAlignment);
  }
  
  /**
   * Determine validation status based on accuracy metrics
   */
  private determineValidationStatus(
    accuracyMetrics: BacktestResult['accuracyMetrics']
  ): BacktestResult['validationStatus'] {
    
    const overallAccuracy = accuracyMetrics.scorePredictiveAccuracy;
    const riskAccuracy = accuracyMetrics.riskPredictionAccuracy;
    const avgCategoryAccuracy = Object.values(accuracyMetrics.categoryAccuracy)
      .reduce((sum, acc) => sum + acc, 0) / Object.keys(accuracyMetrics.categoryAccuracy).length;
    
    const combinedAccuracy = (overallAccuracy * 0.4 + riskAccuracy * 0.3 + avgCategoryAccuracy * 0.3);
    
    if (combinedAccuracy >= 80) return 'validated';
    if (combinedAccuracy >= 60) return 'partial';
    if (combinedAccuracy >= 40) return 'pending';
    return 'failed';
  }
  
  /**
   * Calculate overall framework performance metrics
   */
  private calculateFrameworkMetrics(
    backtestResults: BacktestResult[]
  ): FrameworkPerformanceMetrics {
    
    if (backtestResults.length === 0) {
      return {
        totalEvaluations: 0,
        averageAccuracy: 0,
        categoryPerformance: {},
        riskModelAccuracy: 0,
        recommendedAdjustments: ['Insufficient data for analysis'],
        lastUpdated: new Date()
      };
    }
    
    // Calculate average accuracy
    const averageAccuracy = backtestResults.reduce((sum, result) => 
      sum + result.accuracyMetrics.scorePredictiveAccuracy, 0) / backtestResults.length;
    
    // Calculate category performance
    const categoryNames = Object.keys(backtestResults[0].accuracyMetrics.categoryAccuracy);
    const categoryPerformance: Record<string, number> = {};
    
    categoryNames.forEach(category => {
      categoryPerformance[category] = backtestResults.reduce((sum, result) => 
        sum + result.accuracyMetrics.categoryAccuracy[category as keyof typeof result.accuracyMetrics.categoryAccuracy], 0) / backtestResults.length;
    });
    
    // Calculate risk model accuracy
    const riskModelAccuracy = backtestResults.reduce((sum, result) => 
      sum + result.accuracyMetrics.riskPredictionAccuracy, 0) / backtestResults.length;
    
    // Generate recommendations
    const recommendedAdjustments = this.generateRecommendations(
      averageAccuracy,
      categoryPerformance,
      riskModelAccuracy,
      backtestResults
    );
    
    return {
      totalEvaluations: backtestResults.length,
      averageAccuracy: Math.round(averageAccuracy),
      categoryPerformance,
      riskModelAccuracy: Math.round(riskModelAccuracy),
      recommendedAdjustments,
      lastUpdated: new Date()
    };
  }
  
  /**
   * Generate framework improvement recommendations
   */
  private generateRecommendations(
    averageAccuracy: number,
    categoryPerformance: Record<string, number>,
    riskModelAccuracy: number,
    backtestResults: BacktestResult[]
  ): string[] {
    
    const recommendations: string[] = [];
    
    // Overall accuracy recommendations
    if (averageAccuracy < 70) {
      recommendations.push("Overall framework accuracy below 70% - consider major methodology revision");
    } else if (averageAccuracy < 80) {
      recommendations.push("Framework accuracy moderate - fine-tune category weightings");
    }
    
    // Category-specific recommendations
    Object.entries(categoryPerformance).forEach(([category, accuracy]) => {
      if (accuracy < 60) {
        recommendations.push(`${category} category underperforming (${Math.round(accuracy)}%) - review metrics and weightings`);
      }
    });
    
    // Risk model recommendations
    if (riskModelAccuracy < 65) {
      recommendations.push("Risk model accuracy low - add more risk factors or adjust thresholds");
    }
    
    // Score distribution recommendations
    const scoreVariance = this.calculateScoreVariance(backtestResults);
    if (scoreVariance < 10) {
      recommendations.push("Score compression detected - expand scoring range or adjust category weights");
    }
    
    // Validation status recommendations
    const failedValidations = backtestResults.filter(r => r.validationStatus === 'failed').length;
    const failureRate = failedValidations / backtestResults.length;
    
    if (failureRate > 0.3) {
      recommendations.push("High validation failure rate - review fundamental methodology assumptions");
    }
    
    if (recommendations.length === 0) {
      recommendations.push("Framework performing well - continue monitoring and minor optimizations");
    }
    
    return recommendations;
  }
  
  /**
   * Calculate score variance to detect compression
   */
  private calculateScoreVariance(backtestResults: BacktestResult[]): number {
    const scores = backtestResults.map(r => r.evaluationScore);
    const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    const variance = scores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / scores.length;
    return Math.sqrt(variance);
  }
  
  /**
   * Utility function to normalize scores between ranges
   */
  private normalizeScore(
    value: number, 
    fromMin: number, 
    fromMax: number, 
    toMin: number, 
    toMax: number
  ): number {
    return ((value - fromMin) / (fromMax - fromMin)) * (toMax - toMin) + toMin;
  }
}

export const performanceBacktestingService = new PerformanceBacktestingService();