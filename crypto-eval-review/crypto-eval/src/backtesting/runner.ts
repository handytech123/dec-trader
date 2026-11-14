import { ScoringEngine, createDefaultEngine, type ProjectScore } from '../scoring/engine';
import type { BacktestDataPoint, DatasetSplit } from './dataset';
import { calculateMetrics, type BacktestMetrics } from './metrics';

export interface BacktestRun {
  id: string;
  timestamp: string;
  version: string;
  seed: number;
  
  // Configuration
  config: {
    engine: any; // ScoringConfig
    dataset: {
      filters?: any;
      splitRatio: [number, number, number]; // train, val, test
      totalSamples: number;
    };
  };
  
  // Results
  results: {
    train: BacktestResults;
    validation: BacktestResults;
    test: BacktestResults;
  };
  
  // Performance
  metrics: BacktestMetrics;
  duration: number; // milliseconds
}

export interface BacktestResults {
  predictions: PredictionResult[];
  summary: {
    totalSamples: number;
    averageScore: number;
    scoreDistribution: {
      min: number;
      max: number;
      mean: number;
      median: number;
      std: number;
    };
  };
}

export interface PredictionResult {
  symbol: string;
  projectName: string;
  category: string;
  
  // Model outputs
  predictedScore: number;
  confidence: 'High' | 'Medium' | 'Low' | 'VeryLow';
  recommendation: 'Strong Buy' | 'Buy' | 'Hold' | 'Sell' | 'Strong Sell';
  
  // Actual outcomes
  actualOutcomes: {
    priceChange30d: number;
    priceChange90d: number;
    priceChange180d: number;
    priceChange365d: number;
    maxDrawdown: number;
    volatility: number;
    survived?: boolean;
  };
  
  // Evaluation
  correct: boolean; // Based on chosen target metric
  error: number; // Prediction vs actual
}

export class BacktestRunner {
  private engine: ScoringEngine;
  private runHistory: BacktestRun[] = [];
  
  constructor(engine?: ScoringEngine) {
    this.engine = engine || createDefaultEngine();
  }

  /**
   * Execute a complete backtest run
   */
  async executeBacktest(
    split: DatasetSplit,
    options: {
      targetMetric?: 'priceChange30d' | 'priceChange90d' | 'priceChange180d' | 'priceChange365d';
      version?: string;
      runId?: string;
    } = {}
  ): Promise<BacktestRun> {
    const startTime = Date.now();
    const runId = options.runId || this.generateRunId();
    const version = options.version || 'v2.1.0';
    const targetMetric = options.targetMetric || 'priceChange90d';
    
    console.log(`Starting backtest run ${runId} with target metric: ${targetMetric}`);
    
    // Run predictions on each split
    const [trainResults, validationResults, testResults] = await Promise.all([
      this.runPredictions(split.train, targetMetric),
      this.runPredictions(split.validation, targetMetric),
      this.runPredictions(split.test, targetMetric)
    ]);
    
    // Calculate comprehensive metrics
    const metrics = calculateMetrics(
      testResults.predictions, // Use test set for final metrics
      targetMetric
    );
    
    const backtestRun: BacktestRun = {
      id: runId,
      timestamp: new Date().toISOString(),
      version,
      seed: split.metadata.seed,
      
      config: {
        engine: this.engine.version, // Store engine config
        dataset: {
          splitRatio: [
            split.metadata.trainSize / split.metadata.totalSamples,
            split.metadata.validationSize / split.metadata.totalSamples,
            split.metadata.testSize / split.metadata.totalSamples
          ],
          totalSamples: split.metadata.totalSamples
        }
      },
      
      results: {
        train: trainResults,
        validation: validationResults,
        test: testResults
      },
      
      metrics,
      duration: Date.now() - startTime
    };
    
    // Store run history
    this.runHistory.push(backtestRun);
    
    console.log(`Backtest run ${runId} completed in ${backtestRun.duration}ms`);
    console.log(`Test accuracy: ${(metrics.accuracy * 100).toFixed(2)}%`);
    console.log(`Test Sharpe ratio: ${metrics.sharpeRatio.toFixed(3)}`);
    
    return backtestRun;
  }

  /**
   * Run predictions on a dataset
   */
  private async runPredictions(
    data: BacktestDataPoint[],
    targetMetric: string
  ): Promise<BacktestResults> {
    const predictions: PredictionResult[] = [];
    
    for (const dataPoint of data) {
      try {
        // Convert data point to engine input format
        const engineInput = {
          ...dataPoint.features,
          projectName: dataPoint.projectName,
          tokenSymbol: dataPoint.symbol,
          blockchain: dataPoint.blockchain || 'Unknown',
          category: dataPoint.category
        };
        
        // Get prediction from scoring engine
        const score = this.engine.score(engineInput);
        
        // Determine if prediction was correct based on target metric
        const actualReturn = dataPoint.outcomes[targetMetric as keyof typeof dataPoint.outcomes] as number;
        const predictedPositive = score.overall >= 60; // Threshold for "good" prediction
        const actualPositive = actualReturn > 0; // Positive return
        const correct = predictedPositive === actualPositive;
        
        const predictionResult: PredictionResult = {
          symbol: dataPoint.symbol,
          projectName: dataPoint.projectName,
          category: dataPoint.category,
          
          predictedScore: score.overall,
          confidence: score.confidence,
          recommendation: score.recommendation,
          
          actualOutcomes: dataPoint.outcomes,
          
          correct,
          error: Math.abs(score.overall - (50 + actualReturn / 10)) // Rough error calculation
        };
        
        predictions.push(predictionResult);
      } catch (error) {
        console.warn(`Failed to score ${dataPoint.symbol}:`, error);
      }
    }
    
    // Calculate summary statistics
    const scores = predictions.map(p => p.predictedScore);
    const summary = {
      totalSamples: predictions.length,
      averageScore: this.mean(scores),
      scoreDistribution: {
        min: Math.min(...scores),
        max: Math.max(...scores),
        mean: this.mean(scores),
        median: this.median(scores),
        std: this.standardDeviation(scores)
      }
    };
    
    return {
      predictions,
      summary
    };
  }

  /**
   * Compare multiple backtest runs
   */
  compareRuns(runIds: string[]): {
    summary: any;
    comparison: any[];
  } {
    const runs = runIds.map(id => 
      this.runHistory.find(run => run.id === id)
    ).filter(Boolean) as BacktestRun[];
    
    if (runs.length === 0) {
      throw new Error('No valid runs found for comparison');
    }
    
    const comparison = runs.map(run => ({
      id: run.id,
      version: run.version,
      timestamp: run.timestamp,
      accuracy: run.metrics.accuracy,
      sharpeRatio: run.metrics.sharpeRatio,
      maxDrawdown: run.metrics.maxDrawdown,
      totalReturn: run.metrics.totalReturn,
      winRate: run.metrics.winRate,
      avgWin: run.metrics.avgWin,
      avgLoss: run.metrics.avgLoss,
      duration: run.duration
    }));
    
    const bestAccuracy = Math.max(...comparison.map(c => c.accuracy));
    const bestSharpe = Math.max(...comparison.map(c => c.sharpeRatio));
    
    const summary = {
      totalRuns: comparison.length,
      bestAccuracy: {
        value: bestAccuracy,
        runId: comparison.find(c => c.accuracy === bestAccuracy)?.id
      },
      bestSharpe: {
        value: bestSharpe,
        runId: comparison.find(c => c.sharpeRatio === bestSharpe)?.id
      },
      avgAccuracy: this.mean(comparison.map(c => c.accuracy)),
      avgSharpe: this.mean(comparison.map(c => c.sharpeRatio))
    };
    
    return { summary, comparison };
  }

  /**
   * Get run by ID
   */
  getRun(runId: string): BacktestRun | null {
    return this.runHistory.find(run => run.id === runId) || null;
  }

  /**
   * Get all runs
   */
  getAllRuns(): BacktestRun[] {
    return [...this.runHistory];
  }

  /**
   * Export run to JSON
   */
  async exportRun(runId: string, filePath: string): Promise<void> {
    const run = this.getRun(runId);
    if (!run) {
      throw new Error(`Run ${runId} not found`);
    }
    
    try {
      const fs = await import('fs/promises');
      await fs.writeFile(filePath, JSON.stringify(run, null, 2));
      console.log(`Exported run ${runId} to ${filePath}`);
    } catch (error) {
      throw new Error(`Failed to export run: ${error}`);
    }
  }

  /**
   * Load run from JSON
   */
  async loadRun(filePath: string): Promise<BacktestRun> {
    try {
      const fs = await import('fs/promises');
      const data = await fs.readFile(filePath, 'utf-8');
      const run = JSON.parse(data) as BacktestRun;
      
      // Add to history if not already present
      if (!this.runHistory.find(r => r.id === run.id)) {
        this.runHistory.push(run);
      }
      
      console.log(`Loaded run ${run.id} from ${filePath}`);
      return run;
    } catch (error) {
      throw new Error(`Failed to load run: ${error}`);
    }
  }

  /**
   * Clear run history
   */
  clearHistory(): void {
    this.runHistory = [];
    console.log('Cleared backtest run history');
  }

  /**
   * Set scoring engine
   */
  setEngine(engine: ScoringEngine): void {
    this.engine = engine;
  }

  // Utility methods
  private generateRunId(): string {
    return `run_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private mean(numbers: number[]): number {
    return numbers.reduce((a, b) => a + b, 0) / numbers.length;
  }

  private median(numbers: number[]): number {
    const sorted = [...numbers].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  private standardDeviation(numbers: number[]): number {
    const avg = this.mean(numbers);
    const squaredDiffs = numbers.map(n => Math.pow(n - avg, 2));
    return Math.sqrt(this.mean(squaredDiffs));
  }
}