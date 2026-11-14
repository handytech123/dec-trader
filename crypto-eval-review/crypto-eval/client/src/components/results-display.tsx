import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Trophy, CheckCircle, AlertTriangle, XCircle, FileText, ShoppingCart, ExternalLink, Globe, BarChart, Shield } from "lucide-react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from "recharts";
import CryptoSummaryDisplay from "@/components/crypto-summary-display";
import type { ProjectEvaluation } from "@shared/schema";

interface ResultsDisplayProps {
  evaluation: ProjectEvaluation;
  markets?: {
    totalPairs: number;
    topExchanges: string[];
    exchanges: Array<{
      name: string;
      slug: string;
      volume_24h: number;
      market_pairs: Array<{
        market_pair: string;
        category: string;
        volume_24h: number;
        price: number;
      }>;
    }>;
    availability: string;
    realWorldAnalysis?: any;
    coinMarketCap?: any;
    dexScreener?: any;
    cryptoStats?: any;
    youtube?: any;
  };
}

export default function ResultsDisplay({ evaluation, markets }: ResultsDisplayProps) {
  const {
    overallScore,
    riskLevel,
    technologyScore,
    teamScore,
    problemSolutionScore,
    realWorldUtilityScore,
    fundamentalTractionScore,
    speculativeTractionScore,
    tokenomicsScore,
    marketQualityScore,
    narrativeSummary,
    projectName,
    supplyUnlockRisk,
    liquidityRisk,
    developmentRisk,
    regulatoryRisk,
    centralizationRisk,
    concentrationRisk,
    riskScoreModifier
  } = evaluation;

  // Enhanced Framework v4.0 radar data - normalized to 0-100
  const radarData = [
    { category: "Technology", score: ((technologyScore || 0) / 5) * 100 },
    { category: "Team", score: ((teamScore || 0) / 5) * 100 },
    { category: "Tokenomics", score: ((tokenomicsScore || 0) / 5) * 100 },
    { category: "Risk Management", score: ((evaluation.riskScore || 0) / 5) * 100 },
    { category: "Market Quality", score: marketQualityScore || 0 },
    { category: "Traction", score: ((evaluation.tractionScore || 0) / 5) * 100 },
  ];

  // Use actual realistic scores from Enhanced Framework v4.0
  const categoryScores = [
    { 
      name: "Risk Assessment", 
      score: Math.round((evaluation.riskScore || 0) * 0.25), // Apply actual weighting
      maxScore: 25,
      color: "bg-red-600"
    },
    { 
      name: "Enhanced Tokenomics", 
      score: Math.round((tokenomicsScore || 0) * 0.20), // Apply actual weighting
      maxScore: 20,
      color: "bg-warning"
    },
    { 
      name: "Technology", 
      score: Math.round((technologyScore || 0) * 0.15), // Apply actual weighting
      maxScore: 15,
      color: "bg-primary"
    },
    { 
      name: "Fundamental Traction", 
      score: Math.round((fundamentalTractionScore || 0) * 0.15), // Apply actual weighting
      maxScore: 15,
      color: "bg-blue-600"
    },
    { 
      name: "Market Quality", 
      score: Math.round((marketQualityScore || 0) * 0.10), // Apply actual weighting
      maxScore: 10,
      color: "bg-indigo-600"
    },
    { 
      name: "Speculative Traction", 
      score: Math.round((speculativeTractionScore || 0) * 0.10), // Apply actual weighting
      maxScore: 10,
      color: "bg-emerald-500"
    },
    { 
      name: "Team Assessment", 
      score: Math.round((teamScore || 0) * 0.05), // Apply actual weighting
      maxScore: 5,
      color: "bg-success"
    },
  ];

  const getRiskBadge = () => {
    switch (riskLevel) {
      case "low":
        return (
          <Badge className="bg-success/10 text-success hover:bg-success/20">
            <CheckCircle className="mr-2 h-4 w-4" />
            Low Risk
          </Badge>
        );
      case "moderate":
        return (
          <Badge className="bg-warning/10 text-warning hover:bg-warning/20">
            <AlertTriangle className="mr-2 h-4 w-4" />
            Moderate Risk
          </Badge>
        );
      case "high":
        return (
          <Badge className="bg-danger/10 text-danger hover:bg-danger/20">
            <XCircle className="mr-2 h-4 w-4" />
            High Risk
          </Badge>
        );
      default:
        return null;
    }
  };

  const getRiskCounts = () => {
    const scores = [technologyScore, teamScore, problemSolutionScore, realWorldUtilityScore, fundamentalTractionScore, tokenomicsScore].filter(score => score !== null);
    const lowRisk = scores.filter(score => score >= 12).length;
    const mediumRisk = scores.filter(score => score >= 8 && score < 12).length;
    const highRisk = scores.filter(score => score < 8).length;
    
    return { lowRisk, mediumRisk, highRisk };
  };

  const riskCounts = getRiskCounts();

  return (
    <section className="space-y-6">
      {/* Overall Score */}
      <Card className="shadow-sm border border-gray-200">
        <CardContent className="p-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
            <Trophy className="mr-3 h-6 w-6 text-warning" />
            Evaluation Results - {projectName}
          </h3>
          
          {/* Blockchain Badge */}
          {evaluation.blockchain && (
            <div className="mb-4 flex justify-center">
              <span className="px-3 py-1 bg-blue-100 text-blue-700 text-sm font-medium rounded-full">
                🔗 {evaluation.blockchain}
              </span>
            </div>
          )}
          
          {/* Overall Score Display */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-32 h-32 rounded-full bg-gradient-to-br from-primary to-blue-600 text-white mb-4">
              <div className="text-center">
                <div className="text-3xl font-bold">{Math.round(overallScore || 0)}</div>
                <div className="text-sm opacity-90">out of 100</div>
              </div>
            </div>
            <h4 className="text-xl font-semibold text-gray-900 mb-2">Overall Project Score</h4>
            {getRiskBadge()}
          </div>

          {/* Risk Assessment */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="text-center p-4 border border-gray-200 rounded-lg">
              <div className="w-8 h-8 bg-success rounded-full mx-auto mb-2 flex items-center justify-center">
                <CheckCircle className="h-4 w-4 text-white" />
              </div>
              <div className="text-sm font-medium text-gray-900">Low Risk</div>
              <div className="text-xs text-gray-500">{riskCounts.lowRisk} factors</div>
            </div>
            <div className="text-center p-4 border border-gray-200 rounded-lg">
              <div className="w-8 h-8 bg-warning rounded-full mx-auto mb-2 flex items-center justify-center">
                <AlertTriangle className="h-4 w-4 text-white" />
              </div>
              <div className="text-sm font-medium text-gray-900">Medium Risk</div>
              <div className="text-xs text-gray-500">{riskCounts.mediumRisk} factors</div>
            </div>
            <div className="text-center p-4 border border-gray-200 rounded-lg">
              <div className="w-8 h-8 bg-danger rounded-full mx-auto mb-2 flex items-center justify-center">
                <XCircle className="h-4 w-4 text-white" />
              </div>
              <div className="text-sm font-medium text-gray-900">High Risk</div>
              <div className="text-xs text-gray-500">{riskCounts.highRisk} factors</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Category Breakdown */}
      <Card className="shadow-sm border border-gray-200">
        <CardContent className="p-8">
          <h4 className="text-lg font-semibold text-gray-900 mb-6">Category Breakdown</h4>
          
          {/* Enhanced Framework v4.0 Category Scores - FIXED */}
          <div className="space-y-4 mb-8">
            <h5 className="text-sm font-semibold text-gray-900 mb-3">Enhanced Framework v4.0 Analysis</h5>
            {categoryScores.map((category, index) => {
              // Calculate percentage for progress bar (0-100%)
              const progressPercentage = (category.score / category.maxScore) * 100;
              return (
                <div key={index} className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700">{category.name}</span>
                  <div className="flex items-center space-x-3">
                    <Progress
                      value={Math.min(100, progressPercentage)}
                      className="w-32"
                    />
                    <span className="text-sm font-medium text-gray-900 w-12">
                      {category.score.toFixed(1)}/{category.maxScore}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Enhanced Framework v4.0 Radar Chart */}
          <div className="bg-gray-50 rounded-lg p-6">
            <h5 className="text-sm font-semibold text-gray-900 mb-4 text-center">Enhanced Framework v4.0 Visualization</h5>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="category" tick={{ fontSize: 12 }} />
                  <PolarRadiusAxis 
                    angle={90} 
                    domain={[0, 100]} 
                    tick={{ fontSize: 10 }}
                    tickCount={6}
                  />
                  <Radar
                    name="Score"
                    dataKey="score"
                    stroke="hsl(207, 90%, 54%)"
                    fill="hsl(207, 90%, 54%)"
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-gray-600 text-center mt-2">
              All scores normalized to 0-100 scale for accurate comparison
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Enhanced Framework v4.0 Advanced Intelligence */}
      {(evaluation.advancedRiskIntelligence || evaluation.marketIntelligence) && (
        <Card className="shadow-sm border border-gray-200">
          <CardContent className="p-8">
            <h4 className="text-lg font-semibold text-gray-900 mb-6 flex items-center">
              <Shield className="mr-2 h-5 w-5 text-blue-600" />
              Advanced Intelligence Analysis
            </h4>
            
            <div className="grid md:grid-cols-2 gap-6">
              {/* Advanced Risk Intelligence */}
              {evaluation.advancedRiskIntelligence && (
                <div className="space-y-4">
                  <h5 className="font-semibold text-gray-800">Risk Intelligence</h5>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Correlation Risk</span>
                      <span className="text-sm font-medium">{evaluation.advancedRiskIntelligence.correlationRisk}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Regulatory Risk</span>
                      <span className="text-sm font-medium">{evaluation.advancedRiskIntelligence.regulatoryRisk}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Overall Risk Score</span>
                      <span className="text-sm font-medium">{evaluation.advancedRiskIntelligence.overallRiskScore}%</span>
                    </div>
                  </div>
                  
                  {evaluation.advancedRiskIntelligence.recommendations?.length > 0 && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                      <h6 className="text-sm font-medium text-blue-800 mb-2">Risk Recommendations</h6>
                      <ul className="text-xs text-blue-700 space-y-1">
                        {evaluation.advancedRiskIntelligence.recommendations.map((rec, index) => (
                          <li key={index}>• {rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
              
              {/* Enhanced Market Intelligence */}
              {evaluation.marketIntelligence && (
                <div className="space-y-4">
                  <h5 className="font-semibold text-gray-800">Market Intelligence</h5>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Market Tier</span>
                      <Badge className="text-xs">{evaluation.marketIntelligence.marketTier}</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Institutional Adoption</span>
                      <span className="text-sm font-medium">{evaluation.marketIntelligence.institutionalAdoption}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Liquidity Depth</span>
                      <span className="text-sm font-medium">{evaluation.marketIntelligence.liquidityDepth}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Market Quality</span>
                      <span className="text-sm font-medium">{evaluation.marketIntelligence.overallMarketQuality}%</span>
                    </div>
                  </div>
                  
                  {evaluation.marketIntelligence.insights?.length > 0 && (
                    <div className="mt-4 p-3 bg-green-50 rounded-lg">
                      <h6 className="text-sm font-medium text-green-800 mb-2">Market Insights</h6>
                      <ul className="text-xs text-green-700 space-y-1">
                        {evaluation.marketIntelligence.insights.map((insight, index) => (
                          <li key={index}>• {insight}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Markets & Exchanges */}
      {markets && (
        <Card className="shadow-sm border border-gray-200">
          <CardContent className="p-8">
            <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <ShoppingCart className="mr-2 h-5 w-5 text-primary" />
              Where to Buy {evaluation.projectName}
            </h4>
            
            <div className="grid md:grid-cols-2 gap-6">
              {/* Exchange Overview */}
              <div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                  <div className="flex items-center mb-2">
                    <ExternalLink className="mr-2 h-4 w-4 text-blue-600" />
                    <span className="text-sm font-medium text-blue-800">Market Overview</span>
                  </div>
                  <p className="text-xs text-blue-700 mb-2">{markets.availability}</p>
                  <div className="text-sm text-blue-600">
                    <span className="font-medium">{markets.totalPairs}</span> trading pairs available
                  </div>
                </div>
                
                {/* Top Exchanges */}
                {markets.topExchanges && markets.topExchanges.length > 0 && (
                  <div>
                    <h5 className="text-sm font-semibold text-gray-900 mb-3">Available on Exchanges</h5>
                    <div className="flex flex-wrap gap-2">
                      {markets.topExchanges.map((exchange, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {exchange}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              
              {/* Top Trading Pairs */}
              {markets.exchanges && markets.exchanges.length > 0 && (
                <div>
                  <h5 className="text-sm font-semibold text-gray-900 mb-3">Top Trading Pairs</h5>
                  <div className="space-y-2">
                    {markets.exchanges.slice(0, 3).map((exchange, index) => (
                      <div key={index} className="bg-gray-50 rounded-lg p-3">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-sm font-medium text-gray-900">{exchange.name}</span>
                          <span className="text-xs text-gray-500">
                            ${(exchange.volume_24h / 1000000).toFixed(1)}M vol
                          </span>
                        </div>
                        {exchange.market_pairs.slice(0, 2).map((pair, pairIndex) => (
                          <div key={pairIndex} className="text-xs text-gray-600">
                            {pair.market_pair} • ${pair.price.toFixed(4)}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Real-World Use Cases Section */}
      {(evaluation.realWorldAnalysis || (evaluation.realWorldScore && evaluation.realWorldScore > 0)) && (
        <Card className="shadow-sm border border-gray-200">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Globe className="mr-2 h-5 w-5" />
              Real-World Applications & Technology
            </CardTitle>
            <CardDescription>
              Practical adoption, use cases, and real-world utility analysis
            </CardDescription>
          </CardHeader>
          <CardContent>
            {(() => {
              try {
                const realWorldData = typeof evaluation.realWorldAnalysis === 'string' 
                  ? JSON.parse(evaluation.realWorldAnalysis) 
                  : evaluation.realWorldAnalysis;
                
                return (
                  <>
                    {/* Overall Score Display */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                      <div className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
                        <h4 className="font-semibold text-gray-800 mb-2">Real-World Score</h4>
                        <div className="flex items-center space-x-3">
                          <div className="text-3xl font-bold text-primary">{Math.round(evaluation.realWorldScore || 0)}/100</div>
                          <Progress value={evaluation.realWorldScore || 0} className="flex-1" />
                        </div>
                      </div>
                      <div className="p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg">
                        <h4 className="font-semibold text-gray-800 mb-2">Use Case Level</h4>
                        <Badge className="bg-blue-100 text-blue-800 text-lg px-3 py-1">
                          {realWorldData?.useCaseLevel || 'Emerging'}
                        </Badge>
                        <p className="text-sm text-gray-600 mt-2">
                          Trend: <span className="font-medium text-blue-600">
                            {realWorldData?.adoptionTrend || 'Growing'}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Category Breakdown */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                      <div className="p-3 bg-green-50 rounded-lg">
                        <h5 className="font-semibold text-green-800 mb-1 text-sm">Payment Infrastructure</h5>
                        <div className="flex items-center space-x-2">
                          <div className="text-xl font-bold text-green-700">
                            {realWorldData?.categoryScores?.paymentInfrastructure || 0}/25
                          </div>
                          <Progress 
                            value={((realWorldData?.categoryScores?.paymentInfrastructure || 0) / 25) * 100} 
                            className="flex-1 h-2" 
                          />
                        </div>
                      </div>

                      <div className="p-3 bg-blue-50 rounded-lg">
                        <h5 className="font-semibold text-blue-800 mb-1 text-sm">Enterprise Adoption</h5>
                        <div className="flex items-center space-x-2">
                          <div className="text-xl font-bold text-blue-700">
                            {realWorldData?.categoryScores?.enterpriseAdoption || 0}/25
                          </div>
                          <Progress 
                            value={((realWorldData?.categoryScores?.enterpriseAdoption || 0) / 25) * 100} 
                            className="flex-1 h-2" 
                          />
                        </div>
                      </div>

                      <div className="p-3 bg-purple-50 rounded-lg">
                        <h5 className="font-semibold text-purple-800 mb-1 text-sm">Industry Applications</h5>
                        <div className="flex items-center space-x-2">
                          <div className="text-xl font-bold text-purple-700">
                            {realWorldData?.categoryScores?.industryApplications || 0}/25
                          </div>
                          <Progress 
                            value={((realWorldData?.categoryScores?.industryApplications || 0) / 25) * 100} 
                            className="flex-1 h-2" 
                          />
                        </div>
                      </div>

                      <div className="p-3 bg-orange-50 rounded-lg">
                        <h5 className="font-semibold text-orange-800 mb-1 text-sm">DeFi Applications</h5>
                        <div className="flex items-center space-x-2">
                          <div className="text-xl font-bold text-orange-700">
                            {realWorldData?.categoryScores?.defiFinancialServices || 0}/25
                          </div>
                          <Progress 
                            value={((realWorldData?.categoryScores?.defiFinancialServices || 0) / 25) * 100} 
                            className="flex-1 h-2" 
                          />
                        </div>
                      </div>
                    </div>

                    {/* Detailed Use Case Evidence */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Evidence and Use Cases */}
                      {realWorldData?.evidence && realWorldData.evidence.length > 0 && (
                        <div>
                          <h5 className="font-semibold text-gray-800 mb-3">Use Case Evidence</h5>
                          <div className="space-y-3">
                            {realWorldData.evidence.map((evidence: any, index: number) => (
                              <div key={index} className="border-l-4 border-blue-500 pl-3 py-2 bg-gray-50 rounded-r">
                                <div className="flex items-center justify-between mb-1">
                                  <h6 className="font-medium text-sm">{evidence.category}</h6>
                                  <Badge variant="outline" className="text-xs">{evidence.adoptionLevel}</Badge>
                                </div>
                                <p className="text-xs text-gray-600 mb-2">{evidence.description}</p>
                                {evidence.evidence && evidence.evidence.length > 0 && (
                                  <ul className="text-xs space-y-1">
                                    {evidence.evidence.slice(0, 3).map((item: string, i: number) => (
                                      <li key={i} className="flex items-start">
                                        <span className="text-blue-500 mr-1">•</span>
                                        {item}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Strengths and Analysis */}
                      <div>
                        <h5 className="font-semibold text-gray-800 mb-3">Technology & Adoption Analysis</h5>
                        
                        {realWorldData?.strengths && realWorldData.strengths.length > 0 && (
                          <div className="mb-4">
                            <h6 className="font-medium text-green-700 mb-2">Key Strengths</h6>
                            <ul className="space-y-1">
                              {realWorldData.strengths.map((strength: string, index: number) => (
                                <li key={index} className="flex items-start text-sm">
                                  <span className="text-green-500 mr-2">✓</span>
                                  {strength}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {realWorldData?.weaknesses && realWorldData.weaknesses.length > 0 && (
                          <div className="mb-4">
                            <h6 className="font-medium text-red-700 mb-2">Areas for Growth</h6>
                            <ul className="space-y-1">
                              {realWorldData.weaknesses.map((weakness: string, index: number) => (
                                <li key={index} className="flex items-start text-sm">
                                  <span className="text-red-500 mr-2">!</span>
                                  {weakness}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {realWorldData?.geographicDistribution && realWorldData.geographicDistribution.length > 0 && (
                          <div>
                            <h6 className="font-medium text-blue-700 mb-2">Geographic Reach</h6>
                            <div className="flex flex-wrap gap-2">
                              {realWorldData.geographicDistribution.map((region: string, index: number) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                  {region}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                );
              } catch (error) {
                return (
                  <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-center mb-2">
                      <Globe className="mr-2 h-4 w-4 text-yellow-600" />
                      <span className="text-sm font-medium text-yellow-800">Real-World Analysis Complete</span>
                    </div>
                    <p className="text-xs text-yellow-700">
                      This cryptocurrency scored {Math.round(evaluation.realWorldScore || 0)}/100 for real-world use cases including payment infrastructure, enterprise adoption, industry applications, and DeFi integration.
                    </p>
                  </div>
                );
              }
            })()}
          </CardContent>
        </Card>
      )}

      {/* Narrative Summary */}
      <Card className="shadow-sm border border-gray-200">
        <CardContent className="p-8">
          <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <FileText className="mr-2 h-5 w-5 text-primary" />
            Analysis Summary
          </h4>
          <div className="prose prose-sm text-gray-600 max-w-none">
            <p className="whitespace-pre-line">{narrativeSummary}</p>
          </div>
          
          {/* Data Sources */}
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center mb-2">
              <CheckCircle className="mr-2 h-4 w-4 text-green-600" />
              <span className="text-sm font-medium text-green-800">Comprehensive Data Analysis</span>
            </div>
            <p className="text-xs text-green-700">
              Enhanced Framework v4.0 uses institutional-grade analysis: Advanced Risk Intelligence (correlation, regulatory, portfolio-level), Enhanced Market Intelligence (liquidity depth, institutional adoption, market structure), plus comprehensive real-time data from 5+ sources including CoinPaprika, CoinMarketCap, CoinStats, and specialized analytics engines.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Enhanced Project Analysis with CoinMarketCap Data */}
      {evaluation.tokenSymbol && (
        <Card className="shadow-sm border border-gray-200">
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="mr-2 h-5 w-5 text-blue-600" />
              Enhanced Project Analysis
            </CardTitle>
            <CardDescription>
              Comprehensive analysis using CoinMarketCap project descriptions and real-world performance data
            </CardDescription>
          </CardHeader>
          <CardContent className="p-8">
            <CryptoSummaryDisplay 
              symbol={evaluation.tokenSymbol} 
              projectName={evaluation.projectName}
            />
          </CardContent>
        </Card>
      )}

    </section>
  );
}
