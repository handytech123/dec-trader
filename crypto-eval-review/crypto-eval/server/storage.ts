import { type User, type InsertUser, type ProjectEvaluation, type InsertProjectEvaluation, type CryptoProject, type InsertCryptoProject } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createProjectEvaluation(evaluation: InsertProjectEvaluation): Promise<ProjectEvaluation>;
  getProjectEvaluation(id: string): Promise<ProjectEvaluation | undefined>;
  getAllProjectEvaluations(): Promise<ProjectEvaluation[]>;
  
  // CryptoProject methods for CoinPaprika format
  createCryptoProject(project: InsertCryptoProject): Promise<CryptoProject>;
  getCryptoProject(id: string): Promise<CryptoProject | undefined>;
  getCryptoProjectBySymbol(symbol: string): Promise<CryptoProject | undefined>;
  searchCryptoProjects(query: string): Promise<CryptoProject[]>;
  getAllCryptoProjects(): Promise<CryptoProject[]>;
  updateCryptoProject(id: string, updates: Partial<InsertCryptoProject>): Promise<CryptoProject | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private projectEvaluations: Map<string, ProjectEvaluation>;
  private cryptoProjects: Map<string, CryptoProject>;

  constructor() {
    this.users = new Map();
    this.projectEvaluations = new Map();
    this.cryptoProjects = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createProjectEvaluation(insertEvaluation: InsertProjectEvaluation): Promise<ProjectEvaluation> {
    const id = randomUUID();
    
    // Calculate category scores (average of sub-scores)
    const technologyScore = (insertEvaluation.codeQuality + insertEvaluation.innovation + 
                           insertEvaluation.smartContracts + insertEvaluation.documentation) / 4;
    
    const teamScore = (insertEvaluation.teamVerification + insertEvaluation.transparency + 
                      insertEvaluation.communityEngagement + insertEvaluation.fundingTransparency) / 4;
    
    const tractionScore = (insertEvaluation.activeUsers + insertEvaluation.partnerships + 
                          insertEvaluation.realWorldAdoption + insertEvaluation.tvlVolume) / 4;
    
    const tokenomicsScore = (insertEvaluation.distributionFairness + insertEvaluation.inflationMechanisms + 
                           insertEvaluation.vestingSchedules + insertEvaluation.incentiveAlignment + 
                           insertEvaluation.m2MoneySupply) / 5;
    
    const onChainScore = (insertEvaluation.whaleConcentration + insertEvaluation.exchangeFlows + 
                         insertEvaluation.transactionVolume + insertEvaluation.stakingParticipation) / 4;
    
    const riskScore = (insertEvaluation.amlKyc + insertEvaluation.securityHistory + 
                      insertEvaluation.regulatoryCompliance + insertEvaluation.governanceProtection) / 4;
    
    // Calculate weighted overall score
    const overallScore = (
      technologyScore * 0.20 +
      teamScore * 0.15 +
      tractionScore * 0.15 +
      tokenomicsScore * 0.15 +
      onChainScore * 0.15 +
      riskScore * 0.20
    ) * 10; // Convert to 0-100 scale
    
    // Determine risk level
    let riskLevel: string;
    if (overallScore >= 80) {
      riskLevel = "low";
    } else if (overallScore >= 60) {
      riskLevel = "moderate";
    } else {
      riskLevel = "high";
    }
    
    // Generate narrative summary
    const narrativeSummary = this.generateNarrativeSummary(
      overallScore, 
      { technologyScore, teamScore, tractionScore, tokenomicsScore, onChainScore, riskScore },
      riskLevel
    );
    
    const evaluation: ProjectEvaluation = {
      ...insertEvaluation,
      id,
      blockchain: insertEvaluation.blockchain || null,
      technologyScore,
      teamScore,
      tractionScore,
      tokenomicsScore,
      onChainScore,
      riskScore,
      overallScore,
      riskLevel,
      narrativeSummary,
      createdAt: new Date(),
    };
    
    this.projectEvaluations.set(id, evaluation);
    return evaluation;
  }

  async getProjectEvaluation(id: string): Promise<ProjectEvaluation | undefined> {
    return this.projectEvaluations.get(id);
  }

  async getAllProjectEvaluations(): Promise<ProjectEvaluation[]> {
    return Array.from(this.projectEvaluations.values());
  }

  private generateNarrativeSummary(
    overallScore: number, 
    categoryScores: Record<string, number>,
    riskLevel: string
  ): string {
    const highestCategory = Object.entries(categoryScores).reduce((a, b) => 
      categoryScores[a[0]] > categoryScores[b[0]] ? a : b
    );
    
    const lowestCategory = Object.entries(categoryScores).reduce((a, b) => 
      categoryScores[a[0]] < categoryScores[b[0]] ? a : b
    );

    const categoryNames: Record<string, string> = {
      technologyScore: "Technology & Innovation",
      teamScore: "Team & Transparency", 
      tractionScore: "Traction & Ecosystem",
      tokenomicsScore: "Tokenomics",
      onChainScore: "On-Chain Metrics",
      riskScore: "Risk & Compliance"
    };

    return `Overall Assessment: This project achieves a score of ${overallScore.toFixed(1)}/100, indicating ${riskLevel} risk levels. The project excels in ${categoryNames[highestCategory[0]]} (${(highestCategory[1] * 10).toFixed(1)}/10) but shows room for improvement in ${categoryNames[lowestCategory[0]]} (${(lowestCategory[1] * 10).toFixed(1)}/10). ${overallScore >= 70 ? 'Strong fundamentals with good potential for long-term success.' : overallScore >= 50 ? 'Moderate performance requiring careful risk assessment.' : 'Significant concerns requiring thorough due diligence.'}`;
  }

  // CryptoProject methods for CoinPaprika format
  async createCryptoProject(insertProject: InsertCryptoProject): Promise<CryptoProject> {
    const project: CryptoProject = {
      ...insertProject,
      lastUpdated: new Date(),
      createdAt: new Date(),
    };
    
    this.cryptoProjects.set(insertProject.id, project);
    return project;
  }

  async getCryptoProject(id: string): Promise<CryptoProject | undefined> {
    return this.cryptoProjects.get(id);
  }

  async getCryptoProjectBySymbol(symbol: string): Promise<CryptoProject | undefined> {
    return Array.from(this.cryptoProjects.values()).find(
      (project) => project.symbol.toLowerCase() === symbol.toLowerCase()
    );
  }

  async searchCryptoProjects(query: string): Promise<CryptoProject[]> {
    const searchTerm = query.toLowerCase();
    return Array.from(this.cryptoProjects.values()).filter(project => 
      project.name.toLowerCase().includes(searchTerm) ||
      project.symbol.toLowerCase().includes(searchTerm) ||
      project.id.toLowerCase().includes(searchTerm)
    );
  }

  async getAllCryptoProjects(): Promise<CryptoProject[]> {
    return Array.from(this.cryptoProjects.values());
  }

  async updateCryptoProject(id: string, updates: Partial<InsertCryptoProject>): Promise<CryptoProject | undefined> {
    const existing = this.cryptoProjects.get(id);
    if (!existing) return undefined;

    const updated: CryptoProject = {
      ...existing,
      ...updates,
      lastUpdated: new Date(),
    };
    
    this.cryptoProjects.set(id, updated);
    return updated;
  }

  exportState() {
    return {
      users: Array.from(this.users.entries()),
      projectEvaluations: Array.from(this.projectEvaluations.entries()),
      cryptoProjects: Array.from(this.cryptoProjects.entries()),
    }
  }

  importState(state: any) {
    if (state.users) this.users = new Map(state.users);
    if (state.projectEvaluations) this.projectEvaluations = new Map(state.projectEvaluations);
    if (state.cryptoProjects) this.cryptoProjects = new Map(state.cryptoProjects);
  }
}

export const storage = new MemStorage();
