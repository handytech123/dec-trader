/**
 * Enhanced Crypto Summary Service
 * Leverages CoinMarketCap descriptions and metadata for comprehensive project summaries
 * and real-world performance analysis
 */

import { CoinMarketCapService, CoinMarketCapMetadata } from './coinMarketCapService';

export interface CryptoSummary {
  projectName: string;
  symbol: string;
  description: string;
  primaryUseCase: string;
  realWorldApplications: string[];
  technologyOverview: string;
  targetMarket: string;
  competitorAnalysis: string;
  adoptionMetrics: {
    websiteTraffic: 'High' | 'Medium' | 'Low' | 'Unknown';
    socialPresence: 'Strong' | 'Moderate' | 'Weak' | 'Unknown';
    communitySize: 'Large' | 'Medium' | 'Small' | 'Unknown';
    partnershipLevel: 'Extensive' | 'Moderate' | 'Limited' | 'None';
  };
  riskFactors: string[];
  strengthsAndOpportunities: string[];
}

export interface RealWorldPerformance {
  useCaseValidation: {
    score: number; // 0-100
    evidence: string[];
    marketDemand: 'High' | 'Medium' | 'Low' | 'Unproven';
  };
  adoptionTraction: {
    score: number; // 0-100
    userBase: 'Growing' | 'Stable' | 'Declining' | 'Unknown';
    enterpriseAdoption: 'Strong' | 'Emerging' | 'Weak' | 'None';
    geographicReach: 'Global' | 'Regional' | 'Local' | 'Limited';
  };
  competitivePosition: {
    marketShare: 'Leading' | 'Established' | 'Emerging' | 'Niche';
    differentiationStrength: 'Strong' | 'Moderate' | 'Weak';
    competitiveMoat: string[];
  };
  sustainabilityFactors: {
    businessModel: 'Proven' | 'Developing' | 'Unproven';
    revenueStreams: string[];
    longTermViability: 'High' | 'Medium' | 'Low' | 'Speculative';
  };
}

export class CryptoSummaryService {

  /**
   * Generate comprehensive crypto summary from CoinMarketCap data
   */
  static async generateCryptoSummary(symbol: string, projectName: string): Promise<CryptoSummary | null> {
    try {
      // First get basic crypto data
      const cryptoData = await CoinMarketCapService.getCryptoBySymbol(symbol);
      if (!cryptoData) {
        console.log(`No CoinMarketCap data found for ${symbol}`);
        return null;
      }

      // Get detailed metadata including description
      const metadata = await CoinMarketCapService.getCryptoMetadata(cryptoData.id);
      if (!metadata || !metadata.description) {
        console.log(`No metadata or description found for ${symbol}`);
        return null;
      }

      return this.processCryptoDescription(metadata, projectName);
    } catch (error) {
      console.error('Error generating crypto summary:', error);
      return null;
    }
  }

  /**
   * Process CoinMarketCap description into structured summary
   */
  private static processCryptoDescription(metadata: CoinMarketCapMetadata, projectName: string): CryptoSummary {
    const description = metadata.description;
    const tags = metadata.tags || [];
    const category = metadata.category || 'Unknown';

    // Extract primary use case from description and tags
    const primaryUseCase = this.extractPrimaryUseCase(description, tags, category);
    
    // Extract real-world applications
    const realWorldApplications = this.extractRealWorldApplications(description, tags);
    
    // Generate technology overview
    const technologyOverview = this.extractTechnologyOverview(description);
    
    // Determine target market
    const targetMarket = this.extractTargetMarket(description, tags);
    
    // Analyze competitors mentioned
    const competitorAnalysis = this.extractCompetitorAnalysis(description);
    
    // Assess adoption metrics from available data
    const adoptionMetrics = this.assessAdoptionMetrics(metadata);
    
    // Identify risk factors
    const riskFactors = this.identifyRiskFactors(description, tags);
    
    // Extract strengths and opportunities
    const strengthsAndOpportunities = this.extractStrengthsAndOpportunities(description, tags);

    return {
      projectName,
      symbol: metadata.symbol,
      description: this.cleanDescription(description),
      primaryUseCase,
      realWorldApplications,
      technologyOverview,
      targetMarket,
      competitorAnalysis,
      adoptionMetrics,
      riskFactors,
      strengthsAndOpportunities
    };
  }

  /**
   * Analyze real-world performance based on CoinMarketCap data
   */
  static async analyzeRealWorldPerformance(symbol: string): Promise<RealWorldPerformance | null> {
    try {
      const cryptoData = await CoinMarketCapService.getCryptoBySymbol(symbol);
      if (!cryptoData) return null;

      const metadata = await CoinMarketCapService.getCryptoMetadata(cryptoData.id);
      if (!metadata) return null;

      return this.assessRealWorldPerformance(metadata, cryptoData);
    } catch (error) {
      console.error('Error analyzing real-world performance:', error);
      return null;
    }
  }

  /**
   * Extract primary use case from description and tags
   */
  private static extractPrimaryUseCase(description: string, tags: string[], category: string): string {
    const desc = description.toLowerCase();
    
    // DeFi use cases
    if (desc.includes('defi') || desc.includes('decentralized finance') || tags.some(t => t.toLowerCase().includes('defi'))) {
      if (desc.includes('lending') || desc.includes('borrow')) return 'Decentralized Lending Platform';
      if (desc.includes('dex') || desc.includes('exchange')) return 'Decentralized Exchange';
      if (desc.includes('yield') || desc.includes('farming')) return 'Yield Farming Protocol';
      if (desc.includes('liquidity')) return 'Liquidity Protocol';
      return 'DeFi Infrastructure';
    }

    // AI/ML use cases
    if (desc.includes('artificial intelligence') || desc.includes('machine learning') || tags.some(t => t.toLowerCase().includes('ai'))) {
      return 'AI/Machine Learning Platform';
    }

    // Gaming use cases
    if (desc.includes('gaming') || desc.includes('gamefi') || desc.includes('metaverse')) {
      return 'Blockchain Gaming Platform';
    }

    // Payment use cases
    if (desc.includes('payment') || desc.includes('transfer') || desc.includes('remittance')) {
      return 'Digital Payment Solution';
    }

    // Infrastructure use cases
    if (desc.includes('infrastructure') || desc.includes('layer') || desc.includes('scaling')) {
      return 'Blockchain Infrastructure';
    }

    // Default extraction from first sentence
    const firstSentence = description.split('.')[0];
    return firstSentence.length > 100 ? firstSentence.substring(0, 100) + '...' : firstSentence;
  }

  /**
   * Extract real-world applications from description
   */
  private static extractRealWorldApplications(description: string, tags: string[]): string[] {
    const applications: string[] = [];
    const desc = description.toLowerCase();

    // Financial services
    if (desc.includes('payment') || desc.includes('remittance') || desc.includes('bank')) {
      applications.push('Financial Services');
    }

    // Supply chain
    if (desc.includes('supply chain') || desc.includes('logistics') || desc.includes('tracking')) {
      applications.push('Supply Chain Management');
    }

    // Healthcare
    if (desc.includes('healthcare') || desc.includes('medical') || desc.includes('health')) {
      applications.push('Healthcare');
    }

    // Real estate
    if (desc.includes('real estate') || desc.includes('property') || desc.includes('rwa')) {
      applications.push('Real Estate');
    }

    // Enterprise
    if (desc.includes('enterprise') || desc.includes('business') || desc.includes('corporate')) {
      applications.push('Enterprise Solutions');
    }

    // Gaming/Entertainment
    if (desc.includes('gaming') || desc.includes('entertainment') || desc.includes('nft')) {
      applications.push('Gaming & Entertainment');
    }

    return applications.length > 0 ? applications : ['Emerging Use Cases'];
  }

  /**
   * Extract technology overview
   */
  private static extractTechnologyOverview(description: string): string {
    const techKeywords = [
      'blockchain', 'smart contract', 'consensus', 'proof of stake', 'proof of work',
      'layer 2', 'scaling', 'interoperability', 'cross-chain', 'oracle', 'api'
    ];

    const sentences = description.split('.');
    const techSentences = sentences.filter(sentence => 
      techKeywords.some(keyword => sentence.toLowerCase().includes(keyword))
    );

    if (techSentences.length > 0) {
      return techSentences.slice(0, 2).join('.').trim() + '.';
    }

    return 'Technology details not specified in available documentation.';
  }

  /**
   * Extract target market information
   */
  private static extractTargetMarket(description: string, tags: string[]): string {
    const desc = description.toLowerCase();
    
    if (desc.includes('enterprise') || desc.includes('institution') || desc.includes('corporate')) {
      return 'Enterprise & Institutional';
    }
    if (desc.includes('developer') || desc.includes('dapp') || desc.includes('protocol')) {
      return 'Developers & DApps';
    }
    if (desc.includes('consumer') || desc.includes('user') || desc.includes('retail')) {
      return 'Consumer & Retail';
    }
    if (desc.includes('defi') || desc.includes('trader') || desc.includes('investor')) {
      return 'DeFi & Trading';
    }

    return 'General Cryptocurrency Market';
  }

  /**
   * Extract competitor analysis
   */
  private static extractCompetitorAnalysis(description: string): string {
    // Look for mentions of other projects or comparisons
    const competitorKeywords = ['unlike', 'compared to', 'different from', 'alternative to'];
    const sentences = description.split('.');
    
    const competitorSentences = sentences.filter(sentence => 
      competitorKeywords.some(keyword => sentence.toLowerCase().includes(keyword))
    );

    if (competitorSentences.length > 0) {
      return competitorSentences[0].trim() + '.';
    }

    return 'Competitive positioning not explicitly mentioned in available documentation.';
  }

  /**
   * Assess adoption metrics from metadata
   */
  private static assessAdoptionMetrics(metadata: CoinMarketCapMetadata): CryptoSummary['adoptionMetrics'] {
    const websites = metadata.urls?.website?.length || 0;
    const socialLinks = (metadata.urls?.twitter?.length || 0) + (metadata.urls?.reddit?.length || 0);
    const communityLinks = (metadata.urls?.chat?.length || 0) + (metadata.urls?.message_board?.length || 0);

    return {
      websiteTraffic: websites > 0 ? 'Medium' : 'Unknown',
      socialPresence: socialLinks > 2 ? 'Strong' : socialLinks > 0 ? 'Moderate' : 'Unknown',
      communitySize: communityLinks > 1 ? 'Medium' : communityLinks > 0 ? 'Small' : 'Unknown',
      partnershipLevel: metadata.tags?.length > 5 ? 'Moderate' : 'Limited'
    };
  }

  /**
   * Identify risk factors from description
   */
  private static identifyRiskFactors(description: string, tags: string[]): string[] {
    const risks: string[] = [];
    const desc = description.toLowerCase();

    if (desc.includes('experimental') || desc.includes('beta') || desc.includes('early stage')) {
      risks.push('Early-stage technology risks');
    }
    if (desc.includes('regulatory') || desc.includes('compliance')) {
      risks.push('Regulatory uncertainty');
    }
    if (desc.includes('volatile') || desc.includes('speculative')) {
      risks.push('High volatility');
    }
    if (tags.some(t => t.toLowerCase().includes('meme'))) {
      risks.push('Speculative meme token characteristics');
    }

    return risks.length > 0 ? risks : ['Standard cryptocurrency risks apply'];
  }

  /**
   * Extract strengths and opportunities
   */
  private static extractStrengthsAndOpportunities(description: string, tags: string[]): string[] {
    const strengths: string[] = [];
    const desc = description.toLowerCase();

    if (desc.includes('first') || desc.includes('leading') || desc.includes('pioneer')) {
      strengths.push('Market leadership position');
    }
    if (desc.includes('scalable') || desc.includes('efficient')) {
      strengths.push('Scalable technology architecture');
    }
    if (desc.includes('partnership') || desc.includes('integration')) {
      strengths.push('Strategic partnerships and integrations');
    }
    if (desc.includes('open source') || desc.includes('community')) {
      strengths.push('Strong community and open development');
    }

    return strengths.length > 0 ? strengths : ['Innovation in blockchain technology'];
  }

  /**
   * Assess real-world performance
   */
  private static assessRealWorldPerformance(metadata: CoinMarketCapMetadata, cryptoData: any): RealWorldPerformance {
    const marketCap = cryptoData.quote?.USD?.market_cap || 0;
    const volume = cryptoData.quote?.USD?.volume_24h || 0;
    const rank = cryptoData.cmc_rank || 9999;

    // Use case validation score based on market metrics and description quality
    const useCaseScore = Math.min(100, Math.max(0, 
      (marketCap > 100000000 ? 30 : marketCap > 10000000 ? 20 : 10) +
      (volume > 1000000 ? 30 : volume > 100000 ? 20 : 10) +
      (rank < 100 ? 40 : rank < 500 ? 30 : rank < 1000 ? 20 : 10)
    ));

    // Adoption traction score
    const adoptionScore = Math.min(100, Math.max(0,
      (metadata.urls?.website?.length || 0) * 10 +
      (metadata.urls?.twitter?.length || 0) * 15 +
      (metadata.tags?.length || 0) * 5 +
      (rank < 200 ? 30 : rank < 1000 ? 20 : 10)
    ));

    return {
      useCaseValidation: {
        score: useCaseScore,
        evidence: this.generateUseCaseEvidence(metadata, cryptoData),
        marketDemand: useCaseScore > 70 ? 'High' : useCaseScore > 40 ? 'Medium' : 'Low'
      },
      adoptionTraction: {
        score: adoptionScore,
        userBase: volume > cryptoData.quote?.USD?.volume_24h * 0.8 ? 'Growing' : 'Stable',
        enterpriseAdoption: marketCap > 1000000000 ? 'Strong' : marketCap > 100000000 ? 'Emerging' : 'Weak',
        geographicReach: (metadata.urls?.website?.length || 0) > 1 ? 'Global' : 'Regional'
      },
      competitivePosition: {
        marketShare: rank < 50 ? 'Leading' : rank < 200 ? 'Established' : rank < 1000 ? 'Emerging' : 'Niche',
        differentiationStrength: metadata.description.length > 500 ? 'Strong' : 'Moderate',
        competitiveMoat: this.identifyCompetitiveMoat(metadata)
      },
      sustainabilityFactors: {
        businessModel: marketCap > 500000000 ? 'Proven' : marketCap > 50000000 ? 'Developing' : 'Unproven',
        revenueStreams: this.identifyRevenueStreams(metadata),
        longTermViability: useCaseScore > 60 && adoptionScore > 50 ? 'High' : 'Medium'
      }
    };
  }

  /**
   * Generate use case evidence
   */
  private static generateUseCaseEvidence(metadata: CoinMarketCapMetadata, cryptoData: any): string[] {
    const evidence: string[] = [];
    
    if (cryptoData.quote?.USD?.market_cap > 100000000) {
      evidence.push('Significant market capitalization indicates investor confidence');
    }
    if (cryptoData.quote?.USD?.volume_24h > 1000000) {
      evidence.push('High trading volume suggests active usage and liquidity');
    }
    if (metadata.urls?.website?.length > 0) {
      evidence.push('Active web presence with official documentation');
    }
    if (metadata.tags?.length > 3) {
      evidence.push('Multiple use case categories and market applications');
    }

    return evidence.length > 0 ? evidence : ['Limited public evidence of use case validation'];
  }

  /**
   * Identify competitive moat
   */
  private static identifyCompetitiveMoat(metadata: CoinMarketCapMetadata): string[] {
    const moats: string[] = [];
    const desc = metadata.description.toLowerCase();

    if (desc.includes('patent') || desc.includes('proprietary')) {
      moats.push('Intellectual property and patents');
    }
    if (desc.includes('network effect') || desc.includes('ecosystem')) {
      moats.push('Network effects and ecosystem');
    }
    if (desc.includes('first') || desc.includes('pioneer')) {
      moats.push('First-mover advantage');
    }
    if (desc.includes('partnership') || desc.includes('integration')) {
      moats.push('Strategic partnerships');
    }

    return moats.length > 0 ? moats : ['Technology innovation'];
  }

  /**
   * Identify revenue streams
   */
  private static identifyRevenueStreams(metadata: CoinMarketCapMetadata): string[] {
    const streams: string[] = [];
    const desc = metadata.description.toLowerCase();

    if (desc.includes('fee') || desc.includes('commission')) {
      streams.push('Transaction fees');
    }
    if (desc.includes('staking') || desc.includes('reward')) {
      streams.push('Staking rewards');
    }
    if (desc.includes('governance') || desc.includes('voting')) {
      streams.push('Governance token value');
    }

    return streams.length > 0 ? streams : ['Token appreciation'];
  }

  /**
   * Clean and format description
   */
  private static cleanDescription(description: string): string {
    return description
      .replace(/\n\s*\n/g, '\n\n') // Clean multiple newlines
      .replace(/\s+/g, ' ') // Clean multiple spaces
      .trim()
      .substring(0, 1000); // Limit length
  }
}