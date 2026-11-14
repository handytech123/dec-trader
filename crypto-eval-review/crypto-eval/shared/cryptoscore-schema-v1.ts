import { z } from "zod";

// Enums for better type safety
export const MarketRegimeEnum = z.enum(["bull", "bear"]);
export const ConfidenceLevelEnum = z.enum(["High", "Medium", "Low", "VeryLow"]);
export const ProjectCategoryEnum = z.enum([
  "DeFi", "AI", "RWA", "GameFi", "Layer2", "Metaverse", 
  "DePIN", "Memecoins", "Privacy", "Oracles", "Infrastructure", "DEX", "Lending"
]);
export const ExchangeTypeEnum = z.enum(["CEX", "DEX"]);
export const QualityTierEnum = z.enum(["tier1", "tier2", "other"]);

// Meta information schema
export const MetaSchema = z.object({
  version: z.string().default("v1.0.0"),
  generated_at: z.string().datetime(),
  regime: MarketRegimeEnum,
  notes: z.string().optional(),
  confidence: z.object({
    level: ConfidenceLevelEnum,
    multiplier: z.number().min(0).max(1),
    missing_fields: z.array(z.string()).optional().default([])
  })
});

// Project basic information schema
export const ProjectSchema = z.object({
  symbol: z.string(),
  name: z.string(),
  chain: z.string(),
  address: z.string().optional(),
  website: z.string().url().optional(),
  categories: z.array(ProjectCategoryEnum).min(1),
  links: z.object({
    twitter: z.string().url().optional(),
    discord: z.string().url().optional(),
    github: z.string().url().optional(),
    docs: z.string().url().optional()
  }).optional()
});

// Market data schema
export const ExchangeSchema = z.object({
  name: z.string(),
  type: ExchangeTypeEnum,
  pairs: z.number().int().min(0).optional(),
  quality_tier: QualityTierEnum.optional()
});

export const MarketDataSchema = z.object({
  price_usd: z.number().min(0),
  market_cap_usd: z.number().min(0),
  circulating_supply: z.number().min(0).optional(),
  fully_diluted_valuation_usd: z.number().min(0).optional(),
  volume_24h_usd: z.number().min(0),
  avg_daily_spot_volume_30d_usd: z.number().min(0).optional(),
  rank: z.number().int().min(1),
  exchanges: z.array(ExchangeSchema).optional().default([]),
  momentum: z.object({
    change_7d_pct: z.number().optional(),
    change_30d_pct: z.number().optional()
  }).optional()
});

// Tokenomics schema
export const TokenomicsSchema = z.object({
  supply: z.object({
    max_supply: z.number().min(0).optional(),
    total_supply: z.number().min(0).optional(),
    circulating_supply: z.number().min(0).optional(),
    inflation_annual_pct: z.number().optional(),
    burn_mechanism: z.boolean().optional()
  }).optional(),
  vesting_unlocks: z.object({
    tokens_unlocking_30d: z.number().min(0),
    avg_price_usd: z.number().min(0),
    avg_daily_spot_volume_usd: z.number().min(0),
    unlock_value_usd: z.number().min(0).optional(),
    up_adv: z.number().min(0).optional()
  }).optional(),
  distribution: z.object({
    team_allocation_pct: z.number().min(0).max(100).optional(),
    investor_allocation_pct: z.number().min(0).max(100).optional(),
    public_allocation_pct: z.number().min(0).max(100).optional(),
    emissions_schedule_url: z.string().url().optional()
  }).optional(),
  float_concentration: z.object({
    top10_share_percent: z.number().min(0).max(100).optional(),
    cex_addresses_excluded: z.boolean().optional()
  }).optional()
});

// Governance and Security schema
export const GovernanceSecuritySchema = z.object({
  admin_is_multisig: z.boolean().optional(),
  multisig_signers: z.number().int().min(0).optional(),
  multisig_threshold: z.number().int().min(0).optional(),
  has_timelock: z.boolean().optional(),
  timelock_hours: z.number().min(0).optional(),
  upgradable_contracts: z.boolean().optional(),
  audit: z.object({
    audited: z.boolean().optional(),
    firms: z.array(z.string()).optional().default([]),
    reports: z.array(z.string().url()).optional().default([])
  }).optional()
});

// Category detail schemas
export const CategoryDetailSchema = z.object({
  technology_innovation: z.object({
    score: z.number().min(0).max(100),
    dev_activity_github: z.number().optional(),
    contributors: z.number().int().min(0).optional(),
    interoperability: z.string().optional()
  }).optional(),
  team_transparency: z.object({
    score: z.number().min(0).max(100),
    team_public: z.boolean().optional(),
    governance_model: z.string().optional()
  }).optional(),
  fundamental_traction: z.object({
    score: z.number().min(0).max(100),
    active_addresses: z.number().min(0).optional(),
    tx_volume_30d: z.number().min(0).optional(),
    dau_approx: z.number().min(0).optional()
  }).optional(),
  tokenomics_quality: z.object({
    score: z.number().min(0).max(100),
    up_adv_subscore: z.number().min(0).max(100).optional(),
    float_concentration_subscore: z.number().min(0).max(100).optional()
  }).optional(),
  market_access_liquidity: z.object({
    score: z.number().min(0).max(100),
    tier1_exchanges: z.number().int().min(0).optional(),
    total_pairs: z.number().int().min(0).optional()
  }).optional(),
  regulatory_risk: z.object({
    score: z.number().min(0).max(100),
    compliance_status: z.string().optional(),
    jurisdiction_risk: z.string().optional()
  }).optional()
});

// Overall scoring schema
export const ScoringSchema = z.object({
  overall_score: z.number().min(0).max(100),
  risk_level: z.enum(["Low", "Medium", "High", "Critical"]),
  recommendation: z.enum(["Strong Buy", "Buy", "Hold", "Sell", "Strong Sell"]),
  categories: CategoryDetailSchema,
  risk_factors: z.array(z.string()).default([]),
  key_strengths: z.array(z.string()).default([]),
  key_weaknesses: z.array(z.string()).default([])
});

// Main CryptoScore schema
export const CryptoScoreSchema = z.object({
  meta: MetaSchema,
  project: ProjectSchema,
  market_data: MarketDataSchema,
  tokenomics: TokenomicsSchema.optional(),
  governance_security: GovernanceSecuritySchema.optional(),
  scoring: ScoringSchema
});

// Type definitions
export type CryptoScoreEvaluation = z.infer<typeof CryptoScoreSchema>;
export type Meta = z.infer<typeof MetaSchema>;
export type Project = z.infer<typeof ProjectSchema>;
export type MarketData = z.infer<typeof MarketDataSchema>;
export type Tokenomics = z.infer<typeof TokenomicsSchema>;
export type GovernanceSecurity = z.infer<typeof GovernanceSecuritySchema>;
export type CategoryDetail = z.infer<typeof CategoryDetailSchema>;
export type Scoring = z.infer<typeof ScoringSchema>;
export type MarketRegime = z.infer<typeof MarketRegimeEnum>;
export type ConfidenceLevel = z.infer<typeof ConfidenceLevelEnum>;
export type ProjectCategory = z.infer<typeof ProjectCategoryEnum>;

// Helper functions
export function getConfidenceMultiplier(level: ConfidenceLevel): number {
  const multipliers = {
    High: 1.0,
    Medium: 0.9,
    Low: 0.75,
    VeryLow: 0.6
  };
  return multipliers[level];
}

export function determineRiskLevel(score: number): "Low" | "Medium" | "High" | "Critical" {
  if (score >= 80) return "Low";
  if (score >= 60) return "Medium";
  if (score >= 40) return "High";
  return "Critical";
}

export function getRecommendation(score: number, riskLevel: string): "Strong Buy" | "Buy" | "Hold" | "Sell" | "Strong Sell" {
  if (riskLevel === "Critical") return "Strong Sell";
  if (score >= 85) return "Strong Buy";
  if (score >= 70) return "Buy";
  if (score >= 50) return "Hold";
  if (score >= 35) return "Sell";
  return "Strong Sell";
}

// Validation function
export function validateCryptoScoreData(data: unknown): CryptoScoreEvaluation {
  return CryptoScoreSchema.parse(data);
}