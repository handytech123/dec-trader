import { z } from 'zod';

// Data point schema for backtesting
export const BacktestDataPointSchema = z.object({
  symbol: z.string(),
  projectName: z.string(),
  category: z.string(),
  blockchain: z.string().optional(),
  
  // Features (input data)
  features: z.object({
    codeQuality: z.number().min(0).max(5),
    innovation: z.number().min(0).max(5),
    smartContracts: z.number().min(0).max(5),
    documentation: z.number().min(0).max(5),
    teamVerification: z.number().min(0).max(5),
    transparency: z.number().min(0).max(5),
    communityEngagement: z.number().min(0).max(5),
    fundingTransparency: z.number().min(0).max(5),
    activeUsers: z.number().min(0).max(5),
    partnerships: z.number().min(0).max(5),
    realWorldAdoption: z.number().min(0).max(5),
    tvlVolume: z.number().min(0).max(5),
    transactionVolume: z.number().min(0).max(5),
    distributionFairness: z.number().min(0).max(5),
    inflationMechanisms: z.number().min(0).max(5),
    vestingSchedules: z.number().min(0).max(5),
    incentiveAlignment: z.number().min(0).max(5),
    whaleConcentration: z.number().min(0).max(5),
    exchangeFlows: z.number().min(0).max(5),
    stakingParticipation: z.number().min(0).max(5),
    amlKyc: z.number().min(0).max(5),
    securityHistory: z.number().min(0).max(5),
    regulatoryCompliance: z.number().min(0).max(5),
    governanceProtection: z.number().min(0).max(5),
    m2MoneySupply: z.number().min(0).max(5)
  }),
  
  // Target outcomes (what we're trying to predict)
  outcomes: z.object({
    priceChange30d: z.number(), // 30-day price change %
    priceChange90d: z.number(), // 90-day price change %
    priceChange180d: z.number(), // 180-day price change %
    priceChange365d: z.number(), // 1-year price change %
    maxDrawdown: z.number(), // Maximum drawdown %
    volatility: z.number(), // Price volatility
    marketCapChange30d: z.number().optional(),
    marketCapChange90d: z.number().optional(),
    survived: z.boolean().optional() // Still trading after period
  }),
  
  // Metadata
  evaluationDate: z.string().datetime(),
  marketRegime: z.enum(['bull', 'bear', 'sideways']).optional(),
  marketCap: z.number().optional(),
  rank: z.number().optional()
});

export type BacktestDataPoint = z.infer<typeof BacktestDataPointSchema>;

export interface DatasetSplit {
  train: BacktestDataPoint[];
  validation: BacktestDataPoint[];
  test: BacktestDataPoint[];
  metadata: {
    totalSamples: number;
    trainSize: number;
    validationSize: number;
    testSize: number;
    splitDate: string;
    seed: number;
  };
}

export interface DatasetFilters {
  startDate?: string;
  endDate?: string;
  minMarketCap?: number;
  maxMarketCap?: number;
  categories?: string[];
  marketRegimes?: Array<'bull' | 'bear' | 'sideways'>;
  excludeStablecoins?: boolean;
  minDataQuality?: number; // 0-1, based on feature completeness
}

export class DatasetManager {
  private data: BacktestDataPoint[] = [];
  private seed: number = 42;

  constructor(seed?: number) {
    if (seed !== undefined) {
      this.seed = seed;
    }
  }

  /**
   * Load data from various sources
   */
  async loadFromDatabase(): Promise<BacktestDataPoint[]> {
    // This would integrate with your actual database
    // For now, return sample data structure
    console.log('Loading backtesting data from database...');
    
    // Implementation would fetch from your project evaluations table
    // and historical price data, then combine them
    
    return []; // Placeholder
  }

  async loadFromFile(filePath: string): Promise<BacktestDataPoint[]> {
    try {
      const fs = await import('fs/promises');
      const data = await fs.readFile(filePath, 'utf-8');
      const parsed = JSON.parse(data);
      
      const validated = z.array(BacktestDataPointSchema).parse(parsed);
      this.data = validated;
      
      console.log(`Loaded ${this.data.length} data points from ${filePath}`);
      return this.data;
    } catch (error) {
      throw new Error(`Failed to load dataset from ${filePath}: ${error}`);
    }
  }

  /**
   * Add synthetic data for testing
   */
  generateSyntheticData(count: number = 100): BacktestDataPoint[] {
    const categories = ['DeFi', 'AI', 'GameFi', 'Infrastructure', 'Memecoins'];
    const blockchains = ['ETH', 'BNB', 'SOL', 'AVAX', 'MATIC'];
    
    const syntheticData: BacktestDataPoint[] = [];
    
    for (let i = 0; i < count; i++) {
      const baseScore = Math.random() * 5;
      const noise = () => Math.max(0, Math.min(5, baseScore + (Math.random() - 0.5) * 2));
      
      // Simulate correlation between features and outcomes
      const qualityScore = (baseScore + noise() + noise()) / 3;
      const priceMultiplier = Math.pow(qualityScore / 2.5, 2); // Quality drives returns
      
      const dataPoint: BacktestDataPoint = {
        symbol: `TEST${i.toString().padStart(3, '0')}`,
        projectName: `Test Project ${i}`,
        category: categories[i % categories.length],
        blockchain: blockchains[i % blockchains.length],
        
        features: {
          codeQuality: noise(),
          innovation: noise(),
          smartContracts: noise(),
          documentation: noise(),
          teamVerification: noise(),
          transparency: noise(),
          communityEngagement: noise(),
          fundingTransparency: noise(),
          activeUsers: noise(),
          partnerships: noise(),
          realWorldAdoption: noise(),
          tvlVolume: noise(),
          transactionVolume: noise(),
          distributionFairness: noise(),
          inflationMechanisms: noise(),
          vestingSchedules: noise(),
          incentiveAlignment: noise(),
          whaleConcentration: noise(),
          exchangeFlows: noise(),
          stakingParticipation: noise(),
          amlKyc: noise(),
          securityHistory: noise(),
          regulatoryCompliance: noise(),
          governanceProtection: noise(),
          m2MoneySupply: noise()
        },
        
        outcomes: {
          priceChange30d: (Math.random() - 0.4) * 200 * priceMultiplier,
          priceChange90d: (Math.random() - 0.3) * 500 * priceMultiplier,
          priceChange180d: (Math.random() - 0.2) * 800 * priceMultiplier,
          priceChange365d: (Math.random() - 0.1) * 1000 * priceMultiplier,
          maxDrawdown: -(Math.random() * 80 + 10), // -10% to -90%
          volatility: Math.random() * 150 + 20, // 20% to 170%
          survived: Math.random() > (5 - qualityScore) / 10 // Higher quality = better survival
        },
        
        evaluationDate: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000).toISOString(),
        marketRegime: ['bull', 'bear', 'sideways'][Math.floor(Math.random() * 3)] as 'bull' | 'bear' | 'sideways',
        marketCap: Math.pow(10, 6 + Math.random() * 4), // $1M to $100B
        rank: Math.floor(Math.random() * 1000) + 1
      };
      
      syntheticData.push(dataPoint);
    }
    
    this.data = syntheticData;
    console.log(`Generated ${count} synthetic data points`);
    return syntheticData;
  }

  /**
   * Apply filters to dataset
   */
  filter(filters: DatasetFilters): BacktestDataPoint[] {
    let filtered = [...this.data];
    
    if (filters.startDate) {
      const startDate = new Date(filters.startDate);
      filtered = filtered.filter(d => new Date(d.evaluationDate) >= startDate);
    }
    
    if (filters.endDate) {
      const endDate = new Date(filters.endDate);
      filtered = filtered.filter(d => new Date(d.evaluationDate) <= endDate);
    }
    
    if (filters.minMarketCap && filtered.length > 0) {
      filtered = filtered.filter(d => !d.marketCap || d.marketCap >= filters.minMarketCap!);
    }
    
    if (filters.maxMarketCap && filtered.length > 0) {
      filtered = filtered.filter(d => !d.marketCap || d.marketCap <= filters.maxMarketCap!);
    }
    
    if (filters.categories?.length) {
      filtered = filtered.filter(d => filters.categories!.includes(d.category));
    }
    
    if (filters.marketRegimes?.length) {
      filtered = filtered.filter(d => d.marketRegime && filters.marketRegimes!.includes(d.marketRegime));
    }
    
    if (filters.excludeStablecoins) {
      const stablecoinKeywords = ['USD', 'USDT', 'USDC', 'BUSD', 'DAI'];
      filtered = filtered.filter(d => 
        !stablecoinKeywords.some(keyword => 
          d.symbol.includes(keyword) || d.projectName.includes(keyword)
        )
      );
    }
    
    if (filters.minDataQuality) {
      filtered = filtered.filter(d => {
        const features = Object.values(d.features);
        const nonZeroFeatures = features.filter(f => f > 0).length;
        const quality = nonZeroFeatures / features.length;
        return quality >= filters.minDataQuality!;
      });
    }
    
    return filtered;
  }

  /**
   * Create train/validation/test splits
   */
  createSplit(
    trainRatio: number = 0.7,
    validationRatio: number = 0.15,
    testRatio: number = 0.15,
    stratifyBy?: keyof BacktestDataPoint,
    filters?: DatasetFilters
  ): DatasetSplit {
    if (Math.abs(trainRatio + validationRatio + testRatio - 1.0) > 0.001) {
      throw new Error('Split ratios must sum to 1.0');
    }
    
    let data = filters ? this.filter(filters) : [...this.data];
    
    if (data.length === 0) {
      throw new Error('No data available for splitting');
    }
    
    // Shuffle data with reproducible seed
    data = this.shuffleArray(data, this.seed);
    
    // Calculate split sizes
    const totalSize = data.length;
    const trainSize = Math.floor(totalSize * trainRatio);
    const validationSize = Math.floor(totalSize * validationRatio);
    const testSize = totalSize - trainSize - validationSize;
    
    const split: DatasetSplit = {
      train: data.slice(0, trainSize),
      validation: data.slice(trainSize, trainSize + validationSize),
      test: data.slice(trainSize + validationSize),
      metadata: {
        totalSamples: totalSize,
        trainSize,
        validationSize,
        testSize,
        splitDate: new Date().toISOString(),
        seed: this.seed
      }
    };
    
    console.log(`Dataset split: ${trainSize} train, ${validationSize} validation, ${testSize} test`);
    return split;
  }

  /**
   * Get dataset statistics
   */
  getStatistics(data?: BacktestDataPoint[]) {
    const dataset = data || this.data;
    
    if (dataset.length === 0) {
      return { message: 'No data available' };
    }
    
    const categories = [...new Set(dataset.map(d => d.category))];
    const blockchains = [...new Set(dataset.map(d => d.blockchain).filter(Boolean))];
    const marketRegimes = [...new Set(dataset.map(d => d.marketRegime).filter(Boolean))];
    
    // Calculate outcome statistics
    const outcomes = dataset.map(d => d.outcomes);
    const priceChanges30d = outcomes.map(o => o.priceChange30d);
    
    return {
      totalSamples: dataset.length,
      categories: {
        unique: categories.length,
        distribution: categories.map(cat => ({
          category: cat,
          count: dataset.filter(d => d.category === cat).length
        }))
      },
      blockchains: {
        unique: blockchains.length,
        distribution: blockchains.map(chain => ({
          blockchain: chain,
          count: dataset.filter(d => d.blockchain === chain).length
        }))
      },
      marketRegimes: {
        unique: marketRegimes.length,
        distribution: marketRegimes.map(regime => ({
          regime,
          count: dataset.filter(d => d.marketRegime === regime).length
        }))
      },
      outcomes: {
        priceChange30d: {
          mean: this.mean(priceChanges30d),
          median: this.median(priceChanges30d),
          std: this.standardDeviation(priceChanges30d),
          min: Math.min(...priceChanges30d),
          max: Math.max(...priceChanges30d)
        },
        survivalRate: outcomes.filter(o => o.survived).length / outcomes.length
      },
      dateRange: {
        earliest: new Date(Math.min(...dataset.map(d => new Date(d.evaluationDate).getTime()))).toISOString(),
        latest: new Date(Math.max(...dataset.map(d => new Date(d.evaluationDate).getTime()))).toISOString()
      }
    };
  }

  /**
   * Export dataset to file
   */
  async exportToFile(filePath: string, data?: BacktestDataPoint[]): Promise<void> {
    const exportData = data || this.data;
    
    try {
      const fs = await import('fs/promises');
      await fs.writeFile(filePath, JSON.stringify(exportData, null, 2));
      console.log(`Exported ${exportData.length} data points to ${filePath}`);
    } catch (error) {
      throw new Error(`Failed to export dataset to ${filePath}: ${error}`);
    }
  }

  // Utility methods
  private shuffleArray<T>(array: T[], seed: number): T[] {
    const arr = [...array];
    let random = this.seededRandom(seed);
    
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    
    return arr;
  }

  private seededRandom(seed: number) {
    let x = Math.sin(seed++) * 10000;
    return () => {
      x = Math.sin(seed++) * 10000;
      return x - Math.floor(x);
    };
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

  setSeed(seed: number) {
    this.seed = seed;
  }

  getSeed(): number {
    return this.seed;
  }

  getData(): BacktestDataPoint[] {
    return [...this.data];
  }

  getDataCount(): number {
    return this.data.length;
  }
}