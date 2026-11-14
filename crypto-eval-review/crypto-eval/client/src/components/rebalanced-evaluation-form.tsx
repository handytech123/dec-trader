import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Loader2, Edit, Sparkles, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { insertProjectEvaluationSchema, type ProjectEvaluation } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import ProjectSearch from "./project-search";

interface RebalancedEvaluationFormProps {
  onEvaluationComplete: (evaluation: ProjectEvaluation, markets?: any) => void;
}

export default function RebalancedEvaluationForm({ onEvaluationComplete }: RebalancedEvaluationFormProps) {
  const { toast } = useToast();
  const [selectedProject, setSelectedProject] = useState<{ id: string; name: string; symbol: string } | null>(null);

  const form = useForm({
    resolver: zodResolver(insertProjectEvaluationSchema),
    defaultValues: {
      projectName: "",
      tokenSymbol: "",
      category: "",
      // Technology & Innovation (20pts) - 4 components × 5pts each
      codeQuality: 3,
      innovation: 3,
      smartContracts: 3,
      documentation: 3,
      // Team & Transparency (15pts) - 4 components × 3.75pts each
      teamVerification: 3,
      transparency: 3,
      communityEngagement: 3,
      fundingTransparency: 3,
      // Real-World Utility (20pts) - 4 components × 5pts each
      practicalProblemSolving: 3,
      documentedUseCases: 3,
      nonSpeculativeAdoption: 3,
      industryIntegration: 3,
      // Traction (20pts) - 3 adoption × 5pts + 1 hype × 5pts
      actualUsage: 3,
      activeWallets: 3,
      recurringTransactions: 3,
      hypeMetrics: 3,
      // Tokenomics (15pts) - 4 components × 3.75pts each
      tokenUtilityConnection: 3,
      forcedDemandMechanics: 3,
      economicValueCreation: 3,
      supplyDynamics: 3,
      // Liquidity & Markets (10pts) - 4 components × 2.5pts each
      exchangePairs: 3,
      dexLiquidity: 3,
      tradingVolume: 3,
      marketStability: 3,
    }
  });

  const handleProjectSelect = (project: { id: string; name: string; symbol: string }) => {
    setSelectedProject(project);
    form.setValue("projectName", project.name);
    form.setValue("tokenSymbol", project.symbol);
  };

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
      onEvaluationComplete(evaluation);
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
    createEvaluationMutation.mutate(data);
  };

  // Calculate live scores for display (matching server-side calculation)
  const watchedValues = form.watch();
  const technologyScore = (
    (watchedValues.codeQuality || 0) + 
    (watchedValues.innovation || 0) + 
    (watchedValues.smartContracts || 0) + 
    (watchedValues.documentation || 0)
  ) * 5; // Convert to 20pts max
  
  const teamScore = (
    (watchedValues.teamVerification || 0) + 
    (watchedValues.transparency || 0) + 
    (watchedValues.communityEngagement || 0) + 
    (watchedValues.fundingTransparency || 0)
  ) * 3.75; // Convert to 15pts max
  
  const realWorldUtilityScore = (
    (watchedValues.practicalProblemSolving || 0) + 
    (watchedValues.documentedUseCases || 0) + 
    (watchedValues.nonSpeculativeAdoption || 0) + 
    (watchedValues.industryIntegration || 0)
  ) * 5; // Convert to 20pts max
  
  const tractionScore = (
    (watchedValues.actualUsage || 0) + 
    (watchedValues.activeWallets || 0) + 
    (watchedValues.recurringTransactions || 0)
  ) * 5 + (watchedValues.hypeMetrics || 0) * 5; // 15pts adoption + 5pts hype = 20pts
  
  const tokenomicsScore = (
    (watchedValues.tokenUtilityConnection || 0) + 
    (watchedValues.forcedDemandMechanics || 0) + 
    (watchedValues.economicValueCreation || 0) + 
    (watchedValues.supplyDynamics || 0)
  ) * 3.75; // Convert to 15pts max
  
  const liquidityScore = (
    (watchedValues.exchangePairs || 0) + 
    (watchedValues.dexLiquidity || 0) + 
    (watchedValues.tradingVolume || 0) + 
    (watchedValues.marketStability || 0)
  ) * 2.5; // Convert to 10pts max
  
  const totalScore = technologyScore + teamScore + realWorldUtilityScore + tractionScore + tokenomicsScore + liquidityScore;

  const ScoreField = ({ name, label, description, maxPoints }: { name: string; label: string; description: string; maxPoints: number }) => (
    <FormField
      control={form.control}
      name={name as any}
      render={({ field }) => (
        <FormItem className="space-y-3">
          <div className="flex justify-between items-center">
            <FormLabel className="text-sm font-medium">{label}</FormLabel>
            <Badge variant="outline" className="text-xs">
              {field.value}/5 → {((field.value * maxPoints) / 20).toFixed(1)}pts
            </Badge>
          </div>
          <FormControl>
            <Slider
              value={[field.value]}
              onValueChange={(value) => field.onChange(value[0])}
              max={5}
              min={1}
              step={0.5}
              className="w-full"
            />
          </FormControl>
          <p className="text-xs text-muted-foreground">{description}</p>
          <FormMessage />
        </FormItem>
      )}
    />
  );

  return (
    <section className="space-y-6">
      <Card className="shadow-sm border border-gray-200">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-bold text-gray-900 flex items-center">
              <Edit className="mr-3 h-6 w-6 text-primary" />
              Rebalanced 100-Point Evaluation
            </h3>
            <div className="text-right">
              <div className="text-2xl font-bold text-primary">{totalScore.toFixed(1)}/100</div>
              <div className="text-sm text-muted-foreground">Live Score</div>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              
              {/* Project Search */}
              <div className="mb-8">
                <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                  <Sparkles className="mr-2 h-5 w-5 text-primary" />
                  Find Project with CoinPaprika
                </h4>
                <ProjectSearch
                  onProjectSelect={handleProjectSelect}
                  selectedProject={selectedProject}
                />
              </div>

              {/* Basic Project Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <FormField
                  control={form.control}
                  name="projectName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Project Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Ethereum" {...field} />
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
                        <Input placeholder="e.g., ETH" {...field} />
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
                          <SelectItem value="layer2">Layer 2 Solution</SelectItem>
                          <SelectItem value="defi">DeFi Protocol</SelectItem>
                          <SelectItem value="gamefi">GameFi</SelectItem>
                          <SelectItem value="utility">Utility Token</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Technology & Innovation (20pts) */}
              <Card className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-lg font-semibold">Technology & Innovation</h4>
                  <Badge className="bg-primary/10 text-primary">{technologyScore.toFixed(1)}/20 pts</Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ScoreField name="codeQuality" label="Code Quality" description="GitHub activity, commit frequency, code documentation" maxPoints={5} />
                  <ScoreField name="innovation" label="Innovation" description="Unique features, novel consensus, technological advancement" maxPoints={5} />
                  <ScoreField name="smartContracts" label="Smart Contracts" description="Contract security, functionality, deployment scale" maxPoints={5} />
                  <ScoreField name="documentation" label="Documentation" description="Technical docs, API documentation, developer resources" maxPoints={5} />
                </div>
              </Card>

              {/* Team & Transparency (15pts) */}
              <Card className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-lg font-semibold">Team & Transparency</h4>
                  <Badge className="bg-green-100 text-green-800">{teamScore.toFixed(1)}/15 pts</Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ScoreField name="teamVerification" label="Team Verification" description="Public team profiles, LinkedIn presence, credentials" maxPoints={3.75} />
                  <ScoreField name="transparency" label="Transparency" description="Regular updates, communication quality, roadmap clarity" maxPoints={3.75} />
                  <ScoreField name="communityEngagement" label="Community Engagement" description="Active community, social media presence, responsiveness" maxPoints={3.75} />
                  <ScoreField name="fundingTransparency" label="Funding Transparency" description="Public funding rounds, investor disclosure, tokenomics clarity" maxPoints={3.75} />
                </div>
              </Card>

              {/* Real-World Utility (20pts) */}
              <Card className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-lg font-semibold">Real-World Utility</h4>
                  <Badge className="bg-emerald-100 text-emerald-800">{realWorldUtilityScore.toFixed(1)}/20 pts</Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ScoreField name="practicalProblemSolving" label="Problem-Solution Fit" description="Clear problem solved (ETH=5, LINK=5, governance tokens=1)" maxPoints={5} />
                  <ScoreField name="documentedUseCases" label="Documented Use Cases" description="Evidence of real adoption beyond speculation" maxPoints={5} />
                  <ScoreField name="nonSpeculativeAdoption" label="Non-Speculative Adoption" description="Usage metrics, institutional use, business integration" maxPoints={5} />
                  <ScoreField name="industryIntegration" label="Industry Integration" description="Non-crypto industry adoption, government use" maxPoints={5} />
                </div>
              </Card>

              {/* Traction (20pts - Split Adoption vs Hype) */}
              <Card className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-lg font-semibold">Traction (Adoption vs Hype)</h4>
                  <Badge className="bg-blue-100 text-blue-800">{tractionScore.toFixed(1)}/20 pts</Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ScoreField name="actualUsage" label="Actual Usage" description="Real transaction activity tied to utility (15pts max)" maxPoints={5} />
                  <ScoreField name="activeWallets" label="Active Wallets" description="Daily/monthly active users (not just holders)" maxPoints={5} />
                  <ScoreField name="recurringTransactions" label="Recurring Usage" description="Regular usage patterns indicating real utility" maxPoints={5} />
                  <ScoreField name="hypeMetrics" label="Hype Metrics" description="Community buzz, social following (CAPPED at 5pts)" maxPoints={5} />
                </div>
              </Card>

              {/* Tokenomics (15pts) */}
              <Card className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-lg font-semibold">Tokenomics (Utility-Focused)</h4>
                  <Badge className="bg-amber-100 text-amber-800">{tokenomicsScore.toFixed(1)}/15 pts</Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ScoreField name="tokenUtilityConnection" label="Utility Connection" description="ETH gas fees=5, platform fees=4, governance=1" maxPoints={3.75} />
                  <ScoreField name="forcedDemandMechanics" label="Forced Demand" description="Must use token to access service (ETH, BNB high)" maxPoints={3.75} />
                  <ScoreField name="economicValueCreation" label="Economic Value" description="Revenue generation, value creation vs speculation" maxPoints={3.75} />
                  <ScoreField name="supplyDynamics" label="Supply Dynamics" description="Deflationary mechanisms, limited supply benefits" maxPoints={3.75} />
                </div>
              </Card>

              {/* Liquidity & Markets (10pts) */}
              <Card className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h4 className="text-lg font-semibold">Liquidity & Market Dynamics</h4>
                  <Badge className="bg-indigo-100 text-indigo-800">{liquidityScore.toFixed(1)}/10 pts</Badge>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ScoreField name="exchangePairs" label="Exchange Pairs" description="Number of trading pairs (≥20=good, <5=risky)" maxPoints={2.5} />
                  <ScoreField name="dexLiquidity" label="DEX Liquidity" description="Decentralized exchange depth and volume" maxPoints={2.5} />
                  <ScoreField name="tradingVolume" label="Trading Volume" description="Volume-to-market cap ratios, consistency" maxPoints={2.5} />
                  <ScoreField name="marketStability" label="Market Stability" description="Price stability, market maturity, volatility" maxPoints={2.5} />
                </div>
              </Card>

              {/* Submit Button */}
              <div className="flex justify-center pt-6">
                <Button 
                  type="submit" 
                  size="lg"
                  disabled={createEvaluationMutation.isPending}
                  className="min-w-48"
                >
                  {createEvaluationMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Calculating Score...
                    </>
                  ) : (
                    `Evaluate Project (${totalScore.toFixed(1)}/100)`
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </section>
  );
}