/**
 * ID Mapping Service - Translates tickers across different market data APIs
 * Handles symbol variations, naming inconsistencies, and platform-specific IDs
 */

export interface TickerMapping {
  symbol: string;
  coinGeckoId?: string;
  coinPaprikaId?: string;
  cmcId?: number;
  commonName: string;
  aliases: string[];
}

export class IdMapService {
  private static mappings: Map<string, TickerMapping> = new Map();
  private static initialized = false;

  /**
   * Initialize the ID mapping service with common cryptocurrency mappings
   */
  static initialize() {
    if (this.initialized) return;

    // Major cryptocurrencies with known mappings
    const commonMappings: TickerMapping[] = [
      {
        symbol: 'BTC',
        coinGeckoId: 'bitcoin',
        coinPaprikaId: 'btc-bitcoin',
        cmcId: 1,
        commonName: 'Bitcoin',
        aliases: ['BITCOIN', 'BTC']
      },
      {
        symbol: 'ETH',
        coinGeckoId: 'ethereum',
        coinPaprikaId: 'eth-ethereum',
        cmcId: 1027,
        commonName: 'Ethereum',
        aliases: ['ETHEREUM', 'ETH']
      },
      {
        symbol: 'BNB',
        coinGeckoId: 'binancecoin',
        coinPaprikaId: 'bnb-binance-coin',
        cmcId: 1839,
        commonName: 'BNB',
        aliases: ['BINANCECOIN', 'BNB']
      },
      {
        symbol: 'USDT',
        coinGeckoId: 'tether',
        coinPaprikaId: 'usdt-tether',
        cmcId: 825,
        commonName: 'Tether',
        aliases: ['TETHER', 'USDT']
      },
      {
        symbol: 'SOL',
        coinGeckoId: 'solana',
        coinPaprikaId: 'sol-solana',
        cmcId: 5426,
        commonName: 'Solana',
        aliases: ['SOLANA', 'SOL']
      },
      {
        symbol: 'USDC',
        coinGeckoId: 'usd-coin',
        coinPaprikaId: 'usdc-usd-coin',
        cmcId: 3408,
        commonName: 'USD Coin',
        aliases: ['USD-COIN', 'USDC']
      },
      {
        symbol: 'ADA',
        coinGeckoId: 'cardano',
        coinPaprikaId: 'ada-cardano',
        cmcId: 2010,
        commonName: 'Cardano',
        aliases: ['CARDANO', 'ADA']
      },
      {
        symbol: 'AVAX',
        coinGeckoId: 'avalanche-2',
        coinPaprikaId: 'avax-avalanche',
        cmcId: 5805,
        commonName: 'Avalanche',
        aliases: ['AVALANCHE', 'AVAX']
      },
      {
        symbol: 'DOT',
        coinGeckoId: 'polkadot',
        coinPaprikaId: 'dot-polkadot',
        cmcId: 6636,
        commonName: 'Polkadot',
        aliases: ['POLKADOT', 'DOT']
      },
      {
        symbol: 'MATIC',
        coinGeckoId: 'matic-network',
        coinPaprikaId: 'matic-polygon',
        cmcId: 3890,
        commonName: 'Polygon',
        aliases: ['POLYGON', 'MATIC']
      },
      {
        symbol: 'UNI',
        coinGeckoId: 'uniswap',
        coinPaprikaId: 'uni-uniswap',
        cmcId: 7083,
        commonName: 'Uniswap',
        aliases: ['UNISWAP', 'UNI']
      },
      {
        symbol: 'LINK',
        coinGeckoId: 'chainlink',
        coinPaprikaId: 'link-chainlink',
        cmcId: 1975,
        commonName: 'Chainlink',
        aliases: ['CHAINLINK', 'LINK']
      },
      {
        symbol: 'ATOM',
        coinGeckoId: 'cosmos',
        coinPaprikaId: 'atom-cosmos',
        cmcId: 3794,
        commonName: 'Cosmos',
        aliases: ['COSMOS', 'ATOM']
      },
      {
        symbol: 'ICP',
        coinGeckoId: 'internet-computer',
        coinPaprikaId: 'icp-internet-computer',
        cmcId: 8916,
        commonName: 'Internet Computer',
        aliases: ['INTERNET-COMPUTER', 'ICP']
      },
      {
        symbol: 'APT',
        coinGeckoId: 'aptos',
        coinPaprikaId: 'apt-aptos',
        cmcId: 21794,
        commonName: 'Aptos',
        aliases: ['APTOS', 'APT']
      }
    ];

    // Load mappings into memory
    for (const mapping of commonMappings) {
      this.mappings.set(mapping.symbol.toUpperCase(), mapping);
      
      // Add aliases
      for (const alias of mapping.aliases) {
        if (alias !== mapping.symbol) {
          this.mappings.set(alias.toUpperCase(), mapping);
        }
      }
    }

    this.initialized = true;
    console.log(`IdMapService: Initialized with ${this.mappings.size} symbol mappings`);
  }

  /**
   * Get mapping for a symbol
   */
  static getMapping(symbol: string): TickerMapping | null {
    this.initialize();
    return this.mappings.get(symbol.toUpperCase()) || null;
  }

  /**
   * Get CoinGecko ID for a symbol
   */
  static getCoinGeckoId(symbol: string): string | null {
    const mapping = this.getMapping(symbol);
    return mapping?.coinGeckoId || null;
  }

  /**
   * Get CoinPaprika ID for a symbol
   */
  static getCoinPaprikaId(symbol: string): string | null {
    const mapping = this.getMapping(symbol);
    return mapping?.coinPaprikaId || null;
  }

  /**
   * Get CoinMarketCap ID for a symbol
   */
  static getCmcId(symbol: string): number | null {
    const mapping = this.getMapping(symbol);
    return mapping?.cmcId || null;
  }

  /**
   * Get common name for a symbol
   */
  static getCommonName(symbol: string): string | null {
    const mapping = this.getMapping(symbol);
    return mapping?.commonName || null;
  }

  /**
   * Normalize symbol to standard format
   */
  static normalizeSymbol(symbol: string): string {
    const mapping = this.getMapping(symbol);
    return mapping?.symbol || symbol.toUpperCase();
  }

  /**
   * Add new mapping dynamically
   */
  static addMapping(mapping: TickerMapping) {
    this.initialize();
    this.mappings.set(mapping.symbol.toUpperCase(), mapping);
    
    for (const alias of mapping.aliases) {
      this.mappings.set(alias.toUpperCase(), mapping);
    }
  }

  /**
   * Get all known symbols
   */
  static getKnownSymbols(): string[] {
    this.initialize();
    const symbols = new Set<string>();
    for (const mapping of this.mappings.values()) {
      symbols.add(mapping.symbol);
    }
    return Array.from(symbols).sort();
  }

  /**
   * Check if symbol is known
   */
  static isKnownSymbol(symbol: string): boolean {
    this.initialize();
    return this.mappings.has(symbol.toUpperCase());
  }

  /**
   * Suggest similar symbols for typos
   */
  static suggestSymbols(query: string, maxResults = 5): string[] {
    this.initialize();
    const queryUpper = query.toUpperCase();
    const suggestions: string[] = [];
    
    for (const mapping of this.mappings.values()) {
      // Exact match
      if (mapping.symbol === queryUpper) {
        return [mapping.symbol];
      }
      
      // Starts with
      if (mapping.symbol.startsWith(queryUpper) || 
          mapping.commonName.toUpperCase().includes(queryUpper)) {
        suggestions.push(mapping.symbol);
      }
    }
    
    return suggestions.slice(0, maxResults);
  }

  /**
   * Bulk lookup for multiple symbols
   */
  static bulkLookup(symbols: string[]): Map<string, TickerMapping> {
    this.initialize();
    const results = new Map<string, TickerMapping>();
    
    for (const symbol of symbols) {
      const mapping = this.getMapping(symbol);
      if (mapping) {
        results.set(symbol.toUpperCase(), mapping);
      }
    }
    
    return results;
  }
}