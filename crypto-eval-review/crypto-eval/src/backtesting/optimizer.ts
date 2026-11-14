import type { ScoringConfig } from '../scoring/engine';
import { ScoringEngine } from '../scoring/engine';
import { BacktestRunner } from './runner';
import type { DatasetSplit } from './dataset';
import type { BacktestMetrics } from './metrics';

export interface OptimizationRun {
  id: string;
  timestamp: string;
  
  // Configuration
  config: OptimizationConfig;
  
  // Results
  results: {
    bestConfig: ScoringConfig;
    bestMetrics: BacktestMetrics;
    iterations: OptimizationIteration[];
    convergenceData: ConvergencePoint[];
  };
  
  // Metadata
  duration: number;
  totalIterations: number;
  seed: number;
}

export interface OptimizationConfig {
  // Search space
  weightBounds: {
    technology: [number, number];
    team: [number, number];
    traction: [number, number];
    tokenomics: [number, number];
    market: [number, number];
    risk: [number, number];
  };
  
  penaltyBounds: {
    lowConfidence: [number, number];
    riskMultiplier: [number, number];
    concentrationThreshold: [number, number];
  };
  
  thresholdBounds: {
    strongBuy: [number, number];
    buy: [number, number];
    hold: [number, number];
    sell: [number, number];
  };
  
  // Optimization parameters
  algorithm: 'random' | 'grid' | 'bayesian' | 'genetic';
  maxIterations: number;
  targetMetric: 'accuracy' | 'sharpeRatio' | 'f1Score' | 'calmarRatio';
  earlyStoppingPatience?: number;
  convergenceThreshold?: number;
}

export interface OptimizationIteration {
  iteration: number;
  config: ScoringConfig;
  metrics: BacktestMetrics;
  targetValue: number;
  improvementFromBest: number;
  duration: number;
}

export interface ConvergencePoint {
  iteration: number;
  bestValue: number;
  currentValue: number;
  improvement: number;
}

export class WeightOptimizer {
  private runner: BacktestRunner;
  private optimizationHistory: OptimizationRun[] = [];
  private seed: number;

  constructor(seed: number = 42) {
    this.runner = new BacktestRunner();
    this.seed = seed;
  }

  /**
   * Optimize scoring weights using specified algorithm
   */
  async optimize(
    trainSplit: DatasetSplit,
    validationSplit: DatasetSplit,
    config: OptimizationConfig
  ): Promise<OptimizationRun> {
    const startTime = Date.now();
    const runId = this.generateOptimizationId();
    
    console.log(`Starting weight optimization ${runId} with ${config.algorithm} algorithm`);
    console.log(`Target metric: ${config.targetMetric}, Max iterations: ${config.maxIterations}`);
    
    const results = await this.runOptimizationAlgorithm(
      trainSplit, 
      validationSplit, 
      config
    );
    
    const optimizationRun: OptimizationRun = {
      id: runId,
      timestamp: new Date().toISOString(),
      config,
      results,
      duration: Date.now() - startTime,
      totalIterations: results.iterations.length,
      seed: this.seed
    };
    
    this.optimizationHistory.push(optimizationRun);
    
    console.log(`Optimization ${runId} completed in ${optimizationRun.duration}ms`);
    console.log(`Best ${config.targetMetric}: ${results.bestMetrics[config.targetMetric]}`);
    console.log('Best weights:', results.bestConfig.weights);
    
    return optimizationRun;
  }

  /**
   * Run the specified optimization algorithm
   */
  private async runOptimizationAlgorithm(
    trainSplit: DatasetSplit,
    validationSplit: DatasetSplit,
    config: OptimizationConfig
  ) {
    switch (config.algorithm) {
      case 'random':
        return this.randomSearch(trainSplit, validationSplit, config);
      case 'grid':
        return this.gridSearch(trainSplit, validationSplit, config);
      case 'genetic':
        return this.geneticAlgorithm(trainSplit, validationSplit, config);
      case 'bayesian':
        // For now, fall back to random search
        console.warn('Bayesian optimization not implemented, using random search');
        return this.randomSearch(trainSplit, validationSplit, config);
      default:
        throw new Error(`Unknown optimization algorithm: ${config.algorithm}`);
    }
  }

  /**
   * Random search optimization
   */
  private async randomSearch(
    trainSplit: DatasetSplit,
    validationSplit: DatasetSplit,
    config: OptimizationConfig
  ) {
    const iterations: OptimizationIteration[] = [];
    const convergenceData: ConvergencePoint[] = [];
    let bestConfig: ScoringConfig | null = null;
    let bestMetrics: BacktestMetrics | null = null;
    let bestValue = -Infinity;
    let noImprovementCount = 0;

    for (let i = 0; i < config.maxIterations; i++) {
      const iterationStart = Date.now();
      
      // Generate random configuration
      const randomConfig = this.generateRandomConfig(config);
      
      // Test configuration
      const engine = new ScoringEngine(randomConfig);
      this.runner.setEngine(engine);
      
      const backtest = await this.runner.executeBacktest(validationSplit, {
        targetMetric: this.mapTargetMetric(config.targetMetric),
        version: `opt_${i}`,
        runId: `opt_iteration_${i}`
      });
      
      const targetValue = backtest.metrics[config.targetMetric];
      const improvement = bestValue === -Infinity ? 0 : targetValue - bestValue;
      
      const iteration: OptimizationIteration = {
        iteration: i,
        config: randomConfig,
        metrics: backtest.metrics,
        targetValue,
        improvementFromBest: improvement,
        duration: Date.now() - iterationStart
      };
      
      iterations.push(iteration);
      
      // Update best if improved
      if (targetValue > bestValue) {
        bestValue = targetValue;
        bestConfig = randomConfig;
        bestMetrics = backtest.metrics;
        noImprovementCount = 0;
        console.log(`New best at iteration ${i}: ${config.targetMetric} = ${bestValue.toFixed(4)}`);
      } else {
        noImprovementCount++;
      }
      
      convergenceData.push({
        iteration: i,
        bestValue,
        currentValue: targetValue,
        improvement
      });
      
      // Early stopping
      if (config.earlyStoppingPatience && noImprovementCount >= config.earlyStoppingPatience) {
        console.log(`Early stopping at iteration ${i} (no improvement for ${config.earlyStoppingPatience} iterations)`);
        break;
      }
      
      // Progress logging
      if ((i + 1) % Math.max(1, Math.floor(config.maxIterations / 10)) === 0) {
        console.log(`Progress: ${i + 1}/${config.maxIterations} iterations, Best: ${bestValue.toFixed(4)}`);
      }
    }

    if (!bestConfig || !bestMetrics) {
      throw new Error('Optimization failed to find valid configuration');
    }

    return {
      bestConfig,
      bestMetrics,
      iterations,
      convergenceData
    };
  }

  /**
   * Grid search optimization
   */
  private async gridSearch(
    trainSplit: DatasetSplit,
    validationSplit: DatasetSplit,
    config: OptimizationConfig
  ) {
    // Simplified grid search - generate grid points for weights only
    const iterations: OptimizationIteration[] = [];
    const convergenceData: ConvergencePoint[] = [];
    let bestConfig: ScoringConfig | null = null;
    let bestMetrics: BacktestMetrics | null = null;
    let bestValue = -Infinity;
    
    // Generate weight combinations (3 values per weight for reasonable grid size)
    const weightSteps = 3;
    const weightCombinations = this.generateWeightGrid(config, weightSteps);
    
    console.log(`Grid search with ${weightCombinations.length} combinations`);
    
    for (let i = 0; i < Math.min(weightCombinations.length, config.maxIterations); i++) {
      const iterationStart = Date.now();
      const weights = weightCombinations[i];
      
      // Create config with grid weights
      const gridConfig = this.createConfigWithWeights(weights, config);
      
      // Test configuration
      const engine = new ScoringEngine(gridConfig);
      this.runner.setEngine(engine);
      
      const backtest = await this.runner.executeBacktest(validationSplit, {
        targetMetric: this.mapTargetMetric(config.targetMetric),
        version: `grid_${i}`,
        runId: `grid_iteration_${i}`
      });
      
      const targetValue = backtest.metrics[config.targetMetric];
      const improvement = bestValue === -Infinity ? 0 : targetValue - bestValue;
      
      const iteration: OptimizationIteration = {
        iteration: i,
        config: gridConfig,
        metrics: backtest.metrics,
        targetValue,
        improvementFromBest: improvement,
        duration: Date.now() - iterationStart
      };
      
      iterations.push(iteration);
      
      if (targetValue > bestValue) {
        bestValue = targetValue;
        bestConfig = gridConfig;
        bestMetrics = backtest.metrics;
        console.log(`New best at grid point ${i}: ${config.targetMetric} = ${bestValue.toFixed(4)}`);
      }
      
      convergenceData.push({
        iteration: i,
        bestValue,
        currentValue: targetValue,
        improvement
      });
      
      // Progress logging
      if ((i + 1) % Math.max(1, Math.floor(weightCombinations.length / 10)) === 0) {
        console.log(`Grid progress: ${i + 1}/${weightCombinations.length} points`);
      }
    }

    if (!bestConfig || !bestMetrics) {
      throw new Error('Grid search failed to find valid configuration');
    }

    return {
      bestConfig,
      bestMetrics,
      iterations,
      convergenceData
    };
  }

  /**
   * Simple genetic algorithm
   */
  private async geneticAlgorithm(
    trainSplit: DatasetSplit,
    validationSplit: DatasetSplit,
    config: OptimizationConfig
  ) {
    const populationSize = Math.min(20, config.maxIterations / 5);
    const generations = Math.floor(config.maxIterations / populationSize);
    const mutationRate = 0.1;
    const eliteSize = Math.max(2, Math.floor(populationSize * 0.2));
    
    console.log(`Genetic algorithm: ${populationSize} population, ${generations} generations`);
    
    // Initialize population
    let population = Array.from({ length: populationSize }, () => 
      this.generateRandomConfig(config)
    );
    
    const iterations: OptimizationIteration[] = [];
    const convergenceData: ConvergencePoint[] = [];
    let bestConfig: ScoringConfig | null = null;
    let bestMetrics: BacktestMetrics | null = null;
    let bestValue = -Infinity;
    let iterationCount = 0;

    for (let gen = 0; gen < generations; gen++) {
      const populationResults: Array<{config: ScoringConfig, metrics: BacktestMetrics, fitness: number}> = [];
      
      // Evaluate population
      for (const individual of population) {
        const engine = new ScoringEngine(individual);
        this.runner.setEngine(engine);
        
        const backtest = await this.runner.executeBacktest(validationSplit, {
          targetMetric: this.mapTargetMetric(config.targetMetric),
          version: `gen_${gen}_ind_${populationResults.length}`,
          runId: `genetic_${gen}_${populationResults.length}`
        });
        
        const fitness = backtest.metrics[config.targetMetric];
        populationResults.push({
          config: individual,
          metrics: backtest.metrics,
          fitness
        });
        
        // Track iterations
        const iteration: OptimizationIteration = {
          iteration: iterationCount++,
          config: individual,
          metrics: backtest.metrics,
          targetValue: fitness,
          improvementFromBest: fitness - bestValue,
          duration: 0 // Will be updated
        };
        iterations.push(iteration);
        
        // Update best
        if (fitness > bestValue) {
          bestValue = fitness;
          bestConfig = individual;
          bestMetrics = backtest.metrics;
        }
        
        convergenceData.push({
          iteration: iterationCount - 1,
          bestValue,
          currentValue: fitness,
          improvement: fitness - bestValue
        });
      }
      
      // Sort by fitness
      populationResults.sort((a, b) => b.fitness - a.fitness);
      
      console.log(`Generation ${gen}: Best fitness = ${populationResults[0].fitness.toFixed(4)}`);
      
      // Create next generation
      const newPopulation: ScoringConfig[] = [];
      
      // Keep elite
      for (let i = 0; i < eliteSize; i++) {
        newPopulation.push(populationResults[i].config);
      }
      
      // Fill rest with crossover and mutation
      while (newPopulation.length < populationSize) {
        const parent1 = this.tournamentSelection(populationResults, 3);
        const parent2 = this.tournamentSelection(populationResults, 3);
        let child = this.crossover(parent1.config, parent2.config);
        
        if (Math.random() < mutationRate) {
          child = this.mutate(child, config);
        }
        
        newPopulation.push(child);
      }
      
      population = newPopulation;
    }

    if (!bestConfig || !bestMetrics) {
      throw new Error('Genetic algorithm failed to find valid configuration');
    }

    return {
      bestConfig,
      bestMetrics,
      iterations,
      convergenceData
    };
  }

  // Helper methods for genetic algorithm
  private tournamentSelection(
    population: Array<{config: ScoringConfig, fitness: number}>,
    tournamentSize: number
  ) {
    const tournament = [];
    for (let i = 0; i < tournamentSize; i++) {
      const randomIndex = Math.floor(Math.random() * population.length);
      tournament.push(population[randomIndex]);
    }
    
    return tournament.reduce((best, current) => 
      current.fitness > best.fitness ? current : best
    );
  }

  private crossover(parent1: ScoringConfig, parent2: ScoringConfig): ScoringConfig {
    // Simple uniform crossover for weights
    const weights = {
      technology: Math.random() < 0.5 ? parent1.weights.technology : parent2.weights.technology,
      team: Math.random() < 0.5 ? parent1.weights.team : parent2.weights.team,
      traction: Math.random() < 0.5 ? parent1.weights.traction : parent2.weights.traction,
      tokenomics: Math.random() < 0.5 ? parent1.weights.tokenomics : parent2.weights.tokenomics,
      market: Math.random() < 0.5 ? parent1.weights.market : parent2.weights.market,
      risk: Math.random() < 0.5 ? parent1.weights.risk : parent2.weights.risk
    };
    
    // Normalize weights
    const sum = Object.values(weights).reduce((a, b) => a + b, 0);
    Object.keys(weights).forEach(key => {
      (weights as any)[key] /= sum;
    });
    
    return {
      ...parent1,
      weights
    };
  }

  private mutate(config: ScoringConfig, optimConfig: OptimizationConfig): ScoringConfig {
    const mutated = { ...config };
    
    // Mutate one random weight
    const weightKeys = Object.keys(mutated.weights) as Array<keyof typeof mutated.weights>;
    const keyToMutate = weightKeys[Math.floor(Math.random() * weightKeys.length)];
    
    const bounds = optimConfig.weightBounds[keyToMutate];
    const currentValue = mutated.weights[keyToMutate];
    const mutationStrength = 0.1; // 10% mutation
    const delta = (Math.random() - 0.5) * 2 * mutationStrength * (bounds[1] - bounds[0]);
    
    mutated.weights[keyToMutate] = Math.max(bounds[0], Math.min(bounds[1], currentValue + delta));
    
    // Renormalize weights
    const sum = Object.values(mutated.weights).reduce((a, b) => a + b, 0);
    Object.keys(mutated.weights).forEach(key => {
      (mutated.weights as any)[key] /= sum;
    });
    
    return mutated;
  }

  // Utility methods
  private generateRandomConfig(config: OptimizationConfig): ScoringConfig {
    // Generate random weights
    const weights = {
      technology: this.randomBetween(config.weightBounds.technology[0], config.weightBounds.technology[1]),
      team: this.randomBetween(config.weightBounds.team[0], config.weightBounds.team[1]),
      traction: this.randomBetween(config.weightBounds.traction[0], config.weightBounds.traction[1]),
      tokenomics: this.randomBetween(config.weightBounds.tokenomics[0], config.weightBounds.tokenomics[1]),
      market: this.randomBetween(config.weightBounds.market[0], config.weightBounds.market[1]),
      risk: this.randomBetween(config.weightBounds.risk[0], config.weightBounds.risk[1])
    };
    
    // Normalize weights to sum to 1
    const sum = Object.values(weights).reduce((a, b) => a + b, 0);
    Object.keys(weights).forEach(key => {
      (weights as any)[key] /= sum;
    });
    
    return {
      version: "optimized",
      weights,
      penalties: {
        lowConfidence: this.randomBetween(config.penaltyBounds.lowConfidence[0], config.penaltyBounds.lowConfidence[1]),
        riskMultiplier: this.randomBetween(config.penaltyBounds.riskMultiplier[0], config.penaltyBounds.riskMultiplier[1]),
        concentrationThreshold: this.randomBetween(config.penaltyBounds.concentrationThreshold[0], config.penaltyBounds.concentrationThreshold[1])
      },
      thresholds: {
        strongBuy: this.randomBetween(config.thresholdBounds.strongBuy[0], config.thresholdBounds.strongBuy[1]),
        buy: this.randomBetween(config.thresholdBounds.buy[0], config.thresholdBounds.buy[1]),
        hold: this.randomBetween(config.thresholdBounds.hold[0], config.thresholdBounds.hold[1]),
        sell: this.randomBetween(config.thresholdBounds.sell[0], config.thresholdBounds.sell[1])
      }
    };
  }

  private generateWeightGrid(config: OptimizationConfig, steps: number) {
    const combinations: any[] = [];
    const weightKeys = Object.keys(config.weightBounds) as Array<keyof typeof config.weightBounds>;
    
    // Simple grid generation - this could be improved
    const stepSize = 1.0 / (steps - 1);
    
    for (let t = 0; t < steps; t++) {
      for (let te = 0; te < steps; te++) {
        for (let tr = 0; tr < steps; tr++) {
          const remaining = 1 - (t + te + tr) * stepSize;
          if (remaining > 0 && remaining <= 1) {
            const weights = {
              technology: t * stepSize,
              team: te * stepSize,
              traction: tr * stepSize,
              tokenomics: remaining / 3,
              market: remaining / 3,
              risk: remaining / 3
            };
            
            // Normalize
            const sum = Object.values(weights).reduce((a, b) => a + b, 0);
            Object.keys(weights).forEach(key => {
              (weights as any)[key] /= sum;
            });
            
            combinations.push(weights);
          }
        }
      }
    }
    
    return combinations;
  }

  private createConfigWithWeights(weights: any, config: OptimizationConfig): ScoringConfig {
    return {
      version: "grid_optimized",
      weights,
      penalties: {
        lowConfidence: (config.penaltyBounds.lowConfidence[0] + config.penaltyBounds.lowConfidence[1]) / 2,
        riskMultiplier: (config.penaltyBounds.riskMultiplier[0] + config.penaltyBounds.riskMultiplier[1]) / 2,
        concentrationThreshold: (config.penaltyBounds.concentrationThreshold[0] + config.penaltyBounds.concentrationThreshold[1]) / 2
      },
      thresholds: {
        strongBuy: (config.thresholdBounds.strongBuy[0] + config.thresholdBounds.strongBuy[1]) / 2,
        buy: (config.thresholdBounds.buy[0] + config.thresholdBounds.buy[1]) / 2,
        hold: (config.thresholdBounds.hold[0] + config.thresholdBounds.hold[1]) / 2,
        sell: (config.thresholdBounds.sell[0] + config.thresholdBounds.sell[1]) / 2
      }
    };
  }

  private mapTargetMetric(metric: string): 'priceChange30d' | 'priceChange90d' | 'priceChange180d' | 'priceChange365d' {
    // Map optimization target metrics to price change periods
    return 'priceChange90d'; // Default to 90-day
  }

  private randomBetween(min: number, max: number): number {
    return Math.random() * (max - min) + min;
  }

  private generateOptimizationId(): string {
    return `opt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Public methods
  getOptimizationHistory(): OptimizationRun[] {
    return [...this.optimizationHistory];
  }

  getOptimization(id: string): OptimizationRun | null {
    return this.optimizationHistory.find(run => run.id === id) || null;
  }

  async exportOptimization(id: string, filePath: string): Promise<void> {
    const optimization = this.getOptimization(id);
    if (!optimization) {
      throw new Error(`Optimization ${id} not found`);
    }

    try {
      const fs = await import('fs/promises');
      await fs.writeFile(filePath, JSON.stringify(optimization, null, 2));
      console.log(`Exported optimization ${id} to ${filePath}`);
    } catch (error) {
      throw new Error(`Failed to export optimization: ${error}`);
    }
  }
}