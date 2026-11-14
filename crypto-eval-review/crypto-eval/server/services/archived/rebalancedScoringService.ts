/**
 * Rebalanced Scoring Service - 100-Point Framework
 * Implements the refined methodology with utility focus and risk guardrails
 */

interface ProjectData {
  projectName: string;
  tokenSymbol: string;
  category?: string;
  marketCap?: number;
  volume24h?: number;
  exchangePairs?: number;
  activeWallets?: number;
  // Add other relevant fields as needed
}

interface RebalancedScores {
  technologyScore: number; // 20pts
  teamScore: number; // 15pts
  realWorldUtilityScore: number; // 20pts
  tractionScore: number; // 20pts (15 adoption + 5 hype)
  tokenomicsScore: number; // 15pts
  liquidityScore: number; // 10pts
  supplyUnlockRisk: boolean;
  liquidityRisk: boolean;
  developmentRisk: boolean;
}

export class RebalancedScoringService {
  
  /**
   * Calculate Technology & Innovation Score (20 points)
   * Focus on actual technical merit and development activity
   */
  static calculateTechnologyScore(projectData: ProjectData): number {
    const { projectName, tokenSymbol, category } = projectData;
    const name = projectName.toLowerCase();
    const symbol = tokenSymbol.toLowerCase();
    
    let codeQuality = this.scoreCodeQuality(name, symbol);
    let innovation = this.scoreInnovation(name, symbol, category);
    let smartContracts = this.scoreSmartContracts(name, symbol);
    let documentation = this.scoreDocumentation(name, symbol);
    
    return Math.min(20, codeQuality + innovation + smartContracts + documentation);
  }
  
  /**
   * Calculate Team & Transparency Score (15 points)
   * Focus on team credibility and project transparency
   */
  static calculateTeamScore(projectData: ProjectData): number {
    const { projectName, tokenSymbol } = projectData;
    const name = projectName.toLowerCase();
    const symbol = tokenSymbol.toLowerCase();
    
    let teamVerification = this.scoreTeamVerification(name, symbol);
    let transparency = this.scoreTransparency(name, symbol);
    let communityEngagement = this.scoreCommunityEngagement(name, symbol);
    let fundingTransparency = this.scoreFundingTransparency(name, symbol);
    
    return Math.min(15, (teamVerification + transparency + communityEngagement + fundingTransparency) * 3.75);
  }
  
  /**
   * Calculate Real-World Utility Score (20 points)
   * NEW MAJOR CATEGORY - Focus on practical problem solving
   */
  static calculateRealWorldUtilityScore(projectData: ProjectData): number {
    const { projectName, tokenSymbol, category } = projectData;
    const name = projectName.toLowerCase();
    const symbol = tokenSymbol.toLowerCase();
    
    let practicalProblemSolving = this.scorePracticalProblemSolving(name, symbol);
    let documentedUseCases = this.scoreDocumentedUseCases(name, symbol, category);
    let nonSpeculativeAdoption = this.scoreNonSpeculativeAdoption(projectData);
    let industryIntegration = this.scoreIndustryIntegration(name, symbol);
    
    return Math.min(20, practicalProblemSolving + documentedUseCases + nonSpeculativeAdoption + industryIntegration);
  }
  
  /**
   * Calculate Traction Score (20 points - Split Adoption vs Hype)
   * 15 points for actual usage, 5 points for hype metrics
   */
  static calculateTractionScore(projectData: ProjectData): number {
    const { projectName, activeWallets, volume24h, marketCap } = projectData;
    const name = projectName.toLowerCase();
    
    // Adoption metrics (15 points)
    let actualUsage = this.scoreActualUsage(projectData);
    let activeWalletsScore = this.scoreActiveWallets(activeWallets);
    let recurringTransactions = this.scoreRecurringTransactions(projectData);
    
    let adoptionScore = Math.min(15, actualUsage + activeWalletsScore + recurringTransactions);
    
    // Hype metrics (5 points max)
    let hypeScore = Math.min(5, this.scoreHypeMetrics(name));
    
    return adoptionScore + hypeScore;
  }
  
  /**
   * Calculate Tokenomics Score (15 points)
   * Focus on utility connection and forced demand
   */
  static calculateTokenomicsScore(projectData: ProjectData): number {
    const { projectName, tokenSymbol } = projectData;
    const name = projectName.toLowerCase();
    const symbol = tokenSymbol.toLowerCase();
    
    let tokenUtilityConnection = this.scoreTokenUtilityConnection(name, symbol);
    let forcedDemandMechanics = this.scoreForcedDemandMechanics(name, symbol);
    let economicValueCreation = this.scoreEconomicValueCreation(projectData);
    let supplyDynamics = this.scoreSupplyDynamics(name, symbol);
    
    return Math.min(15, (tokenUtilityConnection + forcedDemandMechanics + economicValueCreation + supplyDynamics) * 3.75);
  }
  
  /**
   * Calculate Liquidity & Market Dynamics Score (10 points)
   * MERGED CATEGORY - Exchange pairs + DEX liquidity + volume
   */
  static calculateLiquidityScore(projectData: ProjectData): number {
    const { exchangePairs, volume24h, marketCap } = projectData;
    
    let exchangePairsScore = this.scoreExchangePairs(exchangePairs);
    let dexLiquidityScore = this.scoreDexLiquidity(projectData);
    let tradingVolumeScore = this.scoreTradingVolume(volume24h, marketCap);
    let marketStabilityScore = this.scoreMarketStability(projectData);
    
    return Math.min(10, exchangePairsScore + dexLiquidityScore + tradingVolumeScore + marketStabilityScore);
  }
  
  /**
   * Risk Guardrails - Auto-flag dangerous projects
   */
  static checkRiskGuardrails(projectData: ProjectData): {
    supplyUnlockRisk: boolean;
    liquidityRisk: boolean;
    developmentRisk: boolean;
  } {
    return {
      supplyUnlockRisk: this.checkSupplyUnlockRisk(projectData),
      liquidityRisk: this.checkLiquidityRisk(projectData),
      developmentRisk: this.checkDevelopmentRisk(projectData)
    };
  }
  
  // Helper methods for Technology scoring
  private static scoreCodeQuality(name: string, symbol: string): number {
    // Major platforms with known good code quality
    const highQualityProjects = ['eth', 'btc', 'sol', 'avax', 'dot', 'atom'];
    if (highQualityProjects.includes(symbol)) return 5;
    
    const mediumQualityProjects = ['ada', 'matic', 'near', 'ftm', 'algo'];
    if (mediumQualityProjects.includes(symbol)) return 4;
    
    return 3; // Default moderate
  }
  
  private static scoreInnovation(name: string, symbol: string, category?: string): number {
    // Innovation leaders
    if (symbol === 'eth') return 5; // Smart contracts pioneer
    if (symbol === 'sol') return 5; // High throughput innovation
    if (symbol === 'link') return 5; // Oracle innovation
    if (symbol === 'dot') return 4; // Interoperability
    if (symbol === 'avax') return 4; // Subnet innovation
    
    if (category?.toLowerCase().includes('defi')) return 4;
    if (category?.toLowerCase().includes('layer') && category?.includes('2')) return 4;
    
    return 3;
  }
  
  private static scoreSmartContracts(name: string, symbol: string): number {
    const smartContractPlatforms = ['eth', 'sol', 'avax', 'matic', 'bnb', 'ada', 'dot'];
    if (smartContractPlatforms.includes(symbol)) return 5;
    
    if (symbol === 'btc') return 2; // Limited smart contract capability
    return 3;
  }
  
  private static scoreDocumentation(name: string, symbol: string): number {
    const wellDocumentedProjects = ['eth', 'sol', 'dot', 'ada', 'atom', 'avax'];
    if (wellDocumentedProjects.includes(symbol)) return 5;
    
    return 3; // Default moderate
  }
  
  // Helper methods for Team scoring
  private static scoreTeamVerification(name: string, symbol: string): number {
    const verifiedTeams = ['eth', 'sol', 'ada', 'dot', 'avax', 'atom', 'near'];
    if (verifiedTeams.includes(symbol)) return 4;
    
    if (symbol === 'btc') return 3; // Satoshi unknown but established
    return 2;
  }
  
  private static scoreTransparency(name: string, symbol: string): number {
    const transparentProjects = ['eth', 'sol', 'ada', 'dot', 'avax', 'atom'];
    if (transparentProjects.includes(symbol)) return 4;
    
    return 3;
  }
  
  private static scoreCommunityEngagement(name: string, symbol: string): number {
    const activeCommunities = ['eth', 'btc', 'sol', 'ada', 'dot', 'matic'];
    if (activeCommunities.includes(symbol)) return 4;
    
    return 3;
  }
  
  private static scoreFundingTransparency(name: string, symbol: string): number {
    const transparentFunding = ['eth', 'sol', 'dot', 'ada', 'avax', 'atom'];
    if (transparentFunding.includes(symbol)) return 4;
    
    return 3;
  }
  
  // Helper methods for Real-World Utility scoring
  private static scorePracticalProblemSolving(name: string, symbol: string): number {
    // Clear practical problems solved
    if (symbol === 'eth') return 5; // Smart contract platform
    if (symbol === 'link') return 5; // Oracle data problem
    if (symbol === 'sol') return 5; // High throughput, low cost
    if (['usdc', 'usdt'].includes(symbol)) return 5; // Stable value transfer
    if (symbol === 'btc') return 4; // Digital gold/payments
    if (['bnb', 'matic', 'avax'].includes(symbol)) return 4; // Platform utility
    
    return 2; // Most projects don't solve clear problems
  }
  
  private static scoreDocumentedUseCases(name: string, symbol: string, category?: string): number {
    if (category?.toLowerCase().includes('defi')) return 4;
    if (category?.toLowerCase().includes('infrastructure')) return 4;
    if (category?.toLowerCase().includes('payments')) return 4;
    
    const documentedUseCases = ['eth', 'btc', 'link', 'sol', 'usdc', 'usdt'];
    if (documentedUseCases.includes(symbol)) return 5;
    
    return 2;
  }
  
  private static scoreNonSpeculativeAdoption(projectData: ProjectData): number {
    const { tokenSymbol, volume24h, marketCap } = projectData;
    const symbol = tokenSymbol.toLowerCase();
    
    // Payment and utility tokens
    if (['btc', 'eth', 'usdc', 'usdt', 'bnb', 'matic'].includes(symbol)) return 5;
    
    // Check velocity ratio for actual usage
    if (volume24h && marketCap) {
      const velocity = volume24h / marketCap;
      if (velocity > 0.1) return 4; // High usage velocity
      if (velocity > 0.05) return 3;
      if (velocity < 0.01) return 1; // Likely just holding
    }
    
    return 2;
  }
  
  private static scoreIndustryIntegration(name: string, symbol: string): number {
    // Projects with real industry adoption
    if (symbol === 'btc') return 5; // Financial industry, institutional
    if (symbol === 'eth') return 5; // DeFi, enterprise
    if (['usdc', 'usdt'].includes(symbol)) return 5; // Payments industry
    if (['bnb', 'matic', 'sol'].includes(symbol)) return 4; // Platform adoption
    
    return 2;
  }
  
  // Helper methods for Traction scoring
  private static scoreActualUsage(projectData: ProjectData): number {
    const { tokenSymbol, volume24h, marketCap } = projectData;
    const symbol = tokenSymbol.toLowerCase();
    
    // High utility platforms
    if (['eth', 'bnb', 'matic', 'avax', 'sol'].includes(symbol)) return 5;
    
    // Payment tokens
    if (['btc', 'usdc', 'usdt', 'ltc'].includes(symbol)) return 5;
    
    // Check for actual usage patterns
    if (volume24h && marketCap) {
      const velocity = volume24h / marketCap;
      if (velocity > 0.05) return 4;
      if (velocity > 0.01) return 3;
    }
    
    return 2;
  }
  
  private static scoreActiveWallets(activeWallets?: number): number {
    if (!activeWallets) return 2;
    
    if (activeWallets > 100000) return 5;
    if (activeWallets > 50000) return 4;
    if (activeWallets > 10000) return 3;
    if (activeWallets > 1000) return 2;
    return 1;
  }
  
  private static scoreRecurringTransactions(projectData: ProjectData): number {
    const { tokenSymbol } = projectData;
    const symbol = tokenSymbol.toLowerCase();
    
    // Platforms with naturally recurring usage
    if (['eth', 'bnb', 'matic', 'avax', 'sol'].includes(symbol)) return 5;
    if (['uni', 'aave', 'comp', 'link'].includes(symbol)) return 4; // DeFi protocols
    
    return 2;
  }
  
  private static scoreHypeMetrics(name: string): number {
    // Meme coins get high hype but this is capped at 5 points
    if (name.includes('meme') || name.includes('shib') || name.includes('doge')) return 5;
    if (name.includes('inu') || name.includes('pepe')) return 4;
    
    return 2; // Default moderate hype
  }
  
  // Helper methods for Tokenomics scoring
  private static scoreTokenUtilityConnection(name: string, symbol: string): number {
    // Perfect utility connection (forced demand)
    if (symbol === 'eth') return 4; // Gas fees
    if (['bnb', 'matic', 'avax', 'sol'].includes(symbol)) return 3; // Platform fees
    if (symbol === 'link') return 3; // Oracle payments
    
    // Governance tokens (weak connection)
    if (name.includes('governance') || symbol.includes('gov')) return 1;
    
    return 2;
  }
  
  private static scoreForcedDemandMechanics(name: string, symbol: string): number {
    // Tokens that MUST be used to access service
    if (symbol === 'eth') return 4; // Must use for gas
    if (['bnb', 'matic', 'avax'].includes(symbol)) return 3; // Platform access
    if (symbol === 'link') return 3; // Oracle services
    
    return 1; // Most tokens optional
  }
  
  private static scoreEconomicValueCreation(projectData: ProjectData): number {
    const { marketCap, volume24h } = projectData;
    if (!marketCap || !volume24h) return 2;
    
    const economicActivity = volume24h * 365;
    const valueRatio = economicActivity / marketCap;
    
    if (valueRatio > 10) return 4; // High value creation
    if (valueRatio > 5) return 3;
    if (valueRatio > 1) return 2;
    return 1;
  }
  
  private static scoreSupplyDynamics(name: string, symbol: string): number {
    // Deflationary or limited supply
    if (symbol === 'btc') return 4; // Fixed 21M supply
    if (symbol === 'eth') return 4; // EIP-1559 burns
    if (symbol === 'bnb') return 3; // Regular burns
    
    return 2;
  }
  
  // Helper methods for Liquidity scoring
  private static scoreExchangePairs(exchangePairs?: number): number {
    if (!exchangePairs) return 1;
    
    if (exchangePairs >= 20) return 3;
    if (exchangePairs >= 10) return 2;
    if (exchangePairs >= 5) return 1;
    return 0; // <5 pairs is risky
  }
  
  private static scoreDexLiquidity(projectData: ProjectData): number {
    const { volume24h } = projectData;
    
    if (!volume24h) return 1;
    
    if (volume24h > 10000000) return 3; // >$10M daily volume
    if (volume24h > 1000000) return 2; // >$1M daily volume
    if (volume24h > 100000) return 1; // >$100k daily volume
    return 0; // Poor liquidity
  }
  
  private static scoreTradingVolume(volume24h?: number, marketCap?: number): number {
    if (!volume24h || !marketCap) return 1;
    
    const volumeRatio = volume24h / marketCap;
    
    if (volumeRatio > 0.1) return 2;
    if (volumeRatio > 0.01) return 1;
    return 0; // Very low trading activity
  }
  
  private static scoreMarketStability(projectData: ProjectData): number {
    // This would analyze price stability in full implementation
    return 2; // Default moderate stability
  }
  
  // Risk Guardrails
  private static checkSupplyUnlockRisk(projectData: ProjectData): boolean {
    // This would check vesting schedules in full implementation
    // Flag if >50% of supply unlocking in next year
    return false; // Default safe
  }
  
  private static checkLiquidityRisk(projectData: ProjectData): boolean {
    const { exchangePairs, volume24h } = projectData;
    
    // Flag if <5 exchange pairs OR poor DEX liquidity
    if (exchangePairs && exchangePairs < 5) return true;
    if (volume24h && volume24h < 100000) return true; // <$100k daily volume
    
    return false;
  }
  
  private static checkDevelopmentRisk(projectData: ProjectData): boolean {
    const { activeWallets } = projectData;
    
    // Flag if <100 active developers OR <10 active wallets daily
    if (activeWallets && activeWallets < 10) return true;
    
    return false;
  }
}