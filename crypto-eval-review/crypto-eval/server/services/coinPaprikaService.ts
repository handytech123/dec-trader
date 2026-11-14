export interface CoinPaprikaProject {
  id: string;
  name: string;
  symbol: string;
  rank: number;
  is_new: boolean;
  is_active: boolean;
  type: string;
  description?: string;
  message?: string;
  open_source: boolean;
  started_at?: string;
  development_status: string;
  hardware_wallet: boolean;
  proof_type: string;
  org_structure: string;
  hash_algorithm: string;
  links?: {
    explorer?: string[];
    facebook?: string[];
    reddit?: string[];
    source_code?: string[];
    website?: string[];
    youtube?: string[];
  };
  links_extended?: Array<{
    url: string;
    type: string;
    stats?: {
      subscribers?: number;
      contributors?: number;
      stars?: number;
      followers?: number;
    };
  }>;
  whitepaper?: {
    link: string;
    thumbnail: string;
  };
  first_data_at?: string;
  last_data_at?: string;
}

export interface CoinPaprikaTicker {
  id: string;
  name: string;
  symbol: string;
  rank: number;
  circulating_supply: number;
  total_supply: number;
  max_supply: number;
  beta_value: number;
  first_data_at: string;
  last_updated: string;
  quotes: {
    USD: {
      price: number;
      volume_24h: number;
      volume_24h_change_24h: number;
      market_cap: number;
      market_cap_change_24h: number;
      percent_change_15m: number;
      percent_change_30m: number;
      percent_change_1h: number;
      percent_change_6h: number;
      percent_change_12h: number;
      percent_change_24h: number;
      percent_change_7d: number;
      percent_change_30d: number;
      percent_change_1y: number;
      ath_price: number;
      ath_date: string;
      percent_from_price_ath: number;
    };
  };
}

export interface CoinPaprikaProjectInfo {
  project: CoinPaprikaProject;
  ticker: CoinPaprikaTicker;
}

export class CoinPaprikaService {
  private baseUrl = 'https://api.coinpaprika.com/v1';
  private apiKey?: string;

  constructor() {
    this.apiKey = process.env.COINPAPRIKA_API_KEY;
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Accept': 'application/json',
    };
    
    if (this.apiKey) {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    }
    
    return headers;
  }

  async searchCoin(query: string): Promise<CoinPaprikaProject[]> {
    try {
      const response = await fetch(
        `${this.baseUrl}/search?q=${encodeURIComponent(query)}&c=currencies&modifier=symbol_search&limit=10`,
        {
          headers: this.getHeaders()
        }
      );
      
      if (!response.ok) {
        throw new Error(`CoinPaprika API error: ${response.status}`);
      }
      
      const data = await response.json();
      return data.currencies || [];
    } catch (error) {
      console.error('Error searching coins:', error);
      throw error;
    }
  }

  async getCoinInfo(coinId: string): Promise<CoinPaprikaProject | null> {
    try {
      const response = await fetch(`${this.baseUrl}/coins/${coinId}`, {
        headers: this.getHeaders()
      });
      
      if (!response.ok) {
        if (response.status === 404) {
          console.log(`Coin not found: ${coinId}`);
          return null;
        }
        throw new Error(`CoinPaprika API error: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error fetching coin info:', error);
      if (error instanceof TypeError && error.message.includes('fetch')) {
        // Network error - return null instead of throwing
        console.log('Network error, skipping coin:', coinId);
        return null;
      }
      throw error;
    }
  }

  async getCoinTicker(coinId: string): Promise<CoinPaprikaTicker | null> {
    try {
      const response = await fetch(`${this.baseUrl}/tickers/${coinId}`, {
        headers: this.getHeaders()
      });
      
      if (!response.ok) {
        if (response.status === 404) {
          console.log(`Ticker not found: ${coinId}`);
          return null;
        }
        throw new Error(`CoinPaprika API error: ${response.status}`);
      }
      
      return await response.json();
    } catch (error) {
      console.error('Error fetching coin ticker:', error);
      if (error instanceof TypeError && error.message.includes('fetch')) {
        // Network error - return null instead of throwing
        console.log('Network error, skipping ticker:', coinId);
        return null;
      }
      throw error;
    }
  }

  async getProjectInfo(coinId: string): Promise<CoinPaprikaProjectInfo | null> {
    try {
      const [project, ticker] = await Promise.all([
        this.getCoinInfo(coinId),
        this.getCoinTicker(coinId)
      ]);
      
      // If either project or ticker is null, return null
      if (!project || !ticker) {
        console.log(`Incomplete data for coin: ${coinId}`);
        return null;
      }
      
      return { project, ticker };
    } catch (error) {
      console.error('Error fetching project info:', error);
      return null; // Return null instead of throwing
    }
  }

  // Analyze project data to suggest evaluation scores
  analyzeProjectData(projectInfo: CoinPaprikaProjectInfo): Partial<Record<string, number>> {
    const { project, ticker } = projectInfo;
    const suggestions: Partial<Record<string, number>> = {};

    // Technology & Innovation analysis (Much more conservative)
    if (project.open_source) {
      suggestions.codeQuality = Math.min(3.5, 2.5 + (project.links_extended?.find(l => l.type === 'source_code')?.stats?.stars || 0) / 15000); // Reduced
    }
    
    suggestions.documentation = project.whitepaper ? 3.2 : 2.5; // Reduced from 8/5
    suggestions.innovation = project.development_status === 'Working product' ? 3.0 : 2.2; // Reduced from 7/5
    suggestions.smartContracts = project.type === 'coin' ? 3.2 : 2.8; // Reduced from 8/6

    // Team & Transparency analysis (Much more conservative)
    const hasWebsite = project.links?.website && project.links.website.length > 0;
    const hasSocialMedia = (project.links?.facebook?.length || 0) + (project.links?.reddit?.length || 0) > 0;
    suggestions.transparency = hasWebsite && hasSocialMedia ? 3.0 : 2.5; // Reduced from 7/5
    suggestions.teamVerification = 2.8; // Reduced from 7
    suggestions.communityEngagement = project.links_extended?.find(l => l.type === 'reddit')?.stats?.subscribers ? 
      Math.min(3.2, 2.0 + Math.log10((project.links_extended.find(l => l.type === 'reddit')?.stats?.subscribers || 1000) / 1000) * 0.3) : 2.2; // Much more conservative
    suggestions.fundingTransparency = project.open_source ? 2.8 : 2.3; // Reduced from 7/5

    // Traction & Ecosystem analysis (Much more conservative)
    if (ticker.rank <= 10) suggestions.activeUsers = 3.8; // Reduced from 9
    else if (ticker.rank <= 50) suggestions.activeUsers = 3.0; // Reduced from 7
    else if (ticker.rank <= 200) suggestions.activeUsers = 2.5; // Reduced from 6
    else suggestions.activeUsers = 2.0; // Reduced from 4

    suggestions.partnerships = ticker.rank <= 50 ? 3.0 : 2.3; // Reduced from 7/5
    suggestions.realWorldAdoption = ticker.rank <= 20 ? 3.2 : 2.5; // Reduced from 8/6
    suggestions.tvlVolume = Math.min(3.5, Math.max(1.8, Math.log10(ticker.quotes.USD.volume_24h) - 6)); // Much more conservative

    // Tokenomics analysis (Much more conservative)
    const maxSupply = ticker.max_supply;
    const totalSupply = ticker.total_supply;
    suggestions.distributionFairness = maxSupply ? 3.0 : 2.8; // Reduced from 7/6
    suggestions.inflationMechanisms = maxSupply && totalSupply < maxSupply ? 3.0 : 2.8; // Reduced from 7/6
    suggestions.vestingSchedules = project.started_at ? 2.8 : 2.3; // Reduced from 7/5
    suggestions.incentiveAlignment = project.open_source ? 2.8 : 2.3; // Reduced from 7/5

    // On-Chain Metrics analysis (Much more conservative)
    const marketCap = ticker.quotes.USD.market_cap;
    if (marketCap > 10000000000) suggestions.transactionVolume = 3.2; // Reduced from 8
    else if (marketCap > 1000000000) suggestions.transactionVolume = 2.8; // Reduced from 7
    else if (marketCap > 100000000) suggestions.transactionVolume = 2.5; // Reduced from 6
    else suggestions.transactionVolume = 2.0; // Reduced from 4

    suggestions.whaleConcentration = ticker.rank <= 10 ? 2.5 : 3.2; // Reduced from 6/8
    suggestions.exchangeFlows = ticker.rank <= 100 ? 2.8 : 2.3; // Reduced from 7/5
    suggestions.stakingParticipation = project.proof_type?.includes('Stake') ? 3.2 : 2.0; // Reduced from 8/4

    // Risk & Compliance analysis (Much more conservative)
    suggestions.amlKyc = ticker.rank <= 50 ? 3.0 : 2.5; // Reduced from 7/5
    suggestions.securityHistory = project.is_active && !project.is_new ? 3.0 : 2.5; // Reduced from 7/5
    suggestions.regulatoryCompliance = project.development_status === 'Working product' ? 3.0 : 2.5; // Reduced from 7/5
    suggestions.governanceProtection = project.org_structure === 'Decentralized' ? 3.0 : 2.5; // Reduced from 7/5

    // Ensure all required fields have values (fill missing fields with defaults)
    const requiredFields = [
      'codeQuality', 'innovation', 'smartContracts', 'documentation',
      'teamVerification', 'transparency', 'communityEngagement', 'fundingTransparency',
      'activeUsers', 'partnerships', 'realWorldAdoption', 'tvlVolume',
      'distributionFairness', 'inflationMechanisms', 'vestingSchedules', 'incentiveAlignment',
      'whaleConcentration', 'exchangeFlows', 'transactionVolume', 'stakingParticipation',
      'amlKyc', 'securityHistory', 'regulatoryCompliance', 'governanceProtection'
    ];

    requiredFields.forEach(field => {
      if (!(field in suggestions)) {
        suggestions[field] = 2.5; // Default conservative score for missing fields (reduced from 5)
      }
    });

    return suggestions;
  }

  /**
   * Generate comprehensive project synopsis
   */
  generateProjectSynopsis(projectInfo: CoinPaprikaProjectInfo): {
    overview: string;
    network: string;
    category: string;
    keyMetrics: {
      marketCap: string;
      rank: number;
      volume24h: string;
      priceChange: string;
    };
    technicalDetails: {
      consensus: string;
      isOpenSource: boolean;
      hardwareWallet: boolean;
    };
    narrative: string;
  } {
    const { project, ticker } = projectInfo;
    const quotes = ticker.quotes?.USD;
    
    // Determine network/blockchain
    let network = 'Native Blockchain';
    if (project.type === 'token') {
      network = 'Multi-chain Token';
    }
    
    // Common blockchain mappings
    const networkMappings: Record<string, string> = {
      'btc': 'Bitcoin Network',
      'eth': 'Ethereum Network', 
      'bnb': 'BNB Smart Chain',
      'ada': 'Cardano Network',
      'dot': 'Polkadot Network',
      'sol': 'Solana Network',
      'avax': 'Avalanche Network',
      'matic': 'Polygon Network',
      'atom': 'Cosmos Network',
      'near': 'NEAR Protocol',
      'ftm': 'Fantom Network',
      'algo': 'Algorand Network',
      'xtz': 'Tezos Network',
      'one': 'Harmony Network',
      'luna': 'Terra Network'
    };
    
    if (networkMappings[project.symbol?.toLowerCase()]) {
      network = networkMappings[project.symbol?.toLowerCase()];
    }
    
    // Determine category based on name and description
    let category = 'Cryptocurrency';
    const name = project.name?.toLowerCase() || '';
    const symbol = project.symbol?.toLowerCase() || '';
    const description = project.description?.toLowerCase() || '';
    
    if (name.includes('stablecoin') || ['usdt', 'usdc', 'dai', 'busd'].includes(symbol)) {
      category = 'Stablecoin';
    } else if (name.includes('defi') || description.includes('defi')) {
      category = 'DeFi Protocol';
    } else if (name.includes('nft') || description.includes('nft')) {
      category = 'NFT Platform';
    } else if (name.includes('game') || description.includes('gaming')) {
      category = 'GameFi/Gaming';
    } else if (name.includes('metaverse') || description.includes('virtual')) {
      category = 'Metaverse';
    } else if (name.includes('ai') || description.includes('artificial intelligence')) {
      category = 'AI/Machine Learning';
    } else if (project.type === 'token') {
      category = 'Utility Token';
    } else if (['btc', 'eth', 'ada', 'dot', 'sol'].includes(symbol)) {
      category = 'Layer 1 Blockchain';
    }
    
    // Format key metrics
    const keyMetrics = {
      marketCap: quotes?.market_cap ? `$${(quotes.market_cap / 1000000000).toFixed(2)}B` : 'N/A',
      rank: ticker.rank || 0,
      volume24h: quotes?.volume_24h ? `$${(quotes.volume_24h / 1000000).toFixed(1)}M` : 'N/A',
      priceChange: quotes?.percent_change_24h ? `${quotes.percent_change_24h > 0 ? '+' : ''}${quotes.percent_change_24h.toFixed(2)}%` : 'N/A'
    };
    
    // Technical details
    const technicalDetails = {
      consensus: project.proof_type || 'Unknown',
      isOpenSource: project.open_source || false,
      hardwareWallet: project.hardware_wallet || false
    };
    
    // Generate narrative summary
    const narrative = this.generateNarrativeSummary(project, ticker, category, network, keyMetrics);
    
    return {
      overview: project.description || `${project.name} (${project.symbol}) is a ${category.toLowerCase()} ${project.type === 'coin' ? 'with its own blockchain' : 'operating on various networks'}.`,
      network,
      category,
      keyMetrics,
      technicalDetails,
      narrative
    };
  }

  /**
   * Generate narrative summary for the project
   */
  private generateNarrativeSummary(project: CoinPaprikaProject, ticker: CoinPaprikaTicker, category: string, network: string, keyMetrics: any): string {
    const name = project.name;
    const symbol = project.symbol;
    const rank = ticker.rank;
    
    let narrative = `${name} (${symbol}) is a ${category.toLowerCase()} `;
    
    if (network.includes('Native') || network.includes('Network')) {
      narrative += `operating on the ${network}. `;
    } else {
      narrative += `functioning as a ${network.toLowerCase()}. `;
    }
    
    if (rank && rank <= 10) {
      narrative += `As a top-10 cryptocurrency by market capitalization, it represents one of the most established projects in the space. `;
    } else if (rank && rank <= 50) {
      narrative += `Ranked #${rank} by market capitalization, it maintains a strong position among leading cryptocurrencies. `;
    } else if (rank && rank <= 200) {
      narrative += `With a market ranking of #${rank}, it has achieved significant recognition in the cryptocurrency ecosystem. `;
    } else if (rank) {
      narrative += `Currently ranked #${rank} by market cap, it represents an emerging project in the cryptocurrency landscape. `;
    }
    
    // Add market performance context
    if (keyMetrics.marketCap !== 'N/A') {
      narrative += `The project maintains a market capitalization of ${keyMetrics.marketCap} `;
      if (keyMetrics.volume24h !== 'N/A') {
        narrative += `with daily trading volume of ${keyMetrics.volume24h}. `;
      }
    }
    
    // Add category-specific context
    if (category === 'Layer 1 Blockchain') {
      narrative += `As a layer 1 blockchain, it provides the foundational infrastructure for decentralized applications and smart contracts. `;
    } else if (category === 'DeFi Protocol') {
      narrative += `The protocol focuses on decentralized finance applications, enabling users to access financial services without traditional intermediaries. `;
    } else if (category === 'Stablecoin') {
      narrative += `As a stablecoin, it aims to maintain price stability and serve as a reliable store of value for cryptocurrency transactions. `;
    } else if (category === 'Utility Token') {
      narrative += `The token provides utility within its ecosystem, enabling access to platform features and services. `;
    }
    
    narrative += `This comprehensive evaluation analyzes the project across technology innovation, team transparency, market traction, tokenomics design, on-chain metrics, regulatory compliance, and real-world use cases to provide a complete assessment of its potential and risk profile.`;
    
    return narrative;
  }
}

export const coinPaprikaService = new CoinPaprikaService();