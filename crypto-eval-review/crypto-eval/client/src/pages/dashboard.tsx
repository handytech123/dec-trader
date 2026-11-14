/**
 * Dashboard page for comprehensive crypto analysis and backtesting
 */

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useQuery } from '@tanstack/react-query';
import ProjectSearch from '@/components/project-search';
import { 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  DollarSign, 
  GitBranch, 
  Download,
  LineChart,
  BarChart3,
  AlertTriangle,
  CheckCircle,
  ArrowLeft
} from 'lucide-react';

interface MacroData {
  m2MoneySupply: {
    current: number;
    trend: string;
    change_6m: number;
  };
  federalFundsRate: {
    current: number;
    trend: string;
    change_6m: number;
  };
  inflationRate: {
    current: number;
    trend: string;
    change_6m: number;
  };
  riskScore: number;
  liquidityRegime: string;
}

interface DevData {
  developmentScore: number;
  recentCommits: number;
  repositoryHealth: {
    status: string;
    score: number;
  };
}

interface RealWorldData {
  totalScore: number;
  categoryScores: {
    paymentInfrastructure: number;
    enterpriseAdoption: number;
    industryApplications: number;
    defiFinancialServices: number;
  };
  useCaseLevel: 'Experimental' | 'Emerging' | 'Growing' | 'Established' | 'Mainstream';
  evidence: Array<{
    category: string;
    description: string;
    evidence: string[];
    adoptionLevel: 'Pilot' | 'Active' | 'Scaled' | 'Mainstream';
    geographicReach: 'Local' | 'Regional' | 'National' | 'Global';
  }>;
  strengths: string[];
  weaknesses: string[];
  adoptionTrend: 'Declining' | 'Stable' | 'Growing' | 'Accelerating';
  geographicDistribution: string[];
}

interface BacktestData {
  backtestResult: {
    strategy: string;
    totalReturn: number;
    annualizedReturn: number;
    maxDrawdown: number;
    sharpeRatio: number;
    winRate: number;
  };
  interpretation: {
    performance: string;
    riskLevel: string;
    consistency: string;
  };
}

export default function Dashboard() {
  const [selectedProject, setSelectedProject] = useState('');
  const [selectedProjectData, setSelectedProjectData] = useState<{ id: string; name: string; symbol: string } | null>(null);
  const [selectedStrategy, setSelectedStrategy] = useState<'default' | 'bull-optimized' | 'bear-optimized' | 'risk-adjusted'>('default');
  const [realWorldProject, setRealWorldProject] = useState<{ id: string; name: string; symbol: string } | null>(null);

  // Fetch macro indicators
  const { data: macroData, isLoading: macroLoading } = useQuery<MacroData>({
    queryKey: ['/api/macro/indicators'],
    refetchInterval: 300000 // Refetch every 5 minutes
  });

  // Fetch development metrics
  const { data: devData, isLoading: devLoading } = useQuery<DevData>({
    queryKey: ['/api/development', selectedProject],
    enabled: !!selectedProject
  });

  // Fetch real-world use case analysis
  const { data: realWorldData, isLoading: realWorldLoading } = useQuery<RealWorldData>({
    queryKey: ['/api/real-world-use-cases', realWorldProject?.name, realWorldProject?.symbol],
    enabled: !!realWorldProject
  });

  const handleProjectSelect = (project: { id: string; name: string; symbol: string }) => {
    setSelectedProjectData(project);
    setSelectedProject(project.name);
  };

  const handleRealWorldProjectSelect = (project: { id: string; name: string; symbol: string }) => {
    setRealWorldProject(project);
  };

  // Fetch backtesting results
  const { data: backtestData, isLoading: backtestLoading } = useQuery<BacktestData>({
    queryKey: ['/api/backtest', selectedStrategy],
    refetchInterval: 600000 // Refetch every 10 minutes
  });

  const getTrendIcon = (trend: string) => {
    if (trend === 'rising' || trend === 'expanding') return <TrendingUp className="h-4 w-4 text-green-500" />;
    if (trend === 'falling' || trend === 'contracting') return <TrendingDown className="h-4 w-4 text-red-500" />;
    return <Activity className="h-4 w-4 text-gray-500" />;
  };

  const getRegimeColor = (regime: string) => {
    switch (regime) {
      case 'risk-on': return 'bg-green-100 text-green-800';
      case 'risk-off': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-2 sm:space-x-4">
              <a href="/" className="flex items-center text-blue-600 hover:text-blue-800">
                <ArrowLeft className="h-4 w-4 mr-1" />
                <span className="text-sm font-medium hidden sm:inline">Back to CryptoScore</span>
                <span className="text-sm font-medium sm:hidden">Back</span>
              </a>
              <div className="h-6 w-px bg-gray-300 hidden sm:block"></div>
              <h1 className="text-base sm:text-xl font-bold text-gray-900">Dashboard</h1>
            </div>
            <div className="flex gap-1 sm:gap-2">
              <a href="/hidden-gems">
                <Button size="sm" variant="ghost" className="text-purple-600 px-2 sm:px-3">
                  <span className="text-xs sm:text-sm">Gems</span>
                </Button>
              </a>
              <a href="/one-touch">
                <Button size="sm" variant="ghost" className="text-emerald-600 px-2 sm:px-3">
                  <span className="text-xs sm:text-sm">10x</span>
                </Button>
              </a>
              <a href="/liquidity">
                <Button size="sm" variant="ghost" className="text-cyan-600 px-2 sm:px-3">
                  <span className="text-xs sm:text-sm">Liq</span>
                </Button>
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-1">
        <Tabs defaultValue="macro" className="space-y-6">
          <TabsList className="flex w-full overflow-x-auto">
            <TabsTrigger value="macro" className="flex-shrink-0">Macro</TabsTrigger>
            <TabsTrigger value="development" className="flex-shrink-0">Dev</TabsTrigger>
            <TabsTrigger value="real-world" className="flex-shrink-0">Real-World</TabsTrigger>
            <TabsTrigger value="backtesting" className="flex-shrink-0">Backtest</TabsTrigger>
            <TabsTrigger value="markets" className="flex-shrink-0">Markets</TabsTrigger>
          </TabsList>

          {/* Macro Analysis Tab */}
          <TabsContent value="macro" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* M2 Money Supply */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">M2 Money Supply</CardTitle>
                  {macroData?.m2MoneySupply && getTrendIcon(macroData.m2MoneySupply.trend)}
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    ${macroData?.m2MoneySupply?.current ? (macroData.m2MoneySupply.current / 1000).toFixed(1) : '21.1'}T
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {macroData?.m2MoneySupply?.change_6m ? 
                      `${macroData.m2MoneySupply.change_6m > 0 ? '+' : ''}${macroData.m2MoneySupply.change_6m.toFixed(1)}% 6M` : 
                      '+2.3% YoY (Placeholder)'
                    }
                  </p>
                </CardContent>
              </Card>

              {/* Federal Funds Rate */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Fed Funds Rate</CardTitle>
                  {macroData?.federalFundsRate && getTrendIcon(macroData.federalFundsRate.trend)}
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {macroData?.federalFundsRate?.current ? `${macroData.federalFundsRate.current.toFixed(2)}%` : '5.25%'}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {macroData?.federalFundsRate?.change_6m ? 
                      `${macroData.federalFundsRate.change_6m > 0 ? '+' : ''}${macroData.federalFundsRate.change_6m.toFixed(2)}% 6M` : 
                      'Stable (Placeholder)'
                    }
                  </p>
                </CardContent>
              </Card>

              {/* Inflation Rate */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Inflation Rate</CardTitle>
                  {macroData?.inflationRate && getTrendIcon(macroData.inflationRate.trend)}
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {macroData?.inflationRate?.current ? `${macroData.inflationRate.current.toFixed(1)}%` : '3.1%'}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {macroData?.inflationRate?.change_6m ? 
                      `${macroData.inflationRate.change_6m > 0 ? '+' : ''}${macroData.inflationRate.change_6m.toFixed(1)}% 6M` : 
                      '-0.2% 6M (Placeholder)'
                    }
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Crypto Risk Assessment */}
            <Card>
              <CardHeader>
                <CardTitle>Crypto Market Risk Assessment</CardTitle>
                <CardDescription>
                  Current regime analysis based on macroeconomic indicators
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Risk Score</span>
                  <div className="flex items-center space-x-2">
                    <Progress value={macroData?.riskScore || 65} className="w-32" />
                    <span className="text-sm font-bold">{macroData?.riskScore || 65}/100</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Liquidity Regime</span>
                  <Badge className={getRegimeColor(macroData?.liquidityRegime || 'neutral')}>
                    {macroData?.liquidityRegime || 'Neutral'}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Development Tab */}
          <TabsContent value="development" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Development Activity Analysis</CardTitle>
                <CardDescription>
                  Analyze GitHub activity and development health for crypto projects
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-lg font-semibold text-gray-900 flex items-center">
                      <GitBranch className="mr-2 h-5 w-5 text-primary" />
                      Select Cryptocurrency Project
                    </h4>
                    {selectedProjectData && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedProjectData(null);
                          setSelectedProject('');
                        }}
                        className="flex items-center"
                      >
                        <ArrowLeft className="mr-1 h-4 w-4" />
                        New Search
                      </Button>
                    )}
                  </div>
                  <ProjectSearch
                    onProjectSelect={handleProjectSelect}
                    selectedProject={selectedProjectData}
                  />
                </div>

                {devLoading && selectedProject && (
                  <div className="text-center py-8">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    <p className="mt-2 text-sm text-muted-foreground">Analyzing development metrics...</p>
                  </div>
                )}

                {devData && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                          <GitBranch className="h-5 w-5 text-blue-500" />
                          <div>
                            <p className="text-sm font-medium">Development Score</p>
                            <p className="text-2xl font-bold">{devData.developmentScore}/100</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                          <Activity className="h-5 w-5 text-green-500" />
                          <div>
                            <p className="text-sm font-medium">Recent Commits</p>
                            <p className="text-2xl font-bold">{devData.recentCommits}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="h-5 w-5 text-purple-500" />
                          <div>
                            <p className="text-sm font-medium">Repository Health</p>
                            <Badge className={devData.repositoryHealth?.status === 'excellent' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}>
                              {devData.repositoryHealth?.status || 'N/A'}
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {!devData && selectedProject && !devLoading && (
                  <div className="text-center py-8 text-muted-foreground">
                    <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
                    <p>Unable to fetch development data. GitHub API key required for full functionality.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Real-World Use Cases Tab */}
          <TabsContent value="real-world" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Real-World Use Case Analysis</CardTitle>
                <CardDescription>
                  Evaluate practical adoption and utility across payments, enterprise, industry applications, and DeFi
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="real-world-project">Select Cryptocurrency</Label>
                  <ProjectSearch 
                    onProjectSelect={handleRealWorldProjectSelect}
                  />
                </div>

                {realWorldLoading && (
                  <div className="text-center py-8">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    <p className="mt-2 text-sm text-muted-foreground">Analyzing real-world use cases...</p>
                  </div>
                )}

                {realWorldData && realWorldProject && (
                  <div className="space-y-6">
                    {/* Overall Score Card */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                          <span>{realWorldProject.name} ({realWorldProject.symbol}) - Real-World Analysis</span>
                          <Badge className={`${
                            realWorldData.useCaseLevel === 'Mainstream' ? 'bg-green-100 text-green-800' :
                            realWorldData.useCaseLevel === 'Established' ? 'bg-blue-100 text-blue-800' :
                            realWorldData.useCaseLevel === 'Growing' ? 'bg-yellow-100 text-yellow-800' :
                            realWorldData.useCaseLevel === 'Emerging' ? 'bg-orange-100 text-orange-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {realWorldData.useCaseLevel}
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          <div>
                            <p className="text-sm font-medium mb-2">Overall Real-World Score</p>
                            <div className="flex items-center space-x-3">
                              <div className="text-3xl font-bold">{realWorldData.totalScore}/100</div>
                              <Progress value={realWorldData.totalScore} className="flex-1" />
                            </div>
                          </div>
                          <div>
                            <p className="text-sm font-medium mb-2">Adoption Trend</p>
                            <Badge className={`${
                              realWorldData.adoptionTrend === 'Accelerating' ? 'bg-green-100 text-green-800' :
                              realWorldData.adoptionTrend === 'Growing' ? 'bg-blue-100 text-blue-800' :
                              realWorldData.adoptionTrend === 'Stable' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }`}>
                              {realWorldData.adoptionTrend}
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Category Scores */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center space-x-2">
                            <DollarSign className="h-5 w-5 text-green-500" />
                            <div className="flex-1">
                              <p className="text-sm font-medium">Payment Infrastructure</p>
                              <div className="flex items-center space-x-2 mt-1">
                                <div className="text-xl font-bold">{realWorldData.categoryScores.paymentInfrastructure}</div>
                                <Progress value={(realWorldData.categoryScores.paymentInfrastructure / 25) * 100} className="flex-1 h-2" />
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center space-x-2">
                            <BarChart3 className="h-5 w-5 text-blue-500" />
                            <div className="flex-1">
                              <p className="text-sm font-medium">Enterprise Adoption</p>
                              <div className="flex items-center space-x-2 mt-1">
                                <div className="text-xl font-bold">{realWorldData.categoryScores.enterpriseAdoption}</div>
                                <Progress value={(realWorldData.categoryScores.enterpriseAdoption / 25) * 100} className="flex-1 h-2" />
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center space-x-2">
                            <CheckCircle className="h-5 w-5 text-purple-500" />
                            <div className="flex-1">
                              <p className="text-sm font-medium">Industry Applications</p>
                              <div className="flex items-center space-x-2 mt-1">
                                <div className="text-xl font-bold">{realWorldData.categoryScores.industryApplications}</div>
                                <Progress value={(realWorldData.categoryScores.industryApplications / 25) * 100} className="flex-1 h-2" />
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center space-x-2">
                            <LineChart className="h-5 w-5 text-orange-500" />
                            <div className="flex-1">
                              <p className="text-sm font-medium">DeFi Applications</p>
                              <div className="flex items-center space-x-2 mt-1">
                                <div className="text-xl font-bold">{realWorldData.categoryScores.defiFinancialServices}</div>
                                <Progress value={(realWorldData.categoryScores.defiFinancialServices / 25) * 100} className="flex-1 h-2" />
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Evidence and Analysis */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Evidence */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Use Case Evidence</CardTitle>
                        </CardHeader>
                        <CardContent>
                          {realWorldData.evidence.length > 0 ? (
                            <div className="space-y-4">
                              {realWorldData.evidence.map((evidence, index) => (
                                <div key={index} className="border-l-4 border-blue-500 pl-4">
                                  <div className="flex items-center justify-between mb-2">
                                    <h4 className="font-semibold">{evidence.category}</h4>
                                    <Badge variant="outline">{evidence.adoptionLevel}</Badge>
                                  </div>
                                  <p className="text-sm text-muted-foreground mb-2">{evidence.description}</p>
                                  <ul className="text-sm space-y-1">
                                    {evidence.evidence.map((item, i) => (
                                      <li key={i} className="flex items-start">
                                        <span className="text-blue-500 mr-2">•</span>
                                        {item}
                                      </li>
                                    ))}
                                  </ul>
                                  <div className="mt-2">
                                    <Badge variant="secondary" className="text-xs">
                                      {evidence.geographicReach} Reach
                                    </Badge>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-muted-foreground">No significant real-world evidence found.</p>
                          )}
                        </CardContent>
                      </Card>

                      {/* Strengths & Weaknesses */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Analysis Summary</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            <div>
                              <h4 className="font-semibold text-green-700 mb-2">Strengths</h4>
                              {realWorldData.strengths.length > 0 ? (
                                <ul className="space-y-1">
                                  {realWorldData.strengths.map((strength, index) => (
                                    <li key={index} className="flex items-start text-sm">
                                      <span className="text-green-500 mr-2">✓</span>
                                      {strength}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-sm text-muted-foreground">No notable strengths identified.</p>
                              )}
                            </div>

                            <div>
                              <h4 className="font-semibold text-red-700 mb-2">Areas for Improvement</h4>
                              {realWorldData.weaknesses.length > 0 ? (
                                <ul className="space-y-1">
                                  {realWorldData.weaknesses.map((weakness, index) => (
                                    <li key={index} className="flex items-start text-sm">
                                      <span className="text-red-500 mr-2">!</span>
                                      {weakness}
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="text-sm text-muted-foreground">No significant weaknesses identified.</p>
                              )}
                            </div>

                            <div>
                              <h4 className="font-semibold text-blue-700 mb-2">Geographic Distribution</h4>
                              <div className="flex flex-wrap gap-2">
                                {realWorldData.geographicDistribution.map((region, index) => (
                                  <Badge key={index} variant="outline" className="text-xs">
                                    {region}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                )}

                {!realWorldData && realWorldProject && !realWorldLoading && (
                  <div className="text-center py-8 text-muted-foreground">
                    <AlertTriangle className="h-8 w-8 mx-auto mb-2" />
                    <p>Unable to analyze real-world use cases for this project.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Backtesting Tab */}
          <TabsContent value="backtesting" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Strategy Backtesting</CardTitle>
                <CardDescription>
                  Analyze historical performance of different scoring strategies based on ChatGPT recommendations
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-4">
                  <Label htmlFor="strategy">Strategy</Label>
                  <select
                    id="strategy"
                    value={selectedStrategy}
                    onChange={(e) => setSelectedStrategy(e.target.value as any)}
                    className="border rounded px-3 py-2"
                  >
                    <option value="default">Default Weights</option>
                    <option value="bull-optimized">Bull Market Optimized</option>
                    <option value="bear-optimized">Bear Market Optimized</option>
                    <option value="risk-adjusted">Risk Adjusted</option>
                  </select>
                </div>

                {backtestLoading && (
                  <div className="text-center py-8">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    <p className="mt-2 text-sm text-muted-foreground">Running backtest analysis...</p>
                  </div>
                )}

                {backtestData && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                          <TrendingUp className="h-5 w-5 text-green-500" />
                          <div>
                            <p className="text-sm font-medium">Total Return</p>
                            <p className="text-2xl font-bold">+{backtestData.backtestResult.totalReturn}%</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                          <BarChart3 className="h-5 w-5 text-blue-500" />
                          <div>
                            <p className="text-sm font-medium">Sharpe Ratio</p>
                            <p className="text-2xl font-bold">{backtestData.backtestResult.sharpeRatio}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                          <AlertTriangle className="h-5 w-5 text-red-500" />
                          <div>
                            <p className="text-sm font-medium">Max Drawdown</p>
                            <p className="text-2xl font-bold">{backtestData.backtestResult.maxDrawdown}%</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                          <LineChart className="h-5 w-5 text-purple-500" />
                          <div>
                            <p className="text-sm font-medium">Win Rate</p>
                            <p className="text-2xl font-bold">{backtestData.backtestResult.winRate}%</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center space-x-2">
                          <DollarSign className="h-5 w-5 text-yellow-500" />
                          <div>
                            <p className="text-sm font-medium">Annualized Return</p>
                            <p className="text-2xl font-bold">{backtestData.backtestResult.annualizedReturn}%</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="p-4">
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm">Performance:</span>
                            <Badge variant={backtestData.interpretation.performance === 'Strong' ? 'default' : 'secondary'}>
                              {backtestData.interpretation.performance}
                            </Badge>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm">Risk Level:</span>
                            <Badge variant={backtestData.interpretation.riskLevel === 'High' ? 'destructive' : 'secondary'}>
                              {backtestData.interpretation.riskLevel}
                            </Badge>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm">Consistency:</span>
                            <Badge variant={backtestData.interpretation.consistency === 'Excellent' ? 'default' : 'secondary'}>
                              {backtestData.interpretation.consistency}
                            </Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Live Markets Tab */}
          <TabsContent value="markets" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Live Market Data</CardTitle>
                <CardDescription>
                  Real-time cryptocurrency market information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  <BarChart3 className="h-12 w-12 mx-auto mb-4" />
                  <p>Live market data integration coming soon</p>
                  <Button className="mt-4" disabled>
                    <Download className="mr-2 h-4 w-4" />
                    Export Market Data
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}