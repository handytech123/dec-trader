import { z } from "zod";

// Base scoring feature schema (0-5 scale validation)
export const FeatureScoreSchema = z.number().min(0).max(5);

// Comprehensive score request schema
export const ScoreRequestSchema = z.object({
  symbol: z.string().min(1).max(10).regex(/^[A-Z0-9]+$/, "Symbol must be uppercase alphanumeric"),
  projectName: z.string().min(1).max(100),
  blockchain: z.string().optional(),
  category: z.string().min(1),
  features: z.object({
    // Technology & Innovation (required)
    codeQuality: FeatureScoreSchema,
    innovation: FeatureScoreSchema,
    smartContracts: FeatureScoreSchema,
    documentation: FeatureScoreSchema,
    
    // Team & Transparency (required)
    teamVerification: FeatureScoreSchema,
    transparency: FeatureScoreSchema,
    communityEngagement: FeatureScoreSchema,
    fundingTransparency: FeatureScoreSchema,
    
    // Traction & Adoption (required)
    activeUsers: FeatureScoreSchema,
    partnerships: FeatureScoreSchema,
    realWorldAdoption: FeatureScoreSchema,
    tvlVolume: FeatureScoreSchema,
    transactionVolume: FeatureScoreSchema,
    
    // Tokenomics (required)
    distributionFairness: FeatureScoreSchema,
    inflationMechanisms: FeatureScoreSchema,
    vestingSchedules: FeatureScoreSchema,
    incentiveAlignment: FeatureScoreSchema,
    
    // Market & Liquidity (required)
    whaleConcentration: FeatureScoreSchema,
    exchangeFlows: FeatureScoreSchema,
    stakingParticipation: FeatureScoreSchema,
    
    // Risk & Compliance (required)
    amlKyc: FeatureScoreSchema,
    securityHistory: FeatureScoreSchema,
    regulatoryCompliance: FeatureScoreSchema,
    governanceProtection: FeatureScoreSchema,
    
    // Macroeconomic (required)
    m2MoneySupply: FeatureScoreSchema
  })
});

// Simplified score request for basic evaluation
export const SimpleScoreRequestSchema = z.object({
  symbol: z.string().min(1).max(10).regex(/^[A-Z0-9]+$/),
  features: z.record(z.any()) // Flexible for any feature set
});

// Batch scoring request schema
export const BatchScoreRequestSchema = z.object({
  projects: z.array(ScoreRequestSchema).min(1).max(50), // Limit batch size
  version: z.string().optional().default("v2.1.0")
});

// Evaluation ID validation
export const EvaluationIdSchema = z.string().uuid("Invalid evaluation ID format");

// Query parameters for filtering evaluations
export const EvaluationQuerySchema = z.object({
  category: z.string().optional(),
  minScore: z.number().min(0).max(100).optional(),
  maxScore: z.number().min(0).max(100).optional(),
  confidence: z.enum(["High", "Medium", "Low", "VeryLow"]).optional(),
  limit: z.number().min(1).max(100).optional().default(20),
  offset: z.number().min(0).optional().default(0)
});

// Real-world analysis request schema
export const RealWorldAnalysisSchema = z.object({
  projectName: z.string().min(1).max(100),
  symbol: z.string().min(1).max(10).regex(/^[A-Z0-9]+$/)
});

// Predictive analytics request schema
export const PredictiveAnalyticsSchema = z.object({
  evaluationId: EvaluationIdSchema,
  analysisType: z.enum(["comprehensive", "price", "risk", "market"]).optional().default("comprehensive"),
  timeframe: z.enum(["7d", "30d", "90d"]).optional().default("30d")
});

// Schema for updating scoring configuration
export const ScoringConfigUpdateSchema = z.object({
  version: z.string().min(1),
  weights: z.object({
    technology: z.number().min(0).max(1),
    team: z.number().min(0).max(1),
    traction: z.number().min(0).max(1),
    tokenomics: z.number().min(0).max(1),
    market: z.number().min(0).max(1),
    risk: z.number().min(0).max(1)
  }).refine(
    (weights) => {
      const sum = Object.values(weights).reduce((acc, val) => acc + val, 0);
      return Math.abs(sum - 1.0) < 0.01; // Allow small floating point errors
    },
    { message: "Weights must sum to 1.0" }
  ),
  penalties: z.object({
    lowConfidence: z.number().min(0).max(1),
    riskMultiplier: z.number().min(0).max(1),
    concentrationThreshold: z.number().min(0).max(5)
  }).optional(),
  thresholds: z.object({
    strongBuy: z.number().min(0).max(100),
    buy: z.number().min(0).max(100),
    hold: z.number().min(0).max(100),
    sell: z.number().min(0).max(100)
  }).optional()
});

// Response schemas for API documentation and validation
export const ScoreResponseSchema = z.object({
  overall: z.number().min(0).max(100),
  confidence: z.enum(['High', 'Medium', 'Low', 'VeryLow']),
  categories: z.record(z.object({
    score: z.number().min(0).max(100),
    weight: z.number().min(0).max(1),
    details: z.record(z.any()).optional()
  })),
  riskFactors: z.array(z.string()),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  recommendation: z.enum(['Strong Buy', 'Buy', 'Hold', 'Sell', 'Strong Sell']),
  version: z.string()
});

export const ErrorResponseSchema = z.object({
  message: z.string(),
  errors: z.array(z.any()).optional(),
  code: z.string().optional()
});

// Validation helper functions
export function validateScoreRequest(data: unknown) {
  try {
    return ScoreRequestSchema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError("Invalid score request", error.errors);
    }
    throw error;
  }
}

export function validateSimpleScoreRequest(data: unknown) {
  try {
    return SimpleScoreRequestSchema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError("Invalid simple score request", error.errors);
    }
    throw error;
  }
}

export function validateBatchScoreRequest(data: unknown) {
  try {
    return BatchScoreRequestSchema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError("Invalid batch score request", error.errors);
    }
    throw error;
  }
}

export function validateEvaluationQuery(data: unknown) {
  try {
    return EvaluationQuerySchema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new ValidationError("Invalid query parameters", error.errors);
    }
    throw error;
  }
}

// Custom validation error class
export class ValidationError extends Error {
  public readonly errors: any[];
  public readonly code = 'VALIDATION_ERROR';

  constructor(message: string, errors: any[] = []) {
    super(message);
    this.name = 'ValidationError';
    this.errors = errors;
  }
}

// Type exports for TypeScript usage
export type ScoreRequest = z.infer<typeof ScoreRequestSchema>;
export type SimpleScoreRequest = z.infer<typeof SimpleScoreRequestSchema>;
export type BatchScoreRequest = z.infer<typeof BatchScoreRequestSchema>;
export type EvaluationQuery = z.infer<typeof EvaluationQuerySchema>;
export type RealWorldAnalysis = z.infer<typeof RealWorldAnalysisSchema>;
export type PredictiveAnalytics = z.infer<typeof PredictiveAnalyticsSchema>;
export type ScoringConfigUpdate = z.infer<typeof ScoringConfigUpdateSchema>;
export type ScoreResponse = z.infer<typeof ScoreResponseSchema>;
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;