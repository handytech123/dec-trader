import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, real, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Import the new CryptoScore v1 schema
export * from "./cryptoscore-schema-v1";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const projectEvaluations = pgTable("project_evaluations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectName: text("project_name").notNull(),
  tokenSymbol: text("token_symbol").notNull(),
  blockchain: text("blockchain"),
  category: text("category").notNull(),
  
  // Technology & Innovation (20pts)
  codeQuality: real("code_quality").notNull(),
  innovation: real("innovation").notNull(),
  smartContracts: real("smart_contracts").notNull(),
  documentation: real("documentation").notNull(),
  
  // Team & Transparency (15pts)
  teamVerification: real("team_verification").notNull(),
  transparency: real("transparency").notNull(),
  communityEngagement: real("community_engagement").notNull(),
  fundingTransparency: real("funding_transparency").notNull(),
  
  // Original form fields mapped to new categories
  activeUsers: real("active_users").notNull(),
  partnerships: real("partnerships").notNull(),
  realWorldAdoption: real("real_world_adoption").notNull(),
  tvlVolume: real("tvl_volume").notNull(),
  distributionFairness: real("distribution_fairness").notNull(),
  inflationMechanisms: real("inflation_mechanisms").notNull(),
  vestingSchedules: real("vesting_schedules").notNull(),
  incentiveAlignment: real("incentive_alignment").notNull(),
  m2MoneySupply: real("m2_money_supply").notNull(),
  whaleConcentration: real("whale_concentration").notNull(),
  exchangeFlows: real("exchange_flows").notNull(),
  transactionVolume: real("transaction_volume").notNull(),
  stakingParticipation: real("staking_participation").notNull(),
  amlKyc: real("aml_kyc").notNull(),
  securityHistory: real("security_history").notNull(),
  regulatoryCompliance: real("regulatory_compliance").notNull(),
  governanceProtection: real("governance_protection").notNull(),
  
  // Real-World Use Cases (New Category - Optional for now)
  realWorldUseCaseScore: real("real_world_use_case_score"),
  paymentInfrastructureScore: real("payment_infrastructure_score"),
  enterpriseAdoptionScore: real("enterprise_adoption_score"),
  industryApplicationsScore: real("industry_applications_score"),
  defiApplicationsScore: real("defi_applications_score"),
  
  // Enhanced scoring system (100-point framework v2.0)
  technologyScore: real("technology_score").default(0), // 15pts (reduced)
  teamScore: real("team_score").default(0), // 15pts (maintained)
  problemSolutionScore: real("problem_solution_score").default(0), // 15pts (NEW)
  realWorldUtilityScore: real("real_world_utility_score").default(0), // 15pts (refined)
  fundamentalTractionScore: real("fundamental_traction_score").default(0), // 15pts (split)
  speculativeTractionScore: real("speculative_traction_score").default(0), // 5pts (split)
  tokenomicsScore: real("tokenomics_score").default(0), // 15pts (maintained)
  marketQualityScore: real("market_quality_score").default(0), // 5pts (reduced, quality-focused)
  
  // Enhanced risk assessment framework (8 risk factors)
  supplyUnlockRisk: integer("supply_unlock_risk").default(0),
  liquidityRisk: integer("liquidity_risk").default(0),
  developmentRisk: integer("development_risk").default(0),
  regulatoryRisk: integer("regulatory_risk").default(0),
  centralizationRisk: integer("centralization_risk").default(0),
  concentrationRisk: integer("concentration_risk").default(0),
  governanceCaptureRisk: integer("governance_capture_risk").default(0), // NEW
  regulatoryJurisdictionRisk: integer("regulatory_jurisdiction_risk").default(0), // NEW
  riskScoreModifier: real("risk_score_modifier").default(0), // Overall risk impact
  overallScore: real("overall_score").default(0),
  realWorldScore: real("real_world_score").default(0),
  realWorldAnalysis: text("real_world_analysis"),
  
  riskLevel: text("risk_level").notNull(), // "low", "moderate", "high"
  narrativeSummary: text("narrative_summary").notNull(),
  
  createdAt: timestamp("created_at").defaultNow(),
});

// CoinPaprika format table for easier coin discovery
export const cryptoProjects = pgTable("crypto_projects", {
  id: text("id").primaryKey(), // CoinPaprika ID format (e.g., "btc-bitcoin")
  name: text("name").notNull(),
  symbol: text("symbol").notNull(),
  rank: integer("rank"),
  isNew: boolean("is_new").default(false),
  isActive: boolean("is_active").default(true),
  type: text("type").default("coin"),
  description: text("description"),
  openSource: boolean("open_source").default(false),
  startedAt: text("started_at"),
  developmentStatus: text("development_status"),
  hardwareWallet: boolean("hardware_wallet").default(false),
  proofType: text("proof_type"),
  orgStructure: text("org_structure"),
  hashAlgorithm: text("hash_algorithm"),
  
  // Market data (from tickers)
  price: real("price"),
  volume24h: real("volume_24h"),
  marketCap: real("market_cap"),
  circulatingSupply: real("circulating_supply"),
  totalSupply: real("total_supply"),
  maxSupply: real("max_supply"),
  percentChange24h: real("percent_change_24h"),
  percentChange7d: real("percent_change_7d"),
  percentChange30d: real("percent_change_30d"),
  athPrice: real("ath_price"),
  athDate: text("ath_date"),
  percentFromAth: real("percent_from_ath"),
  
  // JSON fields for complex data
  links: jsonb("links"), // websites, explorers, social media
  linksExtended: jsonb("links_extended"), // GitHub stats, social stats
  whitepaper: jsonb("whitepaper"), // link and thumbnail
  
  // Timestamps
  firstDataAt: text("first_data_at"),
  lastDataAt: text("last_data_at"),
  lastUpdated: timestamp("last_updated").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertProjectEvaluationSchema = createInsertSchema(projectEvaluations).omit({
  id: true,
  technologyScore: true,
  teamScore: true,
  tractionScore: true,
  tokenomicsScore: true,
  onChainScore: true,
  riskScore: true,
  problemSolutionScore: true,
  realWorldUtilityScore: true, 
  fundamentalTractionScore: true,
  speculativeTractionScore: true,
  marketQualityScore: true,
  governanceCaptureRisk: true,
  regulatoryJurisdictionRisk: true,
  overallScore: true,
  riskLevel: true,
  narrativeSummary: true,
  createdAt: true,
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertCryptoProjectSchema = createInsertSchema(cryptoProjects).omit({
  lastUpdated: true,
  createdAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type ProjectEvaluation = typeof projectEvaluations.$inferSelect;
export type InsertProjectEvaluation = z.infer<typeof insertProjectEvaluationSchema>;
export type CryptoProject = typeof cryptoProjects.$inferSelect;
export type InsertCryptoProject = z.infer<typeof insertCryptoProjectSchema>;
