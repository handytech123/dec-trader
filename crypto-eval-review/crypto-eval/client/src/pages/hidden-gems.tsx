import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Search, TrendingUp, AlertTriangle, DollarSign, BarChart3, Target, ArrowRight, Coins, ArrowLeft } from "lucide-react";
import InvestmentDisclaimer from "@/components/investment-disclaimer";

interface HiddenGemResult {
  crypto: {
    id: number;
    name: string;
    symbol: string;
    cmc_rank: number;
    quote: {
      USD: {
        price: number;
        market_cap: number;
        volume_24h: number;
        percent_change_7d: number;
        percent_change_30d: number;
      };
    };
    num_market_pairs: number;
    date_added: string;
  };
  score: number;
  reasons: string[];
  risks: string[];
  category: 'high-potential' | 'growth-momentum' | 'undervalued' | 'early-stage';
  marketMetrics: {
    volumeToMcapRatio: number;
    liquidityScore: number;
    volatility: number;
    marketCapCategory: string;
  };
}

interface HiddenGemResponse {
  gems: HiddenGemResult[];
  total: number;
  criteria?: any;
  strategy?: string;
  scanTime: string;
}

export default function HiddenGems() {
  const [scanMode, setScanMode] = useState<'quick' | 'custom'>('quick');
  const [selectedStrategy, setSelectedStrategy] = useState<string>('defi');
  const [customCriteria, setCustomCriteria] = useState({
    maxMarketCap: '500000000',
    minVolume24h: '200000',
    maxRank: '2000',
    minRank: '100',
    limit: '30',
    category: 'all'
  });
  const [triggerScan, setTriggerScan] = useState(0);

  // Quick strategy scan
  const { data: quickScanData, isLoading: isQuickLoading, error: quickError } = useQuery({
    queryKey: ['/api/hidden-gems/quick', selectedStrategy, triggerScan],
    queryFn: async () => {
      if (scanMode !== 'quick') return null;
      const response = await fetch(`/api/hidden-gems/quick/${selectedStrategy}`);
      if (!response.ok) throw new Error('Failed to scan for hidden gems');
      return response.json() as Promise<HiddenGemResponse>;
    },
    enabled: scanMode === 'quick' && triggerScan > 0,
  });

  // Custom criteria scan
  const { data: customScanData, isLoading: isCustomLoading, error: customError } = useQuery({
    queryKey: ['/api/hidden-gems/scan', customCriteria, triggerScan],
    queryFn: async () => {
      if (scanMode !== 'custom') return null;
      const params = new URLSearchParams(customCriteria);
      const response = await fetch(`/api/hidden-gems/scan?${params}`);
      if (!response.ok) throw new Error('Failed to scan for hidden gems');
      return response.json() as Promise<HiddenGemResponse>;
    },
    enabled: scanMode === 'custom' && triggerScan > 0,
  });

  const currentData = scanMode === 'quick' ? quickScanData : customScanData;
  const isLoading = scanMode === 'quick' ? isQuickLoading : isCustomLoading;
  const error = scanMode === 'quick' ? quickError : customError;

  const handleScan = () => {
    setTriggerScan(prev => prev + 1);
  };

  const formatNumber = (num: number, type: 'currency' | 'percentage' | 'number' = 'number') => {
    if (type === 'currency') {
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact' }).format(num);
    }
    if (type === 'percentage') {
      return `${num.toFixed(2)}%`;
    }
    return new Intl.NumberFormat('en-US', { notation: 'compact' }).format(num);
  };

  const getCategoryBadge = (category: string) => {
    const variants = {
      'high-potential': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300',
      'growth-momentum': 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
      'undervalued': 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300',
      'early-stage': 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
    };
    return variants[category as keyof typeof variants] || variants['high-potential'];
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 dark:text-green-400';
    if (score >= 60) return 'text-blue-600 dark:text-blue-400';
    if (score >= 40) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  const handleEvaluateGem = (gem: HiddenGemResult) => {
    // Store gem data in localStorage for evaluation form
    const gemData = {
      projectName: gem.crypto.name,
      tokenSymbol: gem.crypto.symbol,
      coinId: `cmc-${gem.crypto.id}`, // Use CMC ID format
      fromHiddenGems: true,
      gemScore: gem.score,
      category: gem.category
    };
    localStorage.setItem('selectedGemForEvaluation', JSON.stringify(gemData));
    
    // Navigate to evaluation page
    window.location.href = '/';
  };

  return (
    <div className="container mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6 relative z-1">
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <a 
          href="/"
          className="flex items-center gap-1 sm:gap-2 text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 text-sm sm:text-base"
        >
          ← <span className="hidden sm:inline">Back to Evaluation</span><span className="sm:hidden">Back</span>
        </a>
        <span className="text-base sm:text-lg font-semibold">CryptoScore</span>
      </div>
      {/* Investment Disclaimer */}
      <div className="mb-6">
        <InvestmentDisclaimer variant="banner" />
      </div>

      <div className="text-center space-y-2">
        <h1 className="text-2xl sm:text-3xl font-bold">💎 Enhanced Framework v4.0 - Hidden Gem Discovery</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto text-sm sm:text-base px-4">
          Advanced Intelligence Systems for discovering undervalued cryptocurrencies using institutional-grade analysis of market metrics, 
          trading data, and fundamental indicators across thousands of projects.
        </p>
      </div>

      <Tabs value={scanMode} onValueChange={(value) => setScanMode(value as 'quick' | 'custom')}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="quick">Quick Strategies</TabsTrigger>
          <TabsTrigger value="custom">Custom Scan</TabsTrigger>
        </TabsList>

        <TabsContent value="quick" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Strategy-Based Discovery
              </CardTitle>
              <CardDescription>
                Pre-configured scans targeting specific crypto categories with optimized criteria
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="strategy">Select Strategy</Label>
                  <Select value={selectedStrategy} onValueChange={setSelectedStrategy}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="defi">DeFi (Decentralized Finance)</SelectItem>
                      <SelectItem value="ai">AI/Artificial Intelligence</SelectItem>
                      <SelectItem value="rwa">RWA (Real World Assets)</SelectItem>
                      <SelectItem value="gamefi">GameFi/Play-to-Earn</SelectItem>
                      <SelectItem value="layer2">Layer 2 Solutions</SelectItem>
                      <SelectItem value="metaverse">Metaverse</SelectItem>
                      <SelectItem value="depin">DePIN Infrastructure</SelectItem>
                      <SelectItem value="memecoins">Memecoins</SelectItem>
                      <SelectItem value="privacy">Privacy Coins</SelectItem>
                      <SelectItem value="oracles">Oracles</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button onClick={handleScan} disabled={isLoading} className="w-full">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Scanning {selectedStrategy.replace('-', ' ')}...
                  </>
                ) : (
                  <>
                    <Search className="mr-2 h-4 w-4" />
                    Scan for {selectedStrategy.replace('-', ' ')}
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="custom" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Custom Criteria Scan
              </CardTitle>
              <CardDescription>
                Define your own parameters to discover hidden gems based on specific requirements
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="maxMarketCap">Max Market Cap</Label>
                  <Input
                    id="maxMarketCap"
                    value={customCriteria.maxMarketCap}
                    onChange={(e) => setCustomCriteria(prev => ({ ...prev, maxMarketCap: e.target.value }))}
                    placeholder="1000000000"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="minVolume24h">Min 24h Volume</Label>
                  <Input
                    id="minVolume24h"
                    value={customCriteria.minVolume24h}
                    onChange={(e) => setCustomCriteria(prev => ({ ...prev, minVolume24h: e.target.value }))}
                    placeholder="100000"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="maxRank">Max CMC Rank</Label>
                  <Input
                    id="maxRank"
                    value={customCriteria.maxRank}
                    onChange={(e) => setCustomCriteria(prev => ({ ...prev, maxRank: e.target.value }))}
                    placeholder="5000"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="minRank">Min CMC Rank</Label>
                  <Input
                    id="minRank"
                    value={customCriteria.minRank}
                    onChange={(e) => setCustomCriteria(prev => ({ ...prev, minRank: e.target.value }))}
                    placeholder="100"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="limit">Max Results</Label>
                  <Input
                    id="limit"
                    value={customCriteria.limit}
                    onChange={(e) => setCustomCriteria(prev => ({ ...prev, limit: e.target.value }))}
                    placeholder="50"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="category">Category Filter (CoinMarketCap)</Label>
                  <Select value={customCriteria.category} onValueChange={(value) => setCustomCriteria(prev => ({ ...prev, category: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      <SelectItem value="defi">DeFi (Decentralized Finance)</SelectItem>
                      <SelectItem value="ai">AI/Artificial Intelligence</SelectItem>
                      <SelectItem value="rwa">RWA (Real World Assets)</SelectItem>
                      <SelectItem value="gamefi">GameFi/Play-to-Earn</SelectItem>
                      <SelectItem value="layer2">Layer 2 Solutions</SelectItem>
                      <SelectItem value="metaverse">Metaverse</SelectItem>
                      <SelectItem value="depin">DePIN Infrastructure</SelectItem>
                      <SelectItem value="memecoins">Memecoins</SelectItem>
                      <SelectItem value="privacy">Privacy Coins</SelectItem>
                      <SelectItem value="oracles">Oracles</SelectItem>
                      <SelectItem value="stablecoins">Stablecoins</SelectItem>
                      <SelectItem value="exchange-tokens">Exchange Tokens</SelectItem>
                      <SelectItem value="nft">NFT Platforms</SelectItem>
                      <SelectItem value="storage">Storage & Computing</SelectItem>
                      <SelectItem value="social">Social Networks</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button onClick={handleScan} disabled={isLoading} className="w-full">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Scanning with custom criteria...
                  </>
                ) : (
                  <>
                    <Search className="mr-2 h-4 w-4" />
                    Start Custom Scan
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {error && (
        <Card className="border-red-200 dark:border-red-800">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-4 w-4" />
              <span>Error: {error.message}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {currentData && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold">
              {currentData.strategy ? `${currentData.strategy.replace('-', ' ')} Results` : 'Scan Results'}
            </h2>
            <Badge variant="secondary">
              {currentData.total} gems found
            </Badge>
          </div>

          <div className="grid gap-4">
            {currentData.gems.map((gem, index) => (
              <Card key={gem.crypto.id} className="relative">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="flex items-center gap-2">
                        <span className="text-lg">{gem.crypto.name}</span>
                        <Badge variant="outline">{gem.crypto.symbol}</Badge>
                        <Badge className={getCategoryBadge(gem.category)}>
                          {gem.category.replace('-', ' ')}
                        </Badge>
                      </CardTitle>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>Rank #{gem.crypto.cmc_rank}</span>
                        <span>{gem.marketMetrics.marketCapCategory}</span>
                        <span>Liquidity: {gem.marketMetrics.liquidityScore}/10</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-2xl font-bold ${getScoreColor(gem.score)}`}>
                        {gem.score}
                      </div>
                      <div className="text-sm text-muted-foreground">Gem Score</div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div>
                      <div className="text-sm text-muted-foreground">Price</div>
                      <div className="font-medium">
                        {formatNumber(gem.crypto.quote.USD.price, 'currency')}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Market Cap</div>
                      <div className="font-medium">
                        {formatNumber(gem.crypto.quote.USD.market_cap, 'currency')}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">Volume 24h</div>
                      <div className="font-medium">
                        {formatNumber(gem.crypto.quote.USD.volume_24h, 'currency')}
                      </div>
                    </div>
                    <div>
                      <div className="text-sm text-muted-foreground">7d Change</div>
                      <div className={`font-medium ${gem.crypto.quote.USD.percent_change_7d >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatNumber(gem.crypto.quote.USD.percent_change_7d, 'percentage')}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium text-green-600 dark:text-green-400 mb-2 flex items-center gap-1">
                        <TrendingUp className="h-4 w-4" />
                        Positive Indicators
                      </h4>
                      <ul className="space-y-1 text-sm">
                        {gem.reasons.map((reason, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-green-500 mt-1">•</span>
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-medium text-yellow-600 dark:text-yellow-400 mb-2 flex items-center gap-1">
                        <AlertTriangle className="h-4 w-4" />
                        Risk Factors
                      </h4>
                      <ul className="space-y-1 text-sm">
                        {gem.risks.map((risk, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-yellow-500 mt-1">•</span>
                            <span>{risk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t">
                    <div className="text-xs text-muted-foreground flex-1 break-words">
                      Vol/MC: {(gem.marketMetrics.volumeToMcapRatio * 100).toFixed(1)}% | 
                      <span className="hidden sm:inline">Volatility: {gem.marketMetrics.volatility.toFixed(1)}% | </span>
                      Pairs: {gem.crypto.num_market_pairs}
                    </div>
                    <div className="flex items-center gap-1 sm:gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleEvaluateGem(gem)}
                        className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-2 sm:px-3"
                      >
                        <ArrowRight className="h-3 w-3 mr-1" />
                        <span className="hidden sm:inline">Evaluate</span>
                        <span className="sm:hidden">Eval</span>
                      </Button>
                      <Badge variant="outline" className="text-xs">
                        #{index + 1}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {currentData.gems.length === 0 && (
            <Card>
              <CardContent className="pt-6 text-center">
                <div className="text-muted-foreground">
                  No hidden gems found with the current criteria. Try adjusting your parameters.
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}