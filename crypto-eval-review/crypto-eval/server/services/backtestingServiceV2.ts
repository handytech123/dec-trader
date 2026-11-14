import type { ProjectEvaluation } from "@shared/schema";

interface BacktestingMetrics {
  predictionTarget: string;
  benchmark: string;
  period: string;
  
  // Classification metrics
  precisionAtK: Record<number, number>; // Precision@5, @10, @20
  recallAtK: Record<number, number>;
  aucRoc: number;
  brierScore: number; // Calibration metric
  
  // Portfolio metrics
  portfolioReturns: {
    topK: Record<number, number>; // Returns of top-K baskets
    sharpeRatio: number;
    maxDrawdown: number;
    volatility: number;
    turnover: number;
  };
  
  // Risk-adjusted performance
  informationRatio: number;
  calmarRatio: number;
  sortino: number;
  
  // Transaction costs
  estimatedSlippage: number;
  estimatedFees: number;
  netReturns: number;
}

interface OutperformanceResult {
  projectId: string;
  projectName: string;
  symbol: string;
  
  // Prediction
  predictedScore: number;
  predictedProbability: number;
  predictedRank: number;
  
  // Actual performance
  actualReturn: number;
  benchmarkReturn: number;
  excessReturn: number;
  outperformed: boolean;
  
  // Risk metrics
  volatility: number;
  maxDrawdown: number;
  sharpeRatio: number;
  
  // Attribution
  correctPrediction: boolean;
  predictionError: number;
}

export class BacktestingServiceV2 {
  
  /**
   * Enhanced backtesting with walk-forward validation and transaction costs
   */
  async runEnhancedBacktest(
    evaluations: ProjectEvaluation[],
    period: '90d' | '180d' | '365d' = '90d',
    benchmarkAsset: string = 'BTC'
  ): Promise<BacktestingMetrics> {
    
    // Prepare time-series data with no lookahead bias
    const timeSeriesData = this.prepareTimeSeriesData(evaluations, period);
    
    // Run walk-forward validation
    const results = await this.walkForwardBacktest(timeSeriesData, period, benchmarkAsset);
    
    // Calculate classification metrics
    const classificationMetrics = this.calculateClassificationMetrics(results);
    
    // Calculate portfolio performance metrics
    const portfolioMetrics = await this.calculatePortfolioMetrics(results, period);
    
    // Estimate transaction costs
    const transactionCosts = this.estimateTransactionCosts(results);
    
    return {
      predictionTarget: `Outperform ${benchmarkAsset} by ≥15% over ${period}`,
      benchmark: benchmarkAsset,
      period,
      
      precisionAtK: classificationMetrics.precisionAtK,
      recallAtK: classificationMetrics.recallAtK,
      aucRoc: classificationMetrics.aucRoc,
      brierScore: classificationMetrics.brierScore,
      
      portfolioReturns: portfolioMetrics.returns,
      informationRatio: portfolioMetrics.informationRatio,
      calmarRatio: portfolioMetrics.calmarRatio,
      sortino: portfolioMetrics.sortino,
      
      estimatedSlippage: transactionCosts.slippage,
      estimatedFees: transactionCosts.fees,
      netReturns: portfolioMetrics.returns.topK[10] - transactionCosts.total
    };
  }
  
  /**
   * Prepare time-series data ensuring no lookahead bias
   */
  private prepareTimeSeriesData(
    evaluations: ProjectEvaluation[],
    period: string
  ): Array<{
    evaluationDate: Date;
    predictions: Array<{
      projectId: string;
      score: number;
      probability: number;
    }>;
    actualOutcomes: Array<OutperformanceResult>;
  }> {
    
    // Group evaluations by time windows
    const timeWindows = this.createTimeWindows(evaluations, period);
    
    return timeWindows.map(window => ({
      evaluationDate: window.startDate,
      predictions: window.evaluations.map(eval => ({
        projectId: eval.id,
        score: eval.overallScore,
        probability: this.scoreToProbability(eval.overallScore) // Convert score to probability
      })),
      actualOutcomes: this.simulateActualOutcomes(window.evaluations, period)
    }));
  }
  
  /**
   * Walk-forward backtesting with proper time-series validation
   */
  private async walkForwardBacktest(
    timeSeriesData: Array<any>,
    period: string,
    benchmarkAsset: string
  ): Promise<OutperformanceResult[]> {
    
    const results: OutperformanceResult[] = [];
    
    for (const window of timeSeriesData) {
      // Generate predictions (no lookahead)
      const rankedPredictions = window.predictions
        .sort((a, b) => b.score - a.score)
        .map((pred, index) => ({ ...pred, rank: index + 1 }));
      
      // Get actual outcomes
      const outcomes = window.actualOutcomes;
      
      // Match predictions with outcomes
      rankedPredictions.forEach(pred => {
        const outcome = outcomes.find(o => o.projectId === pred.projectId);
        if (outcome) {
          results.push({
            ...outcome,
            predictedScore: pred.score,
            predictedProbability: pred.probability,
            predictedRank: pred.rank,
            correctPrediction: (pred.probability > 0.5) === outcome.outperformed,
            predictionError: Math.abs(pred.probability - (outcome.outperformed ? 1 : 0))
          });
        }
      });
    }
    
    return results;
  }
  
  /**
   * Calculate classification metrics (Precision@K, Recall@K, AUC-ROC, Brier Score)
   */
  private calculateClassificationMetrics(results: OutperformanceResult[]): {
    precisionAtK: Record<number, number>;
    recallAtK: Record<number, number>;
    aucRoc: number;
    brierScore: number;
  } {
    
    const sortedResults = results.sort((a, b) => b.predictedProbability - a.predictedProbability);
    const totalPositives = results.filter(r => r.outperformed).length;
    
    // Calculate Precision@K and Recall@K
    const kValues = [5, 10, 20, 50];
    const precisionAtK: Record<number, number> = {};
    const recallAtK: Record<number, number> = {};
    
    kValues.forEach(k => {
      const topK = sortedResults.slice(0, Math.min(k, sortedResults.length));
      const truePositives = topK.filter(r => r.outperformed).length;
      
      precisionAtK[k] = topK.length > 0 ? truePositives / topK.length : 0;
      recallAtK[k] = totalPositives > 0 ? truePositives / totalPositives : 0;
    });
    
    // Calculate AUC-ROC
    const aucRoc = this.calculateAUC(results);
    
    // Calculate Brier Score (calibration metric)
    const brierScore = results.reduce((sum, r) => {
      const outcome = r.outperformed ? 1 : 0;
      return sum + Math.pow(r.predictedProbability - outcome, 2);
    }, 0) / results.length;
    
    return {
      precisionAtK,
      recallAtK,
      aucRoc,
      brierScore
    };
  }
  
  /**
   * Calculate portfolio performance metrics with transaction costs
   */
  private async calculatePortfolioMetrics(
    results: OutperformanceResult[],
    period: string
  ): Promise<{
    returns: {
      topK: Record<number, number>;
      sharpeRatio: number;
      maxDrawdown: number;
      volatility: number;
      turnover: number;
    };
    informationRatio: number;
    calmarRatio: number;
    sortino: number;
  }> {
    
    const sortedResults = results.sort((a, b) => b.predictedScore - a.predictedScore);
    
    // Calculate returns for different portfolio sizes
    const kValues = [5, 10, 20, 50];
    const topKReturns: Record<number, number> = {};
    
    kValues.forEach(k => {
      const portfolio = sortedResults.slice(0, Math.min(k, sortedResults.length));
      const avgReturn = portfolio.reduce((sum, r) => sum + r.actualReturn, 0) / portfolio.length;
      topKReturns[k] = avgReturn;
    });
    
    // Use top-10 portfolio for detailed metrics
    const portfolio = sortedResults.slice(0, 10);
    const returns = portfolio.map(r => r.actualReturn);
    const avgReturn = returns.reduce((sum, r) => sum + r, 0) / returns.length;
    
    // Calculate risk metrics
    const volatility = this.calculateVolatility(returns);
    const maxDrawdown = this.calculateMaxDrawdown(returns);
    const sharpeRatio = volatility > 0 ? (avgReturn - 0.05) / volatility : 0; // Assuming 5% risk-free rate
    
    // Calculate downside deviation for Sortino
    const downsideReturns = returns.filter(r => r < 0.05);
    const downsideDeviation = downsideReturns.length > 0 ? 
      Math.sqrt(downsideReturns.reduce((sum, r) => sum + Math.pow(r - 0.05, 2), 0) / downsideReturns.length) : 0;
    const sortino = downsideDeviation > 0 ? (avgReturn - 0.05) / downsideDeviation : 0;
    
    // Information Ratio (vs benchmark)
    const benchmarkReturn = 0.10; // Placeholder benchmark return
    const trackingError = this.calculateTrackingError(returns, benchmarkReturn);
    const informationRatio = trackingError > 0 ? (avgReturn - benchmarkReturn) / trackingError : 0;
    
    // Calmar Ratio
    const calmarRatio = maxDrawdown > 0 ? avgReturn / Math.abs(maxDrawdown) : 0;
    
    // Portfolio turnover (simplified)
    const turnover = 0.25; // Quarterly rebalancing assumption
    
    return {
      returns: {
        topK: topKReturns,
        sharpeRatio,
        maxDrawdown,
        volatility,
        turnover
      },
      informationRatio,
      calmarRatio,
      sortino
    };
  }
  
  /**
   * Estimate transaction costs including slippage and fees
   */
  private estimateTransactionCosts(results: OutperformanceResult[]): {
    slippage: number;
    fees: number;
    total: number;
  } {
    
    const portfolio = results.sort((a, b) => b.predictedScore - a.predictedScore).slice(0, 10);
    
    // Estimate slippage based on market quality scores
    const avgSlippage = portfolio.reduce((sum, r) => {
      // Simplified slippage estimation based on liquidity
      const liquidityScore = 0.7; // Would be derived from market quality data
      const slippage = (1 - liquidityScore) * 0.005; // 0-50bps based on liquidity
      return sum + slippage;
    }, 0) / portfolio.length;
    
    // Trading fees (simplified)
    const tradingFees = 0.001; // 10bps average
    
    // Rebalancing costs
    const rebalancingCost = avgSlippage * 0.25; // Quarterly turnover
    
    const totalCosts = avgSlippage + tradingFees + rebalancingCost;
    
    return {
      slippage: avgSlippage,
      fees: tradingFees + rebalancingCost,
      total: totalCosts
    };
  }
  
  /**
   * Simulate actual project outcomes (in production, would use real historical data)
   */
  private simulateActualOutcomes(
    evaluations: ProjectEvaluation[],
    period: string
  ): OutperformanceResult[] {
    
    return evaluations.map(eval => {
      // Simulate performance based on score with noise
      const baseReturn = (eval.overallScore - 50) / 100 * 0.5; // Scale score to returns
      const noise = (Math.random() - 0.5) * 0.3; // Add noise
      const actualReturn = baseReturn + noise;
      
      const benchmarkReturn = 0.10; // Simplified benchmark
      const excessReturn = actualReturn - benchmarkReturn;
      const outperformed = excessReturn >= 0.15; // 15% outperformance threshold
      
      return {
        projectId: eval.id,
        projectName: eval.projectName,
        symbol: eval.tokenSymbol,
        predictedScore: eval.overallScore,
        predictedProbability: this.scoreToProbability(eval.overallScore),
        predictedRank: 0, // Will be set later
        actualReturn,
        benchmarkReturn,
        excessReturn,
        outperformed,
        volatility: 0.3 + Math.random() * 0.4, // 30-70% volatility
        maxDrawdown: -(0.1 + Math.random() * 0.3), // 10-40% drawdown
        sharpeRatio: actualReturn / (0.3 + Math.random() * 0.2),
        correctPrediction: false, // Will be calculated later
        predictionError: 0 // Will be calculated later
      };
    });
  }
  
  // Utility methods
  private createTimeWindows(evaluations: ProjectEvaluation[], period: string): Array<{
    startDate: Date;
    endDate: Date;
    evaluations: ProjectEvaluation[];
  }> {
    
    const windows = [];
    const sortedEvals = evaluations.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    
    // Create monthly windows
    const startDate = sortedEvals[0]?.createdAt || new Date();
    let currentDate = new Date(startDate);
    
    while (currentDate < new Date()) {
      const endDate = new Date(currentDate);
      endDate.setMonth(endDate.getMonth() + 1);
      
      const windowEvals = sortedEvals.filter(eval => 
        eval.createdAt >= currentDate && eval.createdAt < endDate
      );
      
      if (windowEvals.length > 0) {
        windows.push({
          startDate: new Date(currentDate),
          endDate,
          evaluations: windowEvals
        });
      }
      
      currentDate = endDate;
    }
    
    return windows;
  }
  
  private scoreToProbability(score: number): number {
    // Convert 0-100 score to 0-1 probability using sigmoid
    return 1 / (1 + Math.exp(-(score - 50) / 15));
  }
  
  private calculateAUC(results: OutperformanceResult[]): number {
    const sorted = results.sort((a, b) => b.predictedProbability - a.predictedProbability);
    
    let auc = 0;
    let tpr = 0;
    let fpr = 0;
    
    const positives = results.filter(r => r.outperformed).length;
    const negatives = results.length - positives;
    
    for (const result of sorted) {
      if (result.outperformed) {
        tpr += 1 / positives;
      } else {
        fpr += 1 / negatives;
        auc += tpr / negatives;
      }
    }
    
    return auc;
  }
  
  private calculateVolatility(returns: number[]): number {
    const mean = returns.reduce((sum, r) => sum + r, 0) / returns.length;
    const variance = returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / returns.length;
    return Math.sqrt(variance);
  }
  
  private calculateMaxDrawdown(returns: number[]): number {
    let maxDrawdown = 0;
    let peak = 0;
    let cumulativeReturn = 0;
    
    for (const ret of returns) {
      cumulativeReturn += ret;
      peak = Math.max(peak, cumulativeReturn);
      const drawdown = (cumulativeReturn - peak) / peak;
      maxDrawdown = Math.min(maxDrawdown, drawdown);
    }
    
    return maxDrawdown;
  }
  
  private calculateTrackingError(returns: number[], benchmark: number): number {
    const excessReturns = returns.map(r => r - benchmark);
    return this.calculateVolatility(excessReturns);
  }
}

export const backtestingServiceV2 = new BacktestingServiceV2();