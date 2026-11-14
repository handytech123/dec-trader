import type { Request, Response } from 'express';
import { 
  validateScoreRequest, 
  validateSimpleScoreRequest,
  validateBatchScoreRequest,
  validateEvaluationQuery,
  validateEvaluationId,
  ValidationError,
  type ScoreRequest,
  type SimpleScoreRequest,
  type BatchScoreRequest,
  type EvaluationQuery,
  EvaluationIdSchema
} from '../src/validation/schemas';
import { createDefaultEngine, createScoringEngine } from '../src/scoring/engine';
import { storage } from '../server/storage';

// Validation helper for evaluation ID
function validateEvaluationId(id: string) {
  return EvaluationIdSchema.parse(id);
}

/**
 * Create a new project evaluation with comprehensive validation
 */
export async function createEvaluation(req: Request, res: Response) {
  try {
    // Validate input with comprehensive schema
    const validatedData = validateScoreRequest(req.body);
    
    // Create scoring engine (use config or default)
    let engine;
    try {
      engine = await createScoringEngine('./config/weights/v2.1.json');
    } catch {
      engine = createDefaultEngine();
    }
    
    // Convert validated data to engine input format
    const engineInput = {
      ...validatedData.features,
      projectName: validatedData.projectName,
      tokenSymbol: validatedData.symbol,
      blockchain: validatedData.blockchain || 'Unknown',
      category: validatedData.category
    };
    
    // Score the project using unified engine
    const score = engine.score(engineInput);
    
    // Store in database with unified scores
    const evaluationData = {
      projectName: validatedData.projectName,
      tokenSymbol: validatedData.symbol,
      blockchain: validatedData.blockchain,
      category: validatedData.category,
      // Map all individual features
      ...validatedData.features,
      // Store calculated category scores
      technologyScore: score.categories.technology.score,
      teamScore: score.categories.team.score,
      fundamentalTractionScore: score.categories.traction.score,
      tokenomicsScore: score.categories.tokenomics.score,
      marketQualityScore: score.categories.market.score,
      overallScore: score.overall
    };
    
    const evaluation = await storage.createProjectEvaluation(evaluationData);
    
    res.status(201).json({
      success: true,
      data: {
        evaluation,
        unifiedScore: score
      },
      message: "Evaluation completed using unified scoring engine v2.1"
    });
    
  } catch (error) {
    handleValidationError(error, res);
  }
}

/**
 * Create evaluation with simple validation (flexible feature set)
 */
export async function createSimpleEvaluation(req: Request, res: Response) {
  try {
    // Validate with flexible schema
    const validatedData = validateSimpleScoreRequest(req.body);
    
    // Create scoring engine
    let engine;
    try {
      engine = await createScoringEngine('./config/weights/v2.1.json');
    } catch {
      engine = createDefaultEngine();
    }
    
    // Try to map features to expected format, using defaults for missing values
    const engineInput = {
      // Technology & Innovation
      codeQuality: validatedData.features.codeQuality || 0,
      innovation: validatedData.features.innovation || 0,
      smartContracts: validatedData.features.smartContracts || 0,
      documentation: validatedData.features.documentation || 0,
      
      // Team & Transparency
      teamVerification: validatedData.features.teamVerification || 0,
      transparency: validatedData.features.transparency || 0,
      communityEngagement: validatedData.features.communityEngagement || 0,
      fundingTransparency: validatedData.features.fundingTransparency || 0,
      
      // Traction & Adoption
      activeUsers: validatedData.features.activeUsers || 0,
      partnerships: validatedData.features.partnerships || 0,
      realWorldAdoption: validatedData.features.realWorldAdoption || 0,
      tvlVolume: validatedData.features.tvlVolume || 0,
      transactionVolume: validatedData.features.transactionVolume || 0,
      
      // Tokenomics
      distributionFairness: validatedData.features.distributionFairness || 0,
      inflationMechanisms: validatedData.features.inflationMechanisms || 0,
      vestingSchedules: validatedData.features.vestingSchedules || 0,
      incentiveAlignment: validatedData.features.incentiveAlignment || 0,
      
      // Market & Liquidity
      whaleConcentration: validatedData.features.whaleConcentration || 0,
      exchangeFlows: validatedData.features.exchangeFlows || 0,
      stakingParticipation: validatedData.features.stakingParticipation || 0,
      
      // Risk & Compliance
      amlKyc: validatedData.features.amlKyc || 0,
      securityHistory: validatedData.features.securityHistory || 0,
      regulatoryCompliance: validatedData.features.regulatoryCompliance || 0,
      governanceProtection: validatedData.features.governanceProtection || 0,
      
      // Macroeconomic
      m2MoneySupply: validatedData.features.m2MoneySupply || 0,
      
      // Project metadata
      projectName: validatedData.features.projectName || validatedData.symbol,
      tokenSymbol: validatedData.symbol,
      blockchain: validatedData.features.blockchain || 'Unknown',
      category: validatedData.features.category || 'Unknown'
    };
    
    // Score the project
    const score = engine.score(engineInput);
    
    res.status(201).json({
      success: true,
      data: {
        unifiedScore: score,
        inputProcessed: Object.keys(validatedData.features).length + " features"
      },
      message: "Simple evaluation completed"
    });
    
  } catch (error) {
    handleValidationError(error, res);
  }
}

/**
 * Batch evaluation endpoint
 */
export async function createBatchEvaluations(req: Request, res: Response) {
  try {
    // Validate batch request
    const validatedData = validateBatchScoreRequest(req.body);
    
    // Create scoring engine
    let engine;
    try {
      engine = await createScoringEngine('./config/weights/v2.1.json');
    } catch {
      engine = createDefaultEngine();
    }
    
    const results = [];
    const errors = [];
    
    // Process each project
    for (const [index, project] of validatedData.projects.entries()) {
      try {
        const engineInput = {
          ...project.features,
          projectName: project.projectName,
          tokenSymbol: project.symbol,
          blockchain: project.blockchain || 'Unknown',
          category: project.category
        };
        
        const score = engine.score(engineInput);
        results.push({
          index,
          symbol: project.symbol,
          score
        });
      } catch (error) {
        errors.push({
          index,
          symbol: project.symbol,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }
    
    res.status(200).json({
      success: true,
      data: {
        results,
        errors,
        processed: results.length,
        failed: errors.length
      },
      message: `Batch evaluation completed: ${results.length} successful, ${errors.length} failed`
    });
    
  } catch (error) {
    handleValidationError(error, res);
  }
}

/**
 * Get evaluation by ID with validation
 */
export async function getEvaluation(req: Request, res: Response) {
  try {
    // Validate evaluation ID
    const evaluationId = validateEvaluationId(req.params.id);
    
    const evaluation = await storage.getProjectEvaluation(evaluationId);
    
    if (!evaluation) {
      return res.status(404).json({
        success: false,
        message: "Evaluation not found"
      });
    }
    
    res.json({
      success: true,
      data: evaluation
    });
    
  } catch (error) {
    handleValidationError(error, res);
  }
}

/**
 * Get all evaluations with query validation
 */
export async function getAllEvaluations(req: Request, res: Response) {
  try {
    // Validate query parameters
    const query = validateEvaluationQuery(req.query);
    
    // Get evaluations from storage (basic implementation)
    const allEvaluations = await storage.getAllProjectEvaluations();
    
    // Apply filters
    let filteredEvaluations = allEvaluations;
    
    if (query.category) {
      filteredEvaluations = filteredEvaluations.filter(
        evaluation => evaluation.category.toLowerCase() === query.category!.toLowerCase()
      );
    }
    
    if (query.minScore !== undefined) {
      filteredEvaluations = filteredEvaluations.filter(
        evaluation => (evaluation.overallScore || 0) >= query.minScore!
      );
    }
    
    if (query.maxScore !== undefined) {
      filteredEvaluations = filteredEvaluations.filter(
        evaluation => (evaluation.overallScore || 0) <= query.maxScore!
      );
    }
    
    // Apply pagination
    const startIndex = query.offset;
    const endIndex = startIndex + query.limit;
    const paginatedEvaluations = filteredEvaluations.slice(startIndex, endIndex);
    
    res.json({
      success: true,
      data: {
        evaluations: paginatedEvaluations,
        pagination: {
          total: filteredEvaluations.length,
          offset: query.offset,
          limit: query.limit,
          hasMore: endIndex < filteredEvaluations.length
        }
      }
    });
    
  } catch (error) {
    handleValidationError(error, res);
  }
}

/**
 * Centralized error handling for validation errors
 */
function handleValidationError(error: unknown, res: Response) {
  if (error instanceof ValidationError) {
    res.status(400).json({
      success: false,
      message: error.message,
      errors: error.errors,
      code: error.code
    });
  } else if (error instanceof Error) {
    console.error('Controller error:', error);
    res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
      code: 'INTERNAL_ERROR'
    });
  } else {
    console.error('Unknown error:', error);
    res.status(500).json({
      success: false,
      message: "An unexpected error occurred",
      code: 'UNKNOWN_ERROR'
    });
  }
}