/**
 * FRED (Federal Reserve Economic Data) API Service
 * Provides macroeconomic indicators for crypto market analysis
 */

export interface FREDSeries {
  id: string;
  realtime_start: string;
  realtime_end: string;
  title: string;
  observation_start: string;
  observation_end: string;
  frequency: string;
  frequency_short: string;
  units: string;
  units_short: string;
  seasonal_adjustment: string;
  seasonal_adjustment_short: string;
  last_updated: string;
  popularity: number;
  notes: string;
}

export interface FREDObservation {
  realtime_start: string;
  realtime_end: string;
  date: string;
  value: string;
}

export interface MacroIndicators {
  m2MoneySupply: {
    current: number;
    change_3m: number;
    change_6m: number;
    change_12m: number;
    trend: 'expanding' | 'contracting' | 'stable';
  };
  federalFundsRate: {
    current: number;
    change_3m: number;
    change_6m: number;
    trend: 'rising' | 'falling' | 'stable';
  };
  inflationRate: {
    current: number;
    change_3m: number;
    change_6m: number;
    trend: 'rising' | 'falling' | 'stable';
  };
  liquidityRegime: 'risk-on' | 'risk-off' | 'neutral';
  riskScore: number; // 0-100, higher = more favorable for crypto
  lastUpdated: string;
}

export class FREDService {
  private static readonly BASE_URL = 'https://api.stlouisfed.org/fred';
  private static readonly API_KEY = process.env.FRED_API_KEY;

  /**
   * Get series observations
   */
  static async getSeriesObservations(
    seriesId: string,
    limit: number = 100,
    sort_order: 'asc' | 'desc' = 'desc'
  ): Promise<FREDObservation[]> {
    if (!this.API_KEY) {
      console.log('FRED API key not configured');
      return [];
    }

    try {
      const params = new URLSearchParams({
        series_id: seriesId,
        api_key: this.API_KEY,
        file_type: 'json',
        limit: limit.toString(),
        sort_order
      });

      const response = await fetch(`${this.BASE_URL}/series/observations?${params}`);
      
      if (!response.ok) {
        throw new Error(`FRED API error: ${response.status}`);
      }

      const data = await response.json();
      return data.observations || [];
    } catch (error) {
      console.error('FRED series observations fetch error:', error);
      return [];
    }
  }

  /**
   * Get comprehensive macro indicators for crypto analysis
   */
  static async getMacroIndicators(): Promise<MacroIndicators> {
    try {
      // Fetch key economic indicators
      const [m2Data, fedRateData, inflationData] = await Promise.all([
        this.getSeriesObservations('M2SL', 24), // M2 Money Supply (monthly)
        this.getSeriesObservations('FEDFUNDS', 12), // Federal Funds Rate (monthly)
        this.getSeriesObservations('CPIAUCSL', 12) // Consumer Price Index (monthly)
      ]);

      // Process M2 Money Supply
      const m2Analysis = this.analyzeTimeSeries(m2Data, 'M2 Money Supply');
      
      // Process Federal Funds Rate
      const fedRateAnalysis = this.analyzeTimeSeries(fedRateData, 'Federal Funds Rate');
      
      // Process Inflation Rate (CPI)
      const inflationAnalysis = this.analyzeInflationData(inflationData);

      // Determine liquidity regime
      const liquidityRegime = this.determineLiquidityRegime(
        m2Analysis,
        fedRateAnalysis,
        inflationAnalysis
      );

      // Calculate overall risk score for crypto markets
      const riskScore = this.calculateCryptoRiskScore(
        m2Analysis,
        fedRateAnalysis,
        inflationAnalysis,
        liquidityRegime
      );

      return {
        m2MoneySupply: {
          current: m2Analysis.current,
          change_3m: m2Analysis.change_3m,
          change_6m: m2Analysis.change_6m,
          change_12m: m2Analysis.change_12m,
          trend: m2Analysis.trend
        },
        federalFundsRate: {
          current: fedRateAnalysis.current,
          change_3m: fedRateAnalysis.change_3m,
          change_6m: fedRateAnalysis.change_6m,
          trend: fedRateAnalysis.trend
        },
        inflationRate: {
          current: inflationAnalysis.current,
          change_3m: inflationAnalysis.change_3m,
          change_6m: inflationAnalysis.change_6m,
          trend: inflationAnalysis.trend
        },
        liquidityRegime,
        riskScore,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error('Macro indicators fetch error:', error);
      return this.getDefaultMacroIndicators();
    }
  }

  /**
   * Analyze time series data for trends and changes
   */
  private static analyzeTimeSeries(data: FREDObservation[], name: string) {
    if (data.length === 0) {
      return {
        current: 0,
        change_3m: 0,
        change_6m: 0,
        change_12m: 0,
        trend: 'stable' as const
      };
    }

    // Filter out missing values and sort by date
    const validData = data
      .filter(obs => obs.value !== '.' && obs.value !== '')
      .map(obs => ({
        date: new Date(obs.date),
        value: parseFloat(obs.value)
      }))
      .sort((a, b) => b.date.getTime() - a.date.getTime());

    if (validData.length === 0) {
      return {
        current: 0,
        change_3m: 0,
        change_6m: 0,
        change_12m: 0,
        trend: 'stable' as const
      };
    }

    const current = validData[0].value;
    const change_3m = validData.length > 3 ? 
      ((current - validData[3].value) / validData[3].value) * 100 : 0;
    const change_6m = validData.length > 6 ? 
      ((current - validData[6].value) / validData[6].value) * 100 : 0;
    const change_12m = validData.length > 12 ? 
      ((current - validData[12].value) / validData[12].value) * 100 : 0;

    // Determine trend based on recent changes
    let trend: 'expanding' | 'contracting' | 'stable' | 'rising' | 'falling';
    if (name.includes('Money Supply')) {
      trend = change_3m > 2 ? 'expanding' : change_3m < -2 ? 'contracting' : 'stable';
    } else {
      trend = change_3m > 0.5 ? 'rising' : change_3m < -0.5 ? 'falling' : 'stable';
    }

    return {
      current,
      change_3m,
      change_6m,
      change_12m,
      trend: trend as any
    };
  }

  /**
   * Analyze inflation data with YoY calculations
   */
  private static analyzeInflationData(data: FREDObservation[]) {
    if (data.length === 0) {
      return {
        current: 0,
        change_3m: 0,
        change_6m: 0,
        trend: 'stable' as const
      };
    }

    const validData = data
      .filter(obs => obs.value !== '.' && obs.value !== '')
      .map(obs => ({
        date: new Date(obs.date),
        value: parseFloat(obs.value)
      }))
      .sort((a, b) => b.date.getTime() - a.date.getTime());

    if (validData.length < 12) {
      return {
        current: 0,
        change_3m: 0,
        change_6m: 0,
        trend: 'stable' as const
      };
    }

    // Calculate year-over-year inflation rate with safety check
    const current = validData.length > 12 && validData[12]?.value ? 
      ((validData[0].value - validData[12].value) / validData[12].value) * 100 : 0;
    const change_3m = validData.length > 15 ? 
      (((validData[3].value - validData[15].value) / validData[15].value) * 100) - current : 0;
    const change_6m = validData.length > 18 ? 
      (((validData[6].value - validData[18].value) / validData[18].value) * 100) - current : 0;

    const trend: 'rising' | 'falling' | 'stable' = change_3m > 0.5 ? 'rising' : change_3m < -0.5 ? 'falling' : 'stable';

    return {
      current,
      change_3m,
      change_6m,
      trend
    };
  }

  /**
   * Determine overall liquidity regime
   */
  private static determineLiquidityRegime(
    m2Analysis: any,
    fedRateAnalysis: any,
    inflationAnalysis: any
  ): 'risk-on' | 'risk-off' | 'neutral' {
    let score = 0;

    // M2 expansion is positive for crypto
    if (m2Analysis.trend === 'expanding') score += 2;
    else if (m2Analysis.trend === 'contracting') score -= 2;

    // Lower rates are positive for crypto
    if (fedRateAnalysis.trend === 'falling') score += 2;
    else if (fedRateAnalysis.trend === 'rising') score -= 2;

    // Moderate inflation is neutral, extreme inflation is negative
    if (inflationAnalysis.current > 6 || inflationAnalysis.current < 0) score -= 1;

    if (score >= 2) return 'risk-on';
    if (score <= -2) return 'risk-off';
    return 'neutral';
  }

  /**
   * Calculate crypto-specific risk score
   */
  private static calculateCryptoRiskScore(
    m2Analysis: any,
    fedRateAnalysis: any,
    inflationAnalysis: any,
    liquidityRegime: string
  ): number {
    let score = 50; // Base score

    // M2 Money Supply impact (25 points)
    if (m2Analysis.trend === 'expanding') {
      score += Math.min(25, m2Analysis.change_6m * 2);
    } else if (m2Analysis.trend === 'contracting') {
      score += Math.max(-25, m2Analysis.change_6m * 2);
    }

    // Federal Funds Rate impact (25 points)
    if (fedRateAnalysis.current < 2) score += 20;
    else if (fedRateAnalysis.current < 5) score += 10;
    else if (fedRateAnalysis.current > 7) score -= 20;

    if (fedRateAnalysis.trend === 'falling') score += 5;
    else if (fedRateAnalysis.trend === 'rising') score -= 5;

    // Inflation impact (15 points)
    if (inflationAnalysis.current >= 2 && inflationAnalysis.current <= 4) score += 10;
    else if (inflationAnalysis.current > 6) score -= 15;
    else if (inflationAnalysis.current < 0) score -= 10;

    // Regime bonus (10 points)
    if (liquidityRegime === 'risk-on') score += 10;
    else if (liquidityRegime === 'risk-off') score -= 10;

    // Stability bonus (5 points)
    if (Math.abs(fedRateAnalysis.change_3m) < 0.5 && Math.abs(inflationAnalysis.change_3m) < 1) {
      score += 5;
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  }

  /**
   * Get default macro indicators when API is unavailable
   */
  private static getDefaultMacroIndicators(): MacroIndicators {
    return {
      m2MoneySupply: {
        current: 21000, // Approximate current M2 in billions
        change_3m: 0,
        change_6m: 0,
        change_12m: 5,
        trend: 'stable'
      },
      federalFundsRate: {
        current: 5.25, // Approximate current fed funds rate
        change_3m: 0,
        change_6m: 0,
        trend: 'stable'
      },
      inflationRate: {
        current: 3.2, // Approximate current inflation
        change_3m: 0,
        change_6m: 0,
        trend: 'stable'
      },
      liquidityRegime: 'neutral',
      riskScore: 50,
      lastUpdated: new Date().toISOString()
    };
  }
}