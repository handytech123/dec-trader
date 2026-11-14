// Main backtesting module exports
export * from './dataset';
export * from './runner';  
export * from './metrics';
export * from './optimizer';
export * from './logger';

// Re-export main classes for convenience
export { DatasetManager } from './dataset';
export { BacktestRunner } from './runner';
export { MetricsCalculator, calculateMetrics } from './metrics';
export { WeightOptimizer } from './optimizer';
export { BacktestLogger, backtestLogger } from './logger';

/**
 * Complete backtesting pipeline example:
 * 
 * ```typescript
 * import { DatasetManager, BacktestRunner, WeightOptimizer, backtestLogger } from './backtesting';
 * import { createDefaultEngine } from '../scoring/engine';
 * 
 * // 1. Setup dataset
 * const dataset = new DatasetManager(42); // Reproducible seed
 * dataset.generateSyntheticData(1000);
 * const split = dataset.createSplit(0.7, 0.15, 0.15);
 * 
 * // 2. Run backtest
 * const runner = new BacktestRunner(createDefaultEngine());
 * const results = await runner.executeBacktest(split, { version: 'v1.0' });
 * 
 * // 3. Log results (fully reproducible)
 * await backtestLogger.logBacktest({
 *   id: results.id,
 *   version: results.version,
 *   seed: results.seed,
 *   config: results.config,
 *   results: results.metrics,
 *   tags: ['initial-test']
 * });
 * 
 * // 4. Optimize weights
 * const optimizer = new WeightOptimizer(42);
 * const optimized = await optimizer.optimize(split, split, {
 *   algorithm: 'random',
 *   maxIterations: 100,
 *   targetMetric: 'sharpeRatio',
 *   weightBounds: {
 *     technology: [0.1, 0.4],
 *     team: [0.1, 0.3],
 *     traction: [0.1, 0.4],
 *     tokenomics: [0.1, 0.3],
 *     market: [0.05, 0.2],
 *     risk: [0.05, 0.2]
 *   },
 *   // ... other config
 * });
 * ```
 */