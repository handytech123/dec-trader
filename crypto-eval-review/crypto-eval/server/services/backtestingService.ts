/**
 * Backtesting Service for CryptoScore strategies
 * Tests historical performance of scoring algorithms and trading strategies
 */

import { CoinGeckoService } from './coinGeckoService.js';
import { FREDService } from './fredService.js';

export interface BacktestResult {
  strategy: string;
  startDate: string;
  endDate: string;
  initialValue: number;
  finalValue: number;
  totalReturn: number;
  annualizedReturn: number;
  maxDrawdown: number;
  sharpeRatio: number;
  winRate: number;
  trades: TradeRecord[];
  periodReturns: PeriodReturn[];
  riskMetrics: RiskMetrics;
}

export interface TradeRecord {
  date: string;
  symbol: string;
  action: 'buy' | 'sell';
  price: number;
  quantity: number;
  value: number;
  score: number;
  reason: string;
}

export interface PeriodReturn {
  date: string;
  portfolioValue: number;
  benchmarkValue: number;
  return: number;
  benchmarkReturn: number;
  drawdown: number;
}

export interface RiskMetrics {
  volatility: number;
  beta: number;
  alpha: number;
  informationRatio: number;
  calmarRatio: number;
  sortinoRatio: number;
}

export interface BacktestParams {
  startDate: string;
  endDate: string;
  initialCapital: number;
  rebalanceFrequency: 'daily' | 'weekly' | 'monthly';
  maxPositions: number;
  minScore: number;
  maxAllocationPerCoin: number;
  benchmark: string; // 'bitcoin' | 'total-market'
  strategy: 'score-weighted' | 'equal-weight' | 'momentum' | 'macro-rotation';
}

export class BacktestingService {
  /**
   * Run comprehensive backtest of CryptoScore strategy
   */
  static async runBacktest(params: BacktestParams): Promise<BacktestResult> {
    try {
      console.log(`Starting backtest: ${params.strategy} from ${params.startDate} to ${params.endDate}`);

      // Get historical market data
      const marketData = await this.getHistoricalMarketData(params.startDate, params.endDate);
      
      // Get macro data for macro-based strategies
      const macroData = params.strategy === 'macro-rotation' ? 
        await this.getHistoricalMacroData(params.startDate, params.endDate) : null;

      // Run simulation
      const simulation = await this.runSimulation(params, marketData, macroData);

      // Calculate performance metrics
      const metrics = this.calculatePerformanceMetrics(simulation, params);

      return {
        strategy: params.strategy,
        startDate: params.startDate,
        endDate: params.endDate,
        initialValue: params.initialCapital,
        finalValue: simulation.finalValue,
        totalReturn: ((simulation.finalValue - params.initialCapital) / params.initialCapital) * 100,
        annualizedReturn: metrics.annualizedReturn,
        maxDrawdown: metrics.maxDrawdown,
        sharpeRatio: metrics.sharpeRatio,
        winRate: metrics.winRate,
        trades: simulation.trades,
        periodReturns: simulation.periodReturns,
        riskMetrics: metrics.riskMetrics
      };
    } catch (error) {
      console.error('Backtest error:', error);
      throw error;
    }
  }

  /**
   * Get historical market data for backtesting
   */
  private static async getHistoricalMarketData(startDate: string, endDate: string) {
    const coins = ['bitcoin', 'ethereum', 'cardano', 'polkadot', 'chainlink', 'uniswap', 'aave', 'compound-governance-token'];
    const data: Record<string, any[]> = {};

    for (const coin of coins) {
      const days = Math.ceil((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24));
      const historicalData = await CoinGeckoService.getHistoricalData(coin, days);
      
      if (historicalData) {
        data[coin] = historicalData.prices.map(([timestamp, price]) => ({
          date: new Date(timestamp).toISOString().split('T')[0],
          price,
          marketCap: historicalData.market_caps.find(([ts]) => ts === timestamp)?.[1] || 0,
          volume: historicalData.total_volumes.find(([ts]) => ts === timestamp)?.[1] || 0
        }));
      }
    }

    return data;
  }

  /**
   * Get historical macro data for strategy analysis
   */
  private static async getHistoricalMacroData(startDate: string, endDate: string) {
    // This would typically involve more complex FRED API calls
    // For now, return placeholder structure
    return {
      m2MoneySupply: [],
      federalFundsRate: [],
      inflationRate: []
    };
  }

  /**
   * Run trading simulation based on strategy
   */
  private static async runSimulation(
    params: BacktestParams,
    marketData: Record<string, any[]>,
    macroData: any
  ) {
    const trades: TradeRecord[] = [];
    const periodReturns: PeriodReturn[] = [];
    let currentValue = params.initialCapital;
    let portfolio: Record<string, { quantity: number; avgPrice: number }> = {};
    
    const startDate = new Date(params.startDate);
    const endDate = new Date(params.endDate);
    const rebalanceDays = params.rebalanceFrequency === 'daily' ? 1 : 
                         params.rebalanceFrequency === 'weekly' ? 7 : 30;

    // Simulate trading over time
    for (let currentDate = new Date(startDate); currentDate <= endDate; currentDate.setDate(currentDate.getDate() + rebalanceDays)) {
      const dateStr = currentDate.toISOString().split('T')[0];
      
      // Get current market state
      const currentPrices = this.getCurrentPrices(marketData, dateStr);
      
      // Calculate current portfolio value
      const portfolioValue = this.calculatePortfolioValue(portfolio, currentPrices);
      
      // Apply strategy
      const newAllocations = await this.applyStrategy(
        params.strategy,
        currentPrices,
        macroData,
        dateStr,
        params
      );

      // Execute rebalancing trades
      const dayTrades = this.executeRebalancing(
        portfolio,
        newAllocations,
        currentPrices,
        portfolioValue,
        dateStr
      );

      trades.push(...dayTrades);

      // Update portfolio
      portfolio = this.updatePortfolio(portfolio, dayTrades);
      currentValue = this.calculatePortfolioValue(portfolio, currentPrices);

      // Record period return
      periodReturns.push({
        date: dateStr,
        portfolioValue: currentValue,
        benchmarkValue: this.getBenchmarkValue(params.benchmark, currentPrices, params.initialCapital),
        return: ((currentValue - params.initialCapital) / params.initialCapital) * 100,
        benchmarkReturn: 0, // Would calculate actual benchmark return
        drawdown: this.calculateDrawdown(currentValue, periodReturns)
      });
    }

    return {
      finalValue: currentValue,
      trades,
      periodReturns
    };
  }

  /**
   * Apply trading strategy to determine allocations
   */
  private static async applyStrategy(
    strategy: string,
    currentPrices: Record<string, number>,
    macroData: any,
    date: string,
    params: BacktestParams
  ): Promise<Record<string, number>> {
    const allocations: Record<string, number> = {};

    switch (strategy) {
      case 'score-weighted':
        // Simulate scoring algorithm
        const scores = this.simulateScoring(currentPrices, date);
        const totalScore = Object.values(scores).reduce((sum, score) => sum + score, 0);
        
        Object.entries(scores).forEach(([coin, score]) => {
          if (score >= params.minScore) {
            allocations[coin] = Math.min(
              (score / totalScore) * 100,
              params.maxAllocationPerCoin
            );
          }
        });
        break;

      case 'equal-weight':
        const eligibleCoins = Object.keys(currentPrices).slice(0, params.maxPositions);
        const equalWeight = 100 / eligibleCoins.length;
        eligibleCoins.forEach(coin => {
          allocations[coin] = equalWeight;
        });
        break;

      case 'momentum':
        // Implement momentum strategy
        const momentumScores = this.calculateMomentumScores(currentPrices, date);
        const topMomentum = Object.entries(momentumScores)
          .sort(([,a], [,b]) => b - a)
          .slice(0, params.maxPositions);
        
        const momentumWeight = 100 / topMomentum.length;
        topMomentum.forEach(([coin]) => {
          allocations[coin] = momentumWeight;
        });
        break;

      case 'macro-rotation':
        // Implement macro-based rotation
        const macroScore = this.analyzeMacroEnvironment(macroData, date);
        if (macroScore > 60) {
          // Risk-on: favor small caps
          allocations['cardano'] = 30;
          allocations['polkadot'] = 25;
          allocations['chainlink'] = 20;
          allocations['uniswap'] = 15;
          allocations['aave'] = 10;
        } else if (macroScore < 40) {
          // Risk-off: favor large caps
          allocations['bitcoin'] = 60;
          allocations['ethereum'] = 40;
        } else {
          // Neutral: balanced allocation
          allocations['bitcoin'] = 30;
          allocations['ethereum'] = 25;
          allocations['cardano'] = 15;
          allocations['polkadot'] = 15;
          allocations['chainlink'] = 15;
        }
        break;
    }

    return allocations;
  }

  /**
   * Simulate scoring algorithm for historical data
   */
  private static simulateScoring(prices: Record<string, number>, date: string): Record<string, number> {
    const scores: Record<string, number> = {};
    
    Object.keys(prices).forEach(coin => {
      // Simple scoring simulation based on relative performance
      const baseScore = 50;
      const randomFactor = (Math.random() - 0.5) * 40; // ±20 points
      scores[coin] = Math.max(0, Math.min(100, baseScore + randomFactor));
    });

    return scores;
  }

  /**
   * Calculate momentum scores
   */
  private static calculateMomentumScores(prices: Record<string, number>, date: string): Record<string, number> {
    // Simplified momentum calculation
    const scores: Record<string, number> = {};
    
    Object.keys(prices).forEach(coin => {
      scores[coin] = Math.random() * 100; // Placeholder
    });

    return scores;
  }

  /**
   * Analyze macro environment
   */
  private static analyzeMacroEnvironment(macroData: any, date: string): number {
    // Simplified macro analysis
    return 50 + (Math.random() - 0.5) * 40; // Random score between 30-70
  }

  /**
   * Get current prices for a specific date
   */
  private static getCurrentPrices(marketData: Record<string, any[]>, date: string): Record<string, number> {
    const prices: Record<string, number> = {};
    
    Object.entries(marketData).forEach(([coin, data]) => {
      const dataPoint = data.find(d => d.date === date) || data[data.length - 1];
      if (dataPoint) {
        prices[coin] = dataPoint.price;
      }
    });

    return prices;
  }

  /**
   * Execute rebalancing trades
   */
  private static executeRebalancing(
    currentPortfolio: Record<string, { quantity: number; avgPrice: number }>,
    targetAllocations: Record<string, number>,
    currentPrices: Record<string, number>,
    portfolioValue: number,
    date: string
  ): TradeRecord[] {
    const trades: TradeRecord[] = [];

    // Calculate target positions
    Object.entries(targetAllocations).forEach(([coin, allocation]) => {
      const targetValue = (portfolioValue * allocation) / 100;
      const currentValue = currentPortfolio[coin] ? 
        currentPortfolio[coin].quantity * currentPrices[coin] : 0;
      const difference = targetValue - currentValue;

      if (Math.abs(difference) > portfolioValue * 0.01) { // Only trade if difference > 1%
        const action = difference > 0 ? 'buy' : 'sell';
        const quantity = Math.abs(difference) / currentPrices[coin];

        trades.push({
          date,
          symbol: coin,
          action,
          price: currentPrices[coin],
          quantity,
          value: Math.abs(difference),
          score: 0, // Would include actual score
          reason: 'rebalancing'
        });
      }
    });

    return trades;
  }

  /**
   * Update portfolio based on trades
   */
  private static updatePortfolio(
    portfolio: Record<string, { quantity: number; avgPrice: number }>,
    trades: TradeRecord[]
  ): Record<string, { quantity: number; avgPrice: number }> {
    const newPortfolio = { ...portfolio };

    trades.forEach(trade => {
      if (!newPortfolio[trade.symbol]) {
        newPortfolio[trade.symbol] = { quantity: 0, avgPrice: 0 };
      }

      const position = newPortfolio[trade.symbol];

      if (trade.action === 'buy') {
        const totalValue = position.quantity * position.avgPrice + trade.value;
        const totalQuantity = position.quantity + trade.quantity;
        position.avgPrice = totalQuantity > 0 ? totalValue / totalQuantity : trade.price;
        position.quantity = totalQuantity;
      } else {
        position.quantity = Math.max(0, position.quantity - trade.quantity);
      }
    });

    return newPortfolio;
  }

  /**
   * Calculate portfolio value
   */
  private static calculatePortfolioValue(
    portfolio: Record<string, { quantity: number; avgPrice: number }>,
    currentPrices: Record<string, number>
  ): number {
    return Object.entries(portfolio).reduce((total, [coin, position]) => {
      return total + (position.quantity * (currentPrices[coin] || 0));
    }, 0);
  }

  /**
   * Calculate performance metrics
   */
  private static calculatePerformanceMetrics(simulation: any, params: BacktestParams) {
    const returns = simulation.periodReturns.map((period: PeriodReturn) => period.return);
    const maxDrawdown = Math.min(...simulation.periodReturns.map((p: PeriodReturn) => p.drawdown));
    
    const annualizedReturn = this.calculateAnnualizedReturn(returns, params.startDate, params.endDate);
    const volatility = this.calculateVolatility(returns);
    const sharpeRatio = annualizedReturn / volatility;
    
    const winningTrades = simulation.trades.filter((trade: TradeRecord) => trade.action === 'sell' && trade.value > 0);
    const winRate = (winningTrades.length / simulation.trades.length) * 100;

    return {
      annualizedReturn,
      maxDrawdown,
      sharpeRatio,
      winRate,
      riskMetrics: {
        volatility,
        beta: 1, // Placeholder
        alpha: annualizedReturn - 10, // Assuming 10% benchmark
        informationRatio: annualizedReturn / volatility,
        calmarRatio: annualizedReturn / Math.abs(maxDrawdown),
        sortinoRatio: annualizedReturn / this.calculateDownsideDeviation(returns)
      }
    };
  }

  /**
   * Calculate annualized return
   */
  private static calculateAnnualizedReturn(returns: number[], startDate: string, endDate: string): number {
    const days = (new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24);
    const totalReturn = returns[returns.length - 1] || 0;
    return (Math.pow(1 + totalReturn / 100, 365 / days) - 1) * 100;
  }

  /**
   * Calculate volatility
   */
  private static calculateVolatility(returns: number[]): number {
    const mean = returns.reduce((sum, ret) => sum + ret, 0) / returns.length;
    const variance = returns.reduce((sum, ret) => sum + Math.pow(ret - mean, 2), 0) / (returns.length - 1);
    return Math.sqrt(variance * 252); // Annualized
  }

  /**
   * Calculate downside deviation
   */
  private static calculateDownsideDeviation(returns: number[]): number {
    const negativeReturns = returns.filter(ret => ret < 0);
    if (negativeReturns.length === 0) return 0;
    
    const variance = negativeReturns.reduce((sum, ret) => sum + Math.pow(ret, 2), 0) / negativeReturns.length;
    return Math.sqrt(variance * 252); // Annualized
  }

  /**
   * Calculate drawdown
   */
  private static calculateDrawdown(currentValue: number, periodReturns: PeriodReturn[]): number {
    if (periodReturns.length === 0) return 0;
    
    const peak = Math.max(...periodReturns.map(p => p.portfolioValue));
    return ((currentValue - peak) / peak) * 100;
  }

  /**
   * Get benchmark value
   */
  private static getBenchmarkValue(benchmark: string, prices: Record<string, number>, initialCapital: number): number {
    // Simplified benchmark calculation
    return initialCapital * 1.1; // Placeholder 10% return
  }
}