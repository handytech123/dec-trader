/**
 * Real-World Use Case Analysis Service
 * 
 * Evaluates cryptocurrency projects based on practical, measurable real-world adoption
 * and utility across key sectors: Payments, Enterprise, Supply Chain, Healthcare, DeFi
 */

interface RealWorldMetrics {
  // Payment Infrastructure (25 points)
  merchantAcceptance: number; // 0-5: Number of major merchants/platforms accepting the token
  paymentProcessors: number; // 0-5: Integration with payment processors (BitPay, Coinbase Commerce, etc.)
  crossBorderUsage: number; // 0-5: Evidence of cross-border payment adoption
  stablecoinUtility: number; // 0-5: For stablecoins - actual payment volume vs speculation
  bankingPartnerships: number; // 0-5: Partnerships with traditional financial institutions
  
  // Enterprise Adoption (25 points)
  corporateIntegration: number; // 0-5: Fortune 500/major companies using the blockchain
  governmentUsage: number; // 0-5: Government or public sector implementations
  institutionalHolding: number; // 0-5: Institutional investment and treasury holdings
  businessToolsIntegration: number; // 0-5: Integration with business software/ERP systems
  enterprisePartnerships: number; // 0-5: Strategic partnerships with enterprise tech companies
  
  // Industry Applications (25 points)
  supplyChainImplementation: number; // 0-5: Active supply chain tracking implementations
  healthcareUsage: number; // 0-5: Healthcare data management, drug traceability
  realEstateApplications: number; // 0-5: Property tokenization, record keeping
  identityVerification: number; // 0-5: Digital identity and credentialing systems
  carbonCreditsEnvironmental: number; // 0-5: Environmental and sustainability applications
  
  // DeFi & Financial Services (25 points)
  defiTvlUtilization: number; // 0-5: Total Value Locked in actual productive use
  lendingBorrowingVolume: number; // 0-5: Real lending/borrowing activity vs speculation
  insuranceApplications: number; // 0-5: Decentralized insurance implementations
  yieldFarmingProductivity: number; // 0-5: Productive yield farming vs pure speculation
  crossChainInteroperability: number; // 0-5: Multi-chain integrations enabling real utility
}

interface UseCaseEvidence {
  category: string;
  description: string;
  evidence: string[];
  adoptionLevel: 'Pilot' | 'Active' | 'Scaled' | 'Mainstream';
  geographicReach: 'Local' | 'Regional' | 'National' | 'Global';
}

interface RealWorldAnalysis {
  totalScore: number; // 0-100
  categoryScores: {
    paymentInfrastructure: number;
    enterpriseAdoption: number;
    industryApplications: number;
    defiFinancialServices: number;
  };
  useCaseLevel: 'Experimental' | 'Emerging' | 'Growing' | 'Established' | 'Mainstream';
  evidence: UseCaseEvidence[];
  strengths: string[];
  weaknesses: string[];
  adoptionTrend: 'Declining' | 'Stable' | 'Growing' | 'Accelerating';
  geographicDistribution: string[];
}

export class RealWorldUseCaseService {
  
  /**
   * Analyze real-world use cases for a cryptocurrency project
   */
  static async analyzeRealWorldUseCases(
    projectName: string, 
    symbol: string, 
    marketCap?: number,
    category?: string
  ): Promise<RealWorldAnalysis> {
    
    // Initialize metrics based on research patterns
    const metrics = await this.gatherRealWorldMetrics(projectName, symbol, category);
    
    // Calculate category scores
    const paymentInfrastructure = this.calculatePaymentScore(metrics);
    const enterpriseAdoption = this.calculateEnterpriseScore(metrics);
    const industryApplications = this.calculateIndustryScore(metrics);
    const defiFinancialServices = this.calculateDeFiScore(metrics);
    
    const totalScore = paymentInfrastructure + enterpriseAdoption + industryApplications + defiFinancialServices;
    
    // Determine use case level
    const useCaseLevel = this.determineUseCaseLevel(totalScore);
    
    // Generate evidence and insights
    const evidence = await this.generateUseCaseEvidence(projectName, symbol, metrics);
    const { strengths, weaknesses } = this.analyzeStrengthsWeaknesses(metrics);
    const adoptionTrend = this.determineAdoptionTrend(metrics, marketCap);
    const geographicDistribution = this.analyzeGeographicReach(metrics);
    
    return {
      totalScore,
      categoryScores: {
        paymentInfrastructure,
        enterpriseAdoption,
        industryApplications,
        defiFinancialServices,
      },
      useCaseLevel,
      evidence,
      strengths,
      weaknesses,
      adoptionTrend,
      geographicDistribution,
    };
  }
  
  /**
   * Gather real-world metrics based on project analysis
   */
  private static async gatherRealWorldMetrics(
    projectName: string, 
    symbol: string, 
    category?: string
  ): Promise<RealWorldMetrics> {
    
    // Base scoring logic based on well-known patterns
    const metrics: RealWorldMetrics = {
      // Payment Infrastructure
      merchantAcceptance: this.scoreByKnownPatterns(projectName, symbol, 'merchants'),
      paymentProcessors: this.scoreByKnownPatterns(projectName, symbol, 'processors'),
      crossBorderUsage: this.scoreByKnownPatterns(projectName, symbol, 'cross-border'),
      stablecoinUtility: this.scoreStablecoinUtility(projectName, symbol),
      bankingPartnerships: this.scoreByKnownPatterns(projectName, symbol, 'banking'),
      
      // Enterprise Adoption
      corporateIntegration: this.scoreCorporateIntegration(projectName, symbol),
      governmentUsage: this.scoreGovernmentUsage(projectName, symbol),
      institutionalHolding: this.scoreInstitutionalHolding(projectName, symbol),
      businessToolsIntegration: this.scoreByKnownPatterns(projectName, symbol, 'business-tools'),
      enterprisePartnerships: this.scoreEnterprisePartnerships(projectName, symbol),
      
      // Industry Applications
      supplyChainImplementation: this.scoreSupplyChainUsage(projectName, symbol),
      healthcareUsage: this.scoreHealthcareUsage(projectName, symbol),
      realEstateApplications: this.scoreRealEstateUsage(projectName, symbol),
      identityVerification: this.scoreIdentityUsage(projectName, symbol),
      carbonCreditsEnvironmental: this.scoreEnvironmentalUsage(projectName, symbol),
      
      // DeFi & Financial Services
      defiTvlUtilization: this.scoreDeFiTVL(projectName, symbol),
      lendingBorrowingVolume: this.scoreLendingBorrowing(projectName, symbol),
      insuranceApplications: this.scoreInsuranceUsage(projectName, symbol),
      yieldFarmingProductivity: this.scoreYieldFarming(projectName, symbol),
      crossChainInteroperability: this.scoreCrossChain(projectName, symbol, category),
    };
    
    return metrics;
  }
  
  /**
   * Score projects based on known real-world adoption patterns
   */
  private static scoreByKnownPatterns(projectName: string, symbol: string, category: string): number {
    const name = projectName.toLowerCase();
    const sym = symbol.toLowerCase();
    
    switch (category) {
      case 'merchants':
        // Major payment cryptocurrencies
        if (['bitcoin', 'btc'].some(term => name.includes(term) || sym === term)) return 5;
        if (['ethereum', 'eth'].some(term => name.includes(term) || sym === term)) return 4;
        if (['litecoin', 'ltc'].some(term => name.includes(term) || sym === term)) return 4;
        if (['bitcoin cash', 'bch'].some(term => name.includes(term) || sym === term)) return 3;
        if (['dogecoin', 'doge'].some(term => name.includes(term) || sym === term)) return 3;
        // Stablecoins for payments
        if (['usdc', 'usdt', 'dai', 'busd'].includes(sym)) return 4;
        return 1;
        
      case 'processors':
        // Well-integrated payment tokens
        if (['btc', 'eth', 'ltc', 'usdc', 'usdt'].includes(sym)) return 5;
        if (['bch', 'xrp', 'ada', 'dot'].includes(sym)) return 3;
        return 1;
        
      case 'cross-border':
        // Known for remittances and cross-border
        if (['xrp', 'xlm'].includes(sym)) return 5;
        if (['usdc', 'usdt'].includes(sym)) return 4;
        if (['btc', 'eth'].includes(sym)) return 3;
        return 1;
        
      case 'banking':
        // Banking partnerships
        if (['xrp', 'xlm'].includes(sym)) return 5;
        if (['usdc', 'usdt'].includes(sym)) return 4;
        if (['btc', 'eth'].includes(sym)) return 3;
        return 1;
        
      case 'business-tools':
        // Enterprise blockchain platforms
        if (['eth', 'bnb', 'ada', 'dot', 'avax'].includes(sym)) return 4;
        if (['btc', 'ltc'].includes(sym)) return 2;
        return 1;
        
      default:
        return 1;
    }
  }
  
  private static scoreStablecoinUtility(projectName: string, symbol: string): number {
    const sym = symbol.toLowerCase();
    const name = projectName.toLowerCase();
    
    // High utility stablecoins
    if (['usdc', 'usdt'].includes(sym)) return 5;
    if (['dai', 'frax', 'fei'].includes(sym)) return 4;
    if (name.includes('usd') || name.includes('stable')) return 3;
    return 1;
  }
  
  private static scoreCorporateIntegration(projectName: string, symbol: string): number {
    const sym = symbol.toLowerCase();
    
    // Known enterprise adoption
    if (['btc', 'eth'].includes(sym)) return 5; // Tesla, MicroStrategy, etc.
    if (['bnb', 'ada', 'dot'].includes(sym)) return 4;
    if (['ltc', 'bch', 'xrp'].includes(sym)) return 3;
    return 1;
  }
  
  private static scoreGovernmentUsage(projectName: string, symbol: string): number {
    const sym = symbol.toLowerCase();
    const name = projectName.toLowerCase();
    
    // Government adoption cases
    if (sym === 'btc') return 4; // El Salvador, Central African Republic
    if (['eth', 'ada', 'dot'].includes(sym)) return 3;
    if (name.includes('china') || name.includes('digital yuan')) return 5;
    return 1;
  }
  
  private static scoreInstitutionalHolding(projectName: string, symbol: string): number {
    const sym = symbol.toLowerCase();
    
    // Institutional holding patterns
    if (sym === 'btc') return 5; // Major institutional adoption
    if (sym === 'eth') return 4;
    if (['ada', 'dot', 'sol', 'avax'].includes(sym)) return 3;
    return 1;
  }
  
  private static scoreEnterprisePartnerships(projectName: string, symbol: string): number {
    const sym = symbol.toLowerCase();
    
    // Enterprise partnerships
    if (['eth', 'ada', 'dot', 'avax'].includes(sym)) return 4; // Strong enterprise focus
    if (['bnb', 'sol', 'matic'].includes(sym)) return 3;
    if (['btc', 'ltc'].includes(sym)) return 2;
    return 1;
  }
  
  private static scoreSupplyChainUsage(projectName: string, symbol: string): number {
    const name = projectName.toLowerCase();
    const sym = symbol.toLowerCase();
    
    // Supply chain focused projects
    if (name.includes('supply') || name.includes('chain') || name.includes('logistics')) return 4;
    if (['eth', 'ada', 'dot'].includes(sym)) return 3; // Platforms enabling supply chain
    if (name.includes('trade') || name.includes('shipping')) return 3;
    return 1;
  }
  
  private static scoreHealthcareUsage(projectName: string, symbol: string): number {
    const name = projectName.toLowerCase();
    
    // Healthcare focused projects
    if (name.includes('health') || name.includes('medical') || name.includes('pharma')) return 4;
    if (name.includes('data') && (name.includes('patient') || name.includes('record'))) return 3;
    return 1;
  }
  
  private static scoreRealEstateUsage(projectName: string, symbol: string): number {
    const name = projectName.toLowerCase();
    
    // Real estate projects
    if (name.includes('real estate') || name.includes('property') || name.includes('reit')) return 4;
    if (name.includes('land') || name.includes('mortgage')) return 3;
    return 1;
  }
  
  private static scoreIdentityUsage(projectName: string, symbol: string): number {
    const name = projectName.toLowerCase();
    
    // Identity focused projects
    if (name.includes('identity') || name.includes('id') || name.includes('passport')) return 4;
    if (name.includes('credential') || name.includes('verification')) return 3;
    return 1;
  }
  
  private static scoreEnvironmentalUsage(projectName: string, symbol: string): number {
    const name = projectName.toLowerCase();
    
    // Environmental projects
    if (name.includes('carbon') || name.includes('green') || name.includes('climate')) return 4;
    if (name.includes('energy') || name.includes('renewable')) return 3;
    if (name.includes('sustainability') || name.includes('environmental')) return 3;
    return 1;
  }
  
  private static scoreDeFiTVL(projectName: string, symbol: string): number {
    const sym = symbol.toLowerCase();
    const name = projectName.toLowerCase();
    
    // Major DeFi platforms
    if (['eth', 'bnb', 'avax', 'matic', 'ftm'].includes(sym)) return 5;
    if (['ada', 'dot', 'sol', 'luna', 'near'].includes(sym)) return 4;
    if (name.includes('defi') || name.includes('finance')) return 3;
    return 1;
  }
  
  private static scoreLendingBorrowing(projectName: string, symbol: string): number {
    const name = projectName.toLowerCase();
    const sym = symbol.toLowerCase();
    
    // Lending protocols
    if (name.includes('lend') || name.includes('borrow') || name.includes('compound')) return 4;
    if (name.includes('aave') || name.includes('maker') || sym === 'dai') return 4;
    if (['eth', 'bnb', 'avax'].includes(sym)) return 3;
    return 1;
  }
  
  private static scoreInsuranceUsage(projectName: string, symbol: string): number {
    const name = projectName.toLowerCase();
    
    // Insurance protocols
    if (name.includes('insurance') || name.includes('cover') || name.includes('protect')) return 4;
    if (name.includes('nexus') || name.includes('mutual')) return 3;
    return 1;
  }
  
  private static scoreYieldFarming(projectName: string, symbol: string): number {
    const name = projectName.toLowerCase();
    const sym = symbol.toLowerCase();
    
    // Yield farming platforms
    if (name.includes('yield') || name.includes('farm') || name.includes('harvest')) return 3;
    if (['eth', 'bnb', 'matic', 'avax'].includes(sym)) return 3;
    return 1;
  }
  
  private static scoreCrossChain(projectName: string, symbol: string, category?: string): number {
    const name = projectName.toLowerCase();
    const sym = symbol.toLowerCase();
    
    // Cross-chain protocols
    if (name.includes('bridge') || name.includes('cross') || name.includes('inter')) return 4;
    if (['dot', 'atom', 'avax', 'matic'].includes(sym)) return 4;
    if (['eth', 'bnb', 'ada'].includes(sym)) return 3;
    return 1;
  }
  
  private static calculatePaymentScore(metrics: RealWorldMetrics): number {
    return (
      metrics.merchantAcceptance +
      metrics.paymentProcessors +
      metrics.crossBorderUsage +
      metrics.stablecoinUtility +
      metrics.bankingPartnerships
    );
  }
  
  private static calculateEnterpriseScore(metrics: RealWorldMetrics): number {
    return (
      metrics.corporateIntegration +
      metrics.governmentUsage +
      metrics.institutionalHolding +
      metrics.businessToolsIntegration +
      metrics.enterprisePartnerships
    );
  }
  
  private static calculateIndustryScore(metrics: RealWorldMetrics): number {
    return (
      metrics.supplyChainImplementation +
      metrics.healthcareUsage +
      metrics.realEstateApplications +
      metrics.identityVerification +
      metrics.carbonCreditsEnvironmental
    );
  }
  
  private static calculateDeFiScore(metrics: RealWorldMetrics): number {
    return (
      metrics.defiTvlUtilization +
      metrics.lendingBorrowingVolume +
      metrics.insuranceApplications +
      metrics.yieldFarmingProductivity +
      metrics.crossChainInteroperability
    );
  }
  
  private static determineUseCaseLevel(totalScore: number): 'Experimental' | 'Emerging' | 'Growing' | 'Established' | 'Mainstream' {
    if (totalScore >= 80) return 'Mainstream';
    if (totalScore >= 60) return 'Established';
    if (totalScore >= 40) return 'Growing';
    if (totalScore >= 20) return 'Emerging';
    return 'Experimental';
  }
  
  private static async generateUseCaseEvidence(
    projectName: string, 
    symbol: string, 
    metrics: RealWorldMetrics
  ): Promise<UseCaseEvidence[]> {
    const evidence: UseCaseEvidence[] = [];
    
    // Payment evidence
    if (metrics.merchantAcceptance >= 3) {
      evidence.push({
        category: 'Payment Infrastructure',
        description: 'Merchant acceptance and payment processing',
        evidence: this.getPaymentEvidence(projectName, symbol),
        adoptionLevel: metrics.merchantAcceptance >= 4 ? 'Scaled' : 'Active',
        geographicReach: 'Global'
      });
    }
    
    // Enterprise evidence
    if (metrics.corporateIntegration >= 3) {
      evidence.push({
        category: 'Enterprise Adoption',
        description: 'Corporate and institutional integration',
        evidence: this.getEnterpriseEvidence(projectName, symbol),
        adoptionLevel: metrics.corporateIntegration >= 4 ? 'Scaled' : 'Active',
        geographicReach: 'Global'
      });
    }
    
    // DeFi evidence
    if (metrics.defiTvlUtilization >= 3) {
      evidence.push({
        category: 'DeFi Applications',
        description: 'Decentralized finance ecosystem',
        evidence: this.getDeFiEvidence(projectName, symbol),
        adoptionLevel: metrics.defiTvlUtilization >= 4 ? 'Scaled' : 'Active',
        geographicReach: 'Global'
      });
    }
    
    return evidence;
  }
  
  private static getPaymentEvidence(projectName: string, symbol: string): string[] {
    const sym = symbol.toLowerCase();
    const evidence = [];
    
    if (['btc', 'eth', 'ltc'].includes(sym)) {
      evidence.push('Accepted by major payment processors (BitPay, Coinbase Commerce)');
      evidence.push('Supported by major merchants and e-commerce platforms');
    }
    
    if (['usdc', 'usdt'].includes(sym)) {
      evidence.push('Used for cross-border payments and remittances');
      evidence.push('Integrated with traditional payment infrastructure');
    }
    
    if (['xrp', 'xlm'].includes(sym)) {
      evidence.push('Banking partnerships for cross-border settlements');
      evidence.push('Real-time payment processing implementations');
    }
    
    return evidence;
  }
  
  private static getEnterpriseEvidence(projectName: string, symbol: string): string[] {
    const sym = symbol.toLowerCase();
    const evidence = [];
    
    if (sym === 'btc') {
      evidence.push('Corporate treasury holdings (Tesla, MicroStrategy, Square)');
      evidence.push('Government adoption (El Salvador legal tender)');
    }
    
    if (sym === 'eth') {
      evidence.push('Enterprise blockchain platform adoptions');
      evidence.push('Smart contract implementations in business processes');
    }
    
    if (['ada', 'dot', 'avax'].includes(sym)) {
      evidence.push('Enterprise partnerships and pilot programs');
      evidence.push('Government and institutional blockchain initiatives');
    }
    
    return evidence;
  }
  
  private static getDeFiEvidence(projectName: string, symbol: string): string[] {
    const sym = symbol.toLowerCase();
    const evidence = [];
    
    if (['eth', 'bnb', 'avax'].includes(sym)) {
      evidence.push('Multi-billion dollar Total Value Locked (TVL)');
      evidence.push('Active lending, borrowing, and trading protocols');
    }
    
    if (['matic', 'ftm', 'near'].includes(sym)) {
      evidence.push('Cross-chain DeFi implementations');
      evidence.push('Yield farming and liquidity provision');
    }
    
    return evidence;
  }
  
  private static analyzeStrengthsWeaknesses(metrics: RealWorldMetrics): { strengths: string[]; weaknesses: string[] } {
    const strengths = [];
    const weaknesses = [];
    
    // Analyze each category
    const paymentScore = this.calculatePaymentScore(metrics);
    const enterpriseScore = this.calculateEnterpriseScore(metrics);
    const industryScore = this.calculateIndustryScore(metrics);
    const defiScore = this.calculateDeFiScore(metrics);
    
    if (paymentScore >= 15) strengths.push('Strong payment infrastructure adoption');
    else if (paymentScore <= 8) weaknesses.push('Limited payment use cases');
    
    if (enterpriseScore >= 15) strengths.push('Significant enterprise integration');
    else if (enterpriseScore <= 8) weaknesses.push('Minimal enterprise adoption');
    
    if (industryScore >= 15) strengths.push('Diverse industry applications');
    else if (industryScore <= 8) weaknesses.push('Limited industry-specific use cases');
    
    if (defiScore >= 15) strengths.push('Robust DeFi ecosystem');
    else if (defiScore <= 8) weaknesses.push('Underdeveloped DeFi applications');
    
    return { strengths, weaknesses };
  }
  
  private static determineAdoptionTrend(metrics: RealWorldMetrics, marketCap?: number): 'Declining' | 'Stable' | 'Growing' | 'Accelerating' {
    const totalScore = this.calculatePaymentScore(metrics) + 
                      this.calculateEnterpriseScore(metrics) + 
                      this.calculateIndustryScore(metrics) + 
                      this.calculateDeFiScore(metrics);
    
    // Simple heuristic based on market cap and use case scores
    if (totalScore >= 60 && marketCap && marketCap > 10000000000) return 'Accelerating';
    if (totalScore >= 40) return 'Growing';
    if (totalScore >= 20) return 'Stable';
    return 'Declining';
  }
  
  private static analyzeGeographicReach(metrics: RealWorldMetrics): string[] {
    const regions = [];
    
    if (metrics.merchantAcceptance >= 3 || metrics.paymentProcessors >= 3) {
      regions.push('Global payment networks');
    }
    
    if (metrics.governmentUsage >= 3) {
      regions.push('Government implementations');
    }
    
    if (metrics.crossBorderUsage >= 3) {
      regions.push('Cross-border corridors');
    }
    
    if (metrics.defiTvlUtilization >= 3) {
      regions.push('Global DeFi ecosystem');
    }
    
    return regions.length > 0 ? regions : ['Limited geographic reach'];
  }
}