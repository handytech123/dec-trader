import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Target, 
  Briefcase, 
  TrendingUp, 
  Shield, 
  CheckCircle2, 
  AlertTriangle,
  Globe,
  Building2,
  Users,
  Star
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface CryptoSummary {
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

interface RealWorldPerformance {
  useCaseValidation: {
    score: number;
    evidence: string[];
    marketDemand: 'High' | 'Medium' | 'Low' | 'Unproven';
  };
  adoptionTraction: {
    score: number;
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

interface CryptoSummaryDisplayProps {
  symbol: string;
  projectName?: string;
}

export default function CryptoSummaryDisplay({ symbol, projectName }: CryptoSummaryDisplayProps) {
  // Fetch crypto summary
  const { data: summaryData, isLoading: summaryLoading } = useQuery({
    queryKey: ['/api/crypto-summary', symbol, projectName],
    queryFn: async () => {
      const params = projectName ? `?projectName=${encodeURIComponent(projectName)}` : '';
      const response = await fetch(`/api/crypto-summary/${symbol}${params}`);
      if (!response.ok) throw new Error('Failed to fetch crypto summary');
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Fetch real-world performance
  const { data: performanceData, isLoading: performanceLoading } = useQuery({
    queryKey: ['/api/real-world-performance', symbol],
    queryFn: async () => {
      const response = await fetch(`/api/real-world-performance/${symbol}`);
      if (!response.ok) throw new Error('Failed to fetch real-world performance');
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  const summary = summaryData?.data as CryptoSummary | undefined;
  const performance = performanceData?.data as RealWorldPerformance | undefined;

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-blue-600';
    if (score >= 40) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getBadgeColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'high':
      case 'strong':
      case 'large':
      case 'extensive':
      case 'leading':
      case 'proven':
      case 'growing':
      case 'global':
        return 'bg-green-100 text-green-800';
      case 'medium':
      case 'moderate':
      case 'emerging':
      case 'developing':
      case 'stable':
      case 'regional':
        return 'bg-blue-100 text-blue-800';
      case 'low':
      case 'weak':
      case 'small':
      case 'limited':
      case 'niche':
      case 'unproven':
      case 'declining':
      case 'local':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (summaryLoading && performanceLoading) {
    return (
      <div className="space-y-4">
        <Card>
          <CardContent className="p-6">
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
              <div className="h-20 bg-gray-200 rounded"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="crypto-summary-display">
      {/* Project Overview */}
      {summary && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Target className="mr-2 h-5 w-5 text-blue-600" />
              {summary.projectName} ({summary.symbol}) Overview
            </CardTitle>
            <CardDescription>
              Based on CoinMarketCap project description and analysis
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Description */}
            <div>
              <h4 className="font-medium text-sm text-gray-700 mb-2">Project Description</h4>
              <p className="text-gray-600 text-sm leading-relaxed">{summary.description}</p>
            </div>

            {/* Primary Use Case */}
            <div>
              <h4 className="font-medium text-sm text-gray-700 mb-2">Primary Use Case</h4>
              <Badge variant="outline" className="text-sm">
                <Briefcase className="mr-1 h-3 w-3" />
                {summary.primaryUseCase}
              </Badge>
            </div>

            {/* Real-World Applications */}
            <div>
              <h4 className="font-medium text-sm text-gray-700 mb-2">Real-World Applications</h4>
              <div className="flex flex-wrap gap-2">
                {summary.realWorldApplications.map((app, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    <Globe className="mr-1 h-3 w-3" />
                    {app}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Target Market */}
            <div>
              <h4 className="font-medium text-sm text-gray-700 mb-2">Target Market</h4>
              <Badge className="bg-purple-100 text-purple-800">
                <Users className="mr-1 h-3 w-3" />
                {summary.targetMarket}
              </Badge>
            </div>

            {/* Technology Overview */}
            <div>
              <h4 className="font-medium text-sm text-gray-700 mb-2">Technology Overview</h4>
              <p className="text-gray-600 text-xs leading-relaxed">{summary.technologyOverview}</p>
            </div>

            {/* Adoption Metrics */}
            <div>
              <h4 className="font-medium text-sm text-gray-700 mb-3">Adoption Indicators</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-600">Social Presence</span>
                    <Badge className={getBadgeColor(summary.adoptionMetrics.socialPresence)}>
                      {summary.adoptionMetrics.socialPresence}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-600">Community Size</span>
                    <Badge className={getBadgeColor(summary.adoptionMetrics.communitySize)}>
                      {summary.adoptionMetrics.communitySize}
                    </Badge>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-600">Partnership Level</span>
                    <Badge className={getBadgeColor(summary.adoptionMetrics.partnershipLevel)}>
                      {summary.adoptionMetrics.partnershipLevel}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-gray-600">Website Traffic</span>
                    <Badge className={getBadgeColor(summary.adoptionMetrics.websiteTraffic)}>
                      {summary.adoptionMetrics.websiteTraffic}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            {/* Strengths and Risks */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium text-sm text-gray-700 mb-2 flex items-center">
                  <CheckCircle2 className="mr-1 h-4 w-4 text-green-600" />
                  Strengths & Opportunities
                </h4>
                <ul className="space-y-1">
                  {summary.strengthsAndOpportunities.map((strength, index) => (
                    <li key={index} className="text-xs text-gray-600 flex items-start">
                      <Star className="mr-1 h-3 w-3 text-green-500 mt-0.5 flex-shrink-0" />
                      {strength}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-sm text-gray-700 mb-2 flex items-center">
                  <AlertTriangle className="mr-1 h-4 w-4 text-orange-600" />
                  Risk Factors
                </h4>
                <ul className="space-y-1">
                  {summary.riskFactors.map((risk, index) => (
                    <li key={index} className="text-xs text-gray-600 flex items-start">
                      <Shield className="mr-1 h-3 w-3 text-orange-500 mt-0.5 flex-shrink-0" />
                      {risk}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Real-World Performance Analysis */}
      {performance && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="mr-2 h-5 w-5 text-green-600" />
              Real-World Performance Analysis
            </CardTitle>
            <CardDescription>
              Quantitative assessment of adoption and market validation
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Performance Scores */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Use Case Validation</span>
                    <span className={`text-sm font-bold ${getScoreColor(performance.useCaseValidation.score)}`}>
                      {performance.useCaseValidation.score}/100
                    </span>
                  </div>
                  <Progress value={performance.useCaseValidation.score} className="h-2" />
                  <Badge className={getBadgeColor(performance.useCaseValidation.marketDemand)} size="sm">
                    Market Demand: {performance.useCaseValidation.marketDemand}
                  </Badge>
                </div>
                
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-medium">Adoption Traction</span>
                    <span className={`text-sm font-bold ${getScoreColor(performance.adoptionTraction.score)}`}>
                      {performance.adoptionTraction.score}/100
                    </span>
                  </div>
                  <Progress value={performance.adoptionTraction.score} className="h-2" />
                  <div className="flex gap-1 mt-1">
                    <Badge className={getBadgeColor(performance.adoptionTraction.userBase)} size="sm">
                      User Base: {performance.adoptionTraction.userBase}
                    </Badge>
                    <Badge className={getBadgeColor(performance.adoptionTraction.enterpriseAdoption)} size="sm">
                      Enterprise: {performance.adoptionTraction.enterpriseAdoption}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-sm mb-2">Competitive Position</h4>
                  <div className="space-y-1">
                    <Badge className={getBadgeColor(performance.competitivePosition.marketShare)}>
                      <Building2 className="mr-1 h-3 w-3" />
                      Market Share: {performance.competitivePosition.marketShare}
                    </Badge>
                    <Badge className={getBadgeColor(performance.competitivePosition.differentiationStrength)}>
                      Differentiation: {performance.competitivePosition.differentiationStrength}
                    </Badge>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium text-sm mb-2">Sustainability</h4>
                  <div className="space-y-1">
                    <Badge className={getBadgeColor(performance.sustainabilityFactors.businessModel)}>
                      Business Model: {performance.sustainabilityFactors.businessModel}
                    </Badge>
                    <Badge className={getBadgeColor(performance.sustainabilityFactors.longTermViability)}>
                      Long-term Viability: {performance.sustainabilityFactors.longTermViability}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            {/* Evidence and Competitive Moats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium text-sm text-gray-700 mb-2">Validation Evidence</h4>
                <ul className="space-y-1">
                  {performance.useCaseValidation.evidence.map((evidence, index) => (
                    <li key={index} className="text-xs text-gray-600 flex items-start">
                      <CheckCircle2 className="mr-1 h-3 w-3 text-green-500 mt-0.5 flex-shrink-0" />
                      {evidence}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-medium text-sm text-gray-700 mb-2">Competitive Advantages</h4>
                <ul className="space-y-1">
                  {performance.competitivePosition.competitiveMoat.map((moat, index) => (
                    <li key={index} className="text-xs text-gray-600 flex items-start">
                      <Shield className="mr-1 h-3 w-3 text-blue-500 mt-0.5 flex-shrink-0" />
                      {moat}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Revenue Streams */}
            <div>
              <h4 className="font-medium text-sm text-gray-700 mb-2">Revenue Streams</h4>
              <div className="flex flex-wrap gap-2">
                {performance.sustainabilityFactors.revenueStreams.map((stream, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {stream}
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* No Data States */}
      {!summary && !summaryLoading && (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-gray-500">No detailed project information available from CoinMarketCap for {symbol}.</p>
          </CardContent>
        </Card>
      )}

      {!performance && !performanceLoading && (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-gray-500">Real-world performance analysis not available for {symbol}.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}