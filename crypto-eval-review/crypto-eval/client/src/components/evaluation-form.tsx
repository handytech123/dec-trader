import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
// Slider removed - using read-only AI scores
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertProjectEvaluationSchema, type ProjectEvaluation } from "@shared/schema";
import { Edit, Code, Users, Network, Coins, Link, Shield, Sparkles, ArrowLeft } from "lucide-react";
import ProjectSearch from "./project-search";

interface EvaluationFormProps {
  onEvaluationComplete: (evaluation: ProjectEvaluation, markets?: any) => void;
}

const categories = [
  {
    title: "Technology & Innovation",
    icon: Code,
    color: "text-primary",
    fields: [
      { name: "codeQuality", label: "Code Quality" },
      { name: "innovation", label: "Innovation" },
      { name: "smartContracts", label: "Smart Contracts" },
      { name: "documentation", label: "Documentation" }
    ]
  },
  {
    title: "Team & Transparency", 
    icon: Users,
    color: "text-success",
    fields: [
      { name: "teamVerification", label: "Team Verification" },
      { name: "transparency", label: "Transparency" },
      { name: "communityEngagement", label: "Community Engagement" },
      { name: "fundingTransparency", label: "Funding Transparency" }
    ]
  },
  {
    title: "Traction & Ecosystem",
    icon: Network,
    color: "text-purple-600",
    fields: [
      { name: "activeUsers", label: "Active Users" },
      { name: "partnerships", label: "Partnerships" },
      { name: "realWorldAdoption", label: "Real World Adoption" },
      { name: "tvlVolume", label: "TVL/Volume" }
    ]
  },
  {
    title: "Tokenomics",
    icon: Coins,
    color: "text-warning",
    fields: [
      { name: "distributionFairness", label: "Distribution Fairness" },
      { name: "inflationMechanisms", label: "Inflation Mechanisms" },
      { name: "vestingSchedules", label: "Vesting Schedules" },
      { name: "incentiveAlignment", label: "Incentive Alignment" },
      { name: "m2MoneySupply", label: "M2 Money Supply Impact" }
    ]
  },
  {
    title: "On-Chain Metrics",
    icon: Link,
    color: "text-indigo-600",
    fields: [
      { name: "whaleConcentration", label: "Whale Concentration" },
      { name: "exchangeFlows", label: "Exchange Flows" },
      { name: "transactionVolume", label: "Transaction Volume" },
      { name: "stakingParticipation", label: "Staking Participation" }
    ]
  },
  {
    title: "Risk & Compliance",
    icon: Shield,
    color: "text-danger",
    fields: [
      { name: "amlKyc", label: "AML/KYC" },
      { name: "securityHistory", label: "Security History" },
      { name: "regulatoryCompliance", label: "Regulatory Compliance" },
      { name: "governanceProtection", label: "Governance Protection" }
    ]
  }
];

export default function EvaluationForm({ onEvaluationComplete }: EvaluationFormProps) {
  const { toast } = useToast();
  const [selectedProject, setSelectedProject] = useState<{ id: string; name: string; symbol: string } | null>(null);
  const [isFromHiddenGems, setIsFromHiddenGems] = useState(false);
  
  const form = useForm({
    resolver: zodResolver(insertProjectEvaluationSchema),
    defaultValues: {
      projectName: "",
      tokenSymbol: "",
      category: "",
      codeQuality: 5,
      innovation: 5,
      smartContracts: 5,
      documentation: 5,
      teamVerification: 5,
      transparency: 5,
      communityEngagement: 5,
      fundingTransparency: 5,
      activeUsers: 5,
      partnerships: 5,
      realWorldAdoption: 5,
      tvlVolume: 5,
      distributionFairness: 5,
      inflationMechanisms: 5,
      vestingSchedules: 5,
      incentiveAlignment: 5,
      m2MoneySupply: 5,
      whaleConcentration: 5,
      exchangeFlows: 5,
      transactionVolume: 5,
      stakingParticipation: 5,
      amlKyc: 5,
      securityHistory: 5,
      regulatoryCompliance: 5,
      governanceProtection: 5,
    },
  });

  // Fetch comprehensive project data from CoinPaprika + DEXScreener when a project is selected
  const { data: projectData, isLoading: isLoadingProjectData } = useQuery({
    queryKey: ["/api/token-analysis", selectedProject?.id],
    queryFn: async () => {
      if (!selectedProject?.id) return null;
      const response = await fetch(`/api/token-analysis/${selectedProject.id}?symbol=${selectedProject.symbol}`);
      if (!response.ok) throw new Error("Failed to fetch project data");
      return response.json();
    },
    enabled: !!selectedProject?.id,
  });

  // Handle project selection and auto-populate form
  const handleProjectSelect = (project: { id: string; name: string; symbol: string }) => {
    setSelectedProject(project);
    
    // Update form with basic project info
    form.setValue("projectName", project.name);
    form.setValue("tokenSymbol", project.symbol);
  };

  // Check for hidden gem data on component mount
  useEffect(() => {
    const gemData = localStorage.getItem('selectedGemForEvaluation');
    if (gemData) {
      try {
        const parsed = JSON.parse(gemData);
        setSelectedProject({
          id: parsed.coinId,
          name: parsed.projectName,
          symbol: parsed.tokenSymbol
        });
        setIsFromHiddenGems(true);
        
        // Update form with gem data
        form.setValue("projectName", parsed.projectName);
        form.setValue("tokenSymbol", parsed.tokenSymbol);
        
        // Clear localStorage
        localStorage.removeItem('selectedGemForEvaluation');
        
        toast({
          title: "Hidden Gem Loaded!",
          description: `${parsed.projectName} has been loaded for evaluation (Gem Score: ${parsed.gemScore})`,
          duration: 4000,
        });
      } catch (error) {
        console.error('Error parsing gem data:', error);
      }
    }
  }, [form, toast]);

  // Handle starting a new search
  const handleNewSearch = () => {
    setSelectedProject(null);
    setIsFromHiddenGems(false);
    form.reset({
      projectName: "",
      tokenSymbol: "",
      category: "",
      // Technology & Innovation (20pts)
      codeQuality: 5,
      innovation: 5,
      smartContracts: 5,
      documentation: 5,
      // Team & Transparency (15pts)
      teamVerification: 5,
      transparency: 5,
      communityEngagement: 5,
      fundingTransparency: 5,
      // Keep original field names for now but map them to new scoring system on server
      activeUsers: 5,
      partnerships: 5,
      realWorldAdoption: 5,
      tvlVolume: 5,
      distributionFairness: 5,
      inflationMechanisms: 5,
      vestingSchedules: 5,
      incentiveAlignment: 5,
      m2MoneySupply: 5,
      whaleConcentration: 5,
      exchangeFlows: 5,
      transactionVolume: 5,
      stakingParticipation: 5,
      amlKyc: 5,
      securityHistory: 5,
      regulatoryCompliance: 5,
      governanceProtection: 5,
    });
  };

  // Apply AI suggestions when data is loaded
  useEffect(() => {
    if (projectData?.suggestions) {
      const suggestions = projectData.suggestions;
      let appliedCount = 0;
      
      Object.entries(suggestions).forEach(([field, value]) => {
        if (typeof value === "number") {
          form.setValue(field as any, value);
          appliedCount++;
        }
      });
      
      // Show success message when AI suggestions are applied
      if (appliedCount > 0) {
        toast({
          title: "AI Analysis Complete!",
          description: `Applied ${appliedCount} data-driven scores from market analysis`,
          duration: 3000,
        });
      }
      
      // Force form re-render after applying suggestions
      form.trigger();
    }
  }, [projectData, form, toast]);

  const createEvaluationMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/evaluations", data);
      return response.json();
    },
    onSuccess: (evaluation: ProjectEvaluation) => {
      toast({
        title: "Evaluation Complete",
        description: `Project scored ${evaluation.overallScore.toFixed(1)}/100`,
      });
      // Pass markets data (real-world analysis will be included in evaluation response)
      const markets = projectData || null;
      onEvaluationComplete(evaluation, markets);
    },
    onError: (error: any) => {
      toast({
        title: "Evaluation Failed",
        description: error.message || "Failed to calculate project score",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: any) => {
    // Ensure we're using the latest form values (including AI suggestions)
    const currentValues = form.getValues();
    // Include blockchain information from project data
    const submissionData = {
      ...currentValues,
      blockchain: projectData?.blockchain || null
    };
    createEvaluationMutation.mutate(submissionData);
  };

  return (
    <section className="space-y-6">
      <Card className="shadow-sm border border-gray-200">
        <CardContent className="p-4 sm:p-6 lg:p-8">
          <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-6 flex items-center">
            <Edit className="mr-2 sm:mr-3 h-5 w-5 sm:h-6 sm:w-6 text-primary" />
            Project Evaluation
          </h3>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 sm:space-y-6 lg:space-y-8">
              {/* Project Search */}
              <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-semibold text-gray-900 flex items-center">
                    <Sparkles className="mr-2 h-5 w-5 text-primary" />
                    Find Project with CoinPaprika
                    {isFromHiddenGems && (
                      <Badge className="ml-2 bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300">
                        💎 Hidden Gem
                      </Badge>
                    )}
                  </h4>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleNewSearch}
                    className="flex items-center"
                  >
                    <ArrowLeft className="mr-1 h-4 w-4" />
                    {selectedProject ? "New Search" : "Reset Form"}
                  </Button>
                </div>
                <ProjectSearch
                  onProjectSelect={handleProjectSelect}
                  selectedProject={selectedProject}
                />
              </div>

              {/* Basic Project Info */}
              <div className="mb-6 sm:mb-8">
                <h4 className="text-base sm:text-lg font-semibold text-gray-900 mb-3 sm:mb-4">Project Information</h4>
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="projectName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Project Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Ethereum, Solana, Avalanche" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="tokenSymbol"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Token Symbol</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., ETH, SOL, AVAX" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select Category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="layer1">Layer 1 Blockchain</SelectItem>
                            <SelectItem value="layer2">Layer 2 Solutions</SelectItem>
                            <SelectItem value="defi">DeFi (Decentralized Finance)</SelectItem>
                            <SelectItem value="ai">AI/Artificial Intelligence</SelectItem>
                            <SelectItem value="rwa">RWA (Real World Assets)</SelectItem>
                            <SelectItem value="gamefi">GameFi/Play-to-Earn</SelectItem>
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
                            <SelectItem value="utility">Utility Token</SelectItem>
                            <SelectItem value="infrastructure">Infrastructure</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Combined Data Display */}
              {projectData && (
                <div className="mb-8">
                  <Card className="border-primary/20 bg-primary/5">
                    <CardContent className="p-6">
                      <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                        <Sparkles className="mr-2 h-5 w-5 text-primary" />
                        AI-Generated Suggestions Applied
                      </h4>
                      
                      {/* Project Synopsis */}
                      {projectData.coinPaprika?.synopsis && (
                        <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg">
                          <h5 className="font-semibold text-gray-800 mb-3 flex items-center">
                            <Sparkles className="mr-2 h-4 w-4 text-blue-600" />
                            Project Synopsis
                          </h5>
                          
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div className="flex items-center">
                              <span className="text-sm font-medium text-gray-600">Network:</span>
                              <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                                {projectData.coinPaprika.synopsis.network}
                              </span>
                            </div>
                            <div className="flex items-center">
                              <span className="text-sm font-medium text-gray-600">Category:</span>
                              <span className="ml-2 px-2 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded">
                                {projectData.coinPaprika.synopsis.category}
                              </span>
                            </div>
                            <div className="flex items-center">
                              <span className="text-sm font-medium text-gray-600">Rank:</span>
                              <span className="ml-2 px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded">
                                #{projectData.coinPaprika.synopsis.keyMetrics.rank}
                              </span>
                            </div>
                          </div>
                          
                          <div className="text-sm text-gray-700 leading-relaxed">
                            {projectData.coinPaprika.synopsis.narrative}
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 pt-3 border-t border-gray-200">
                            <div className="text-center">
                              <p className="text-xs text-gray-500">Market Cap</p>
                              <p className="font-semibold text-sm">{projectData.coinPaprika.synopsis.keyMetrics.marketCap}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-gray-500">24h Volume</p>
                              <p className="font-semibold text-sm">{projectData.coinPaprika.synopsis.keyMetrics.volume24h}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-gray-500">24h Change</p>
                              <p className={`font-semibold text-sm ${
                                projectData.coinPaprika.synopsis.keyMetrics.priceChange.startsWith('+') 
                                  ? 'text-green-600' 
                                  : projectData.coinPaprika.synopsis.keyMetrics.priceChange.startsWith('-')
                                  ? 'text-red-600'
                                  : 'text-gray-600'
                              }`}>
                                {projectData.coinPaprika.synopsis.keyMetrics.priceChange}
                              </p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-gray-500">Consensus</p>
                              <p className="font-semibold text-sm">{projectData.coinPaprika.synopsis.technicalDetails.consensus}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Blockchain Information */}
                      {projectData.blockchain && (
                        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <div className="flex items-center">
                            <span className="text-sm font-medium text-blue-800">Blockchain: </span>
                            <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                              {projectData.blockchain}
                            </span>
                          </div>
                        </div>
                      )}
                      
                      <div className="grid md:grid-cols-2 gap-6">
                        {/* CoinPaprika Data */}
                        {projectData.coinPaprika && (
                          <div>
                            <h5 className="font-semibold text-gray-800 mb-3">Market Data</h5>
                            <div className="text-sm text-gray-600 space-y-1">
                              <p>
                                <strong>Market Rank:</strong> #{projectData.coinPaprika.ticker?.rank || 'N/A'}
                              </p>
                              <p>
                                <strong>Market Cap:</strong> ${projectData.coinPaprika.ticker?.quotes?.USD?.market_cap?.toLocaleString() || 'N/A'}
                              </p>
                              <p>
                                <strong>24h Volume:</strong> ${projectData.coinPaprika.ticker?.quotes?.USD?.volume_24h?.toLocaleString() || 'N/A'}
                              </p>
                              <p>
                                <strong>GitHub Stars:</strong> {projectData.coinPaprika.project?.links_extended?.find((l: any) => l.type === 'source_code')?.stats?.stars?.toLocaleString() || 'N/A'}
                              </p>
                            </div>
                          </div>
                        )}

                        {/* DEXScreener Data */}
                        {projectData.dexScreener && projectData.dexScreener.totalPairs > 0 && (
                          <div>
                            <h5 className="font-semibold text-gray-800 mb-3">DEX Activity</h5>
                            <div className="text-sm text-gray-600 space-y-1">
                              <p>
                                <strong>Active DEX Pairs:</strong> {projectData.dexScreener.totalPairs}
                              </p>
                              {projectData.dexScreener.topPairs?.[0] && (
                                <>
                                  <p>
                                    <strong>Top Pair:</strong> {projectData.dexScreener.topPairs[0].baseToken.symbol}/{projectData.dexScreener.topPairs[0].quoteToken.symbol}
                                  </p>
                                  <p>
                                    <strong>Top Pair Liquidity:</strong> ${projectData.dexScreener.topPairs[0].liquidity?.usd?.toLocaleString() || 'N/A'}
                                  </p>
                                  <p>
                                    <strong>24h DEX Volume:</strong> ${projectData.dexScreener.topPairs[0].volume?.h24?.toLocaleString() || 'N/A'}
                                  </p>
                                </>
                              )}
                            </div>
                          </div>
                        )}

                        {/* YouTube Social Sentiment */}
                        {projectData.youtube && (
                          <div>
                            <h5 className="font-semibold text-gray-800 mb-3">YouTube Social Sentiment</h5>
                            <div className="text-sm text-gray-600 space-y-1">
                              <p>
                                <strong>Community Score:</strong> {projectData.youtube.communityScore}/10
                              </p>
                              <p>
                                <strong>Total Views:</strong> {projectData.youtube.totalViews.toLocaleString()}
                              </p>
                              <p>
                                <strong>Videos Found:</strong> {projectData.youtube.videoCount}
                              </p>
                              <p>
                                <strong>Hype Videos:</strong> {projectData.youtube.hypeFlags}
                              </p>
                            </div>
                          </div>
                        )}

                        {/* CoinStats Advanced Analytics */}
                        {projectData.cryptoStats && (
                          <div>
                            <h5 className="font-semibold text-gray-800 mb-3">CoinStats Advanced Analytics</h5>
                            <div className="text-sm text-gray-600 space-y-1">
                              {projectData.cryptoStats.marketCapRank && (
                                <p>
                                  <strong>Market Cap Rank:</strong> #{projectData.cryptoStats.marketCapRank}
                                </p>
                              )}
                              <p>
                                <strong>Liquidity Score:</strong> {projectData.cryptoStats.liquidityScore}/10
                              </p>
                              <p>
                                <strong>Market Maturity:</strong> {projectData.cryptoStats.marketMaturity}/10
                              </p>
                              {projectData.cryptoStats.volumeToMcap && (
                                <p>
                                  <strong>Volume/Market Cap:</strong> {projectData.cryptoStats.volumeToMcap.toFixed(2)}%
                                </p>
                              )}
                              {projectData.cryptoStats.priceChange24h !== undefined && (
                                <p>
                                  <strong>24h Change:</strong> {projectData.cryptoStats.priceChange24h > 0 ? '+' : ''}{projectData.cryptoStats.priceChange24h.toFixed(2)}%
                                </p>
                              )}
                              {projectData.cryptoStats.insights && (
                                <p className="pt-1 italic text-green-600">
                                  <strong>Market Insights:</strong> {projectData.cryptoStats.insights}
                                </p>
                              )}
                              <p className="pt-2 text-xs text-green-600">
                                ✓ Live data from CoinStats API
                              </p>
                            </div>
                          </div>
                        )}


                      </div>

                      <div className="mt-4 pt-4 border-t border-primary/10">
                        <p className="text-primary font-medium text-sm">
                          Scoring suggestions automatically applied using real-time data from CoinPaprika
                          {projectData.dexScreener?.totalPairs > 0 ? ', DEXScreener' : ''}
                          {projectData.coinMarketCap ? ', CoinMarketCap' : ''}
                          {projectData.youtube ? ', YouTube' : ''}
                          {projectData.cryptoStats ? ', and CoinStats analytics' : ''}
                          , plus M2 money supply analysis.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Hidden form fields for AI-generated scores */}
              <div className="hidden">
                {categories.map((category, categoryIndex) => 
                  category.fields.map((field, fieldIndex) => (
                    <FormField
                      key={`${categoryIndex}-${fieldIndex}`}
                      control={form.control}
                      name={field.name as any}
                      render={({ field: formField }) => (
                        <FormItem>
                          <FormControl>
                            <input type="hidden" {...formField} />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  ))
                )}
              </div>

              <Button 
                type="submit" 
                className="w-full bg-primary text-white py-4 text-lg font-semibold hover:bg-blue-700"
                disabled={createEvaluationMutation.isPending || !selectedProject}
              >
                {createEvaluationMutation.isPending ? "Calculating..." : 
                 !selectedProject ? "Search for a Project First" :
                 "Calculate AI-Generated Score"}
              </Button>
              
              {!selectedProject && (
                <p className="text-center text-gray-500 text-sm mt-2">
                  Use the search above to find a cryptocurrency project. Scores will be automatically generated using real market data.
                </p>
              )}
            </form>
          </Form>
        </CardContent>
      </Card>
    </section>
  );
}
