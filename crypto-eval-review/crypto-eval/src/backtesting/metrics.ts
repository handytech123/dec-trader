import type { PredictionResult } from './runner';

export interface BacktestMetrics {
  // Accuracy metrics
  accuracy: number; // % of correct predictions
  precision: number; // TP / (TP + FP)
  recall: number; // TP / (TP + FN)
  f1Score: number; // 2 * (precision * recall) / (precision + recall)
  
  // Financial metrics
  totalReturn: number; // Total portfolio return %
  annualizedReturn: number; // Annualized return %
  sharpeRatio: number; // Risk-adjusted return
  sortinoRatio: number; // Downside risk-adjusted return
  maxDrawdown: number; // Maximum peak-to-trough decline %
  volatility: number; // Return volatility
  
  // Win/Loss metrics
  winRate: number; // % of profitable predictions
  avgWin: number; // Average winning trade %
  avgLoss: number; // Average losing trade %
  profitFactor: number; // Gross profit / Gross loss
  
  // Risk metrics
  valueAtRisk95: number; // 5th percentile of returns
  conditionalVaR95: number; // Expected shortfall at 5%
  calmarRatio: number; // Annual return / Max drawdown
  
  // Distribution metrics
  skewness: number; // Return distribution skewness
  kurtosis: number; // Return distribution kurtosis
  
  // Confidence metrics
  highConfidenceAccuracy: number; // Accuracy for high confidence predictions
  lowConfidenceAccuracy: number; // Accuracy for low confidence predictions
  
  // Category performance
  categoryBreakdown: CategoryMetrics[];
}

export interface CategoryMetrics {
  category: string;
  count: number;
  accuracy: number;
  avgReturn: number;
  winRate: number;
  sharpeRatio: number;
}

export class MetricsCalculator {
  
  /**
   * Calculate comprehensive backtest metrics
   */
  static calculate(predictions: PredictionResult[], targetMetric: string = 'priceChange90d'): BacktestMetrics {
    if (predictions.length === 0) {
      throw new Error('No predictions provided for metrics calculation');
    }
    
    const returns = predictions.map(p => 
      p.actualOutcomes[targetMetric as keyof typeof p.actualOutcomes] as number
    );
    
    const correctPredictions = predictions.filter(p => p.correct);
    const accuracy = correctPredictions.length / predictions.length;
    
    // Calculate confusion matrix metrics
    const truePositives = predictions.filter(p => p.correct && p.predictedScore >= 60).length;
    const falsePositives = predictions.filter(p => !p.correct && p.predictedScore >= 60).length;
    const trueNegatives = predictions.filter(p => p.correct && p.predictedScore < 60).length;
    const falseNegatives = predictions.filter(p => !p.correct && p.predictedScore < 60).length;
    
    const precision = truePositives / (truePositives + falsePositives) || 0;
    const recall = truePositives / (truePositives + falseNegatives) || 0;
    const f1Score = precision + recall > 0 ? 2 * (precision * recall) / (precision + recall) : 0;
    
    // Financial metrics
    const totalReturn = this.sum(returns);
    const avgReturn = this.mean(returns);
    const volatility = this.standardDeviation(returns);
    const sharpeRatio = volatility > 0 ? avgReturn / volatility : 0;
    
    // Downside metrics
    const downsideReturns = returns.filter(r => r < 0);
    const downsideVolatility = downsideReturns.length > 0 ? this.standardDeviation(downsideReturns) : 0;
    const sortinoRatio = downsideVolatility > 0 ? avgReturn / downsideVolatility : 0;
    
    // Drawdown calculation
    const cumulativeReturns = this.calculateCumulativeReturns(returns);
    const maxDrawdown = this.calculateMaxDrawdown(cumulativeReturns);
    
    // Win/Loss metrics
    const winners = returns.filter(r => r > 0);
    const losers = returns.filter(r => r < 0);
    const winRate = winners.length / returns.length;
    const avgWin = winners.length > 0 ? this.mean(winners) : 0;
    const avgLoss = losers.length > 0 ? Math.abs(this.mean(losers)) : 0;
    const grossProfit = this.sum(winners);
    const grossLoss = Math.abs(this.sum(losers));
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : 0;
    
    // Risk metrics
    const sortedReturns = [...returns].sort((a, b) => a - b);
    const valueAtRisk95 = sortedReturns[Math.floor(sortedReturns.length * 0.05)] || 0;
    const conditionalVaR95 = this.mean(sortedReturns.slice(0, Math.floor(sortedReturns.length * 0.05))) || 0;
    const calmarRatio = maxDrawdown !== 0 ? (avgReturn * 252) / Math.abs(maxDrawdown) : 0; // Assuming daily returns
    
    // Distribution metrics
    const skewness = this.calculateSkewness(returns);
    const kurtosis = this.calculateKurtosis(returns);
    
    // Confidence metrics
    const highConfidencePredictions = predictions.filter(p => p.confidence === 'High');
    const lowConfidencePredictions = predictions.filter(p => p.confidence === 'Low' || p.confidence === 'VeryLow');
    const highConfidenceAccuracy = highConfidencePredictions.length > 0 ? 
      highConfidencePredictions.filter(p => p.correct).length / highConfidencePredictions.length : 0;
    const lowConfidenceAccuracy = lowConfidencePredictions.length > 0 ? 
      lowConfidencePredictions.filter(p => p.correct).length / lowConfidencePredictions.length : 0;
    
    // Category breakdown
    const categoryBreakdown = this.calculateCategoryBreakdown(predictions, targetMetric);
    
    return {
      accuracy,
      precision,
      recall,
      f1Score,
      totalReturn,
      annualizedReturn: avgReturn * 252, // Assuming daily returns
      sharpeRatio,
      sortinoRatio,
      maxDrawdown,
      volatility,
      winRate,
      avgWin,
      avgLoss,
      profitFactor,
      valueAtRisk95,
      conditionalVaR95,
      calmarRatio,
      skewness,
      kurtosis,
      highConfidenceAccuracy,
      lowConfidenceAccuracy,
      categoryBreakdown
    };
  }
  
  /**
   * Calculate category-specific metrics
   */
  private static calculateCategoryBreakdown(
    predictions: PredictionResult[], 
    targetMetric: string
  ): CategoryMetrics[] {
    const categories = [...new Set(predictions.map(p => p.category))];
    
    return categories.map(category => {
      const categoryPredictions = predictions.filter(p => p.category === category);
      const categoryReturns = categoryPredictions.map(p => 
        p.actualOutcomes[targetMetric as keyof typeof p.actualOutcomes] as number
      );
      
      const correct = categoryPredictions.filter(p => p.correct);
      const winners = categoryReturns.filter(r => r > 0);
      const avgReturn = this.mean(categoryReturns);
      const volatility = this.standardDeviation(categoryReturns);
      
      return {
        category,
        count: categoryPredictions.length,
        accuracy: correct.length / categoryPredictions.length,
        avgReturn,
        winRate: winners.length / categoryReturns.length,
        sharpeRatio: volatility > 0 ? avgReturn / volatility : 0
      };
    });
  }
  
  /**
   * Calculate cumulative returns
   */
  private static calculateCumulativeReturns(returns: number[]): number[] {
    const cumulative = [0];
    for (let i = 0; i < returns.length; i++) {
      cumulative.push(cumulative[cumulative.length - 1] + returns[i]);
    }
    return cumulative.slice(1); // Remove initial 0
  }
  
  /**
   * Calculate maximum drawdown
   */
  private static calculateMaxDrawdown(cumulativeReturns: number[]): number {
    let maxDrawdown = 0;
    let peak = cumulativeReturns[0];
    
    for (let i = 1; i < cumulativeReturns.length; i++) {
      if (cumulativeReturns[i] > peak) {
        peak = cumulativeReturns[i];
      }
      
      const drawdown = (peak - cumulativeReturns[i]) / Math.abs(peak) * 100;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }
    }
    
    return -maxDrawdown; // Return as negative percentage
  }
  
  /**
   * Calculate skewness
   */
  private static calculateSkewness(numbers: number[]): number {
    const mean = this.mean(numbers);
    const n = numbers.length;
    const variance = this.variance(numbers);
    
    if (variance === 0) return 0;
    
    const sum = numbers.reduce((acc, x) => acc + Math.pow((x - mean), 3), 0);
    return (n * sum) / ((n - 1) * (n - 2) * Math.pow(Math.sqrt(variance), 3));
  }
  
  /**
   * Calculate kurtosis
   */
  private static calculateKurtosis(numbers: number[]): number {
    const mean = this.mean(numbers);
    const n = numbers.length;
    const variance = this.variance(numbers);
    
    if (variance === 0) return 0;
    
    const sum = numbers.reduce((acc, x) => acc + Math.pow((x - mean), 4), 0);
    const kurtosis = (n * (n + 1) * sum) / ((n - 1) * (n - 2) * (n - 3) * Math.pow(variance, 2));
    const excessKurtosis = kurtosis - (3 * (n - 1) * (n - 1)) / ((n - 2) * (n - 3));
    
    return excessKurtosis;
  }
  
  // Utility methods
  private static mean(numbers: number[]): number {
    return numbers.reduce((a, b) => a + b, 0) / numbers.length;
  }
  
  private static sum(numbers: number[]): number {
    return numbers.reduce((a, b) => a + b, 0);
  }
  
  private static variance(numbers: number[]): number {
    const mean = this.mean(numbers);
    const squaredDiffs = numbers.map(n => Math.pow(n - mean, 2));
    return this.mean(squaredDiffs);
  }
  
  private static standardDeviation(numbers: number[]): number {
    return Math.sqrt(this.variance(numbers));
  }
}

// Export main function for convenience
export function calculateMetrics(predictions: PredictionResult[], targetMetric: string = 'priceChange90d'): BacktestMetrics {
  return MetricsCalculator.calculate(predictions, targetMetric);
}