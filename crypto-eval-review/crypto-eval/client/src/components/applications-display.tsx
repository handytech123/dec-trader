import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Building2, 
  Globe, 
  TrendingUp, 
  Users, 
  CheckCircle, 
  AlertTriangle, 
  Clock,
  Target,
  Lightbulb,
  Shield
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface RealWorldApplication {
  category: string;
  description: string;
  adoptionLevel: 'Concept' | 'Pilot' | 'Active' | 'Scaled' | 'Mainstream';
  evidence: string[];
  impact: 'Low' | 'Medium' | 'High' | 'Transformative';
  geographicReach: string[];
}

interface ApplicationAnalysis {
  projectName: string;
  tokenSymbol: string;
  summary: string;
  primaryUseCase: string;
  problemSolved: string;
  targetUsers: string[];
  applications: RealWorldApplication[];
  competitiveAdvantage: string;
  adoptionBarriers: string[];
  futureOutlook: string;
  realWorldScore: number;
}

interface ApplicationsDisplayProps {
  projectName: string;
  tokenSymbol: string;
}

export default function ApplicationsDisplay({ projectName, tokenSymbol }: ApplicationsDisplayProps) {
  const { data: analysis, isLoading, error } = useQuery<ApplicationAnalysis>({
    queryKey: ['/api/applications', projectName, tokenSymbol],
    enabled: Boolean(projectName && tokenSymbol),
  });

  const getAdoptionBadge = (level: string) => {
    const badges = {
      'Mainstream': { color: 'bg-green-500', icon: CheckCircle },
      'Scaled': { color: 'bg-blue-500', icon: TrendingUp },
      'Active': { color: 'bg-emerald-500', icon: Users },
      'Pilot': { color: 'bg-yellow-500', icon: Clock },
      'Concept': { color: 'bg-gray-500', icon: Lightbulb }
    };
    
    const badge = badges[level as keyof typeof badges] || badges.Concept;
    const Icon = badge.icon;
    
    return (
      <Badge className={`${badge.color} text-white`}>
        <Icon className="w-3 h-3 mr-1" />
        {level}
      </Badge>
    );
  };

  const getImpactBadge = (impact: string) => {
    const colors = {
      'Transformative': 'bg-purple-500',
      'High': 'bg-red-500',
      'Medium': 'bg-orange-500',
      'Low': 'bg-gray-400'
    };
    
    return (
      <Badge className={`${colors[impact as keyof typeof colors]} text-white`}>
        {impact} Impact
      </Badge>
    );
  };

  if (isLoading) {
    return (
      <Card className="shadow-sm border border-gray-200">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Building2 className="mr-2 h-5 w-5 text-blue-600" />
            Real-World Applications Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !analysis) {
    return (
      <Card className="shadow-sm border border-red-200 bg-red-50">
        <CardContent className="p-6">
          <div className="flex items-center text-red-600">
            <AlertTriangle className="mr-2 h-5 w-5" />
            <span>Unable to load real-world applications analysis</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Executive Summary */}
      <Card className="shadow-sm border border-gray-200">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center">
              <Building2 className="mr-2 h-5 w-5 text-blue-600" />
              Real-World Applications Analysis
            </div>
            <div className="flex items-center space-x-2">
              <div className="text-2xl font-bold text-blue-600">{analysis.realWorldScore}/100</div>
              <div className="text-sm text-gray-500">Applications Score</div>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-gray-800 leading-relaxed">{analysis.summary}</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium text-gray-900 flex items-center">
                <Target className="mr-2 h-4 w-4 text-green-600" />
                Problem Solved
              </h4>
              <p className="text-sm text-gray-600">{analysis.problemSolved}</p>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium text-gray-900 flex items-center">
                <Users className="mr-2 h-4 w-4 text-blue-600" />
                Target Users
              </h4>
              <div className="flex flex-wrap gap-1">
                {analysis.targetUsers.slice(0, 4).map((user, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    {user}
                  </Badge>
                ))}
                {analysis.targetUsers.length > 4 && (
                  <Badge variant="secondary" className="text-xs">
                    +{analysis.targetUsers.length - 4} more
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Primary Use Case */}
      <Card className="shadow-sm border border-gray-200">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Lightbulb className="mr-2 h-5 w-5 text-yellow-500" />
            Primary Use Case
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-700 leading-relaxed">{analysis.primaryUseCase}</p>
        </CardContent>
      </Card>

      {/* Applications Breakdown */}
      <Card className="shadow-sm border border-gray-200">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Globe className="mr-2 h-5 w-5 text-emerald-600" />
            Application Categories ({analysis.applications.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {analysis.applications.map((app, index) => (
            <div key={index} className="border-l-4 border-blue-200 pl-4 space-y-3">
              <div className="flex items-start justify-between">
                <h4 className="text-lg font-medium text-gray-900">{app.category}</h4>
                <div className="flex items-center space-x-2">
                  {getAdoptionBadge(app.adoptionLevel)}
                  {getImpactBadge(app.impact)}
                </div>
              </div>
              
              <p className="text-gray-700 leading-relaxed">{app.description}</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h5 className="text-sm font-medium text-gray-800 mb-2 flex items-center">
                    <CheckCircle className="mr-1 h-3 w-3 text-green-500" />
                    Evidence
                  </h5>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {app.evidence.map((evidence, evidenceIndex) => (
                      <li key={evidenceIndex} className="flex items-start">
                        <span className="text-gray-400 mr-2">•</span>
                        {evidence}
                      </li>
                    ))}
                  </ul>
                </div>
                
                <div>
                  <h5 className="text-sm font-medium text-gray-800 mb-2 flex items-center">
                    <Globe className="mr-1 h-3 w-3 text-blue-500" />
                    Geographic Reach
                  </h5>
                  <div className="flex flex-wrap gap-1">
                    {app.geographicReach.map((region, regionIndex) => (
                      <Badge key={regionIndex} variant="outline" className="text-xs">
                        {region}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Competitive Analysis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="shadow-sm border border-gray-200">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Shield className="mr-2 h-5 w-5 text-purple-600" />
              Competitive Advantage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 leading-relaxed">{analysis.competitiveAdvantage}</p>
          </CardContent>
        </Card>

        <Card className="shadow-sm border border-gray-200">
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="mr-2 h-5 w-5 text-orange-600" />
              Adoption Barriers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {analysis.adoptionBarriers.map((barrier, index) => (
                <li key={index} className="flex items-start text-gray-700">
                  <span className="text-orange-500 mr-2 mt-1">•</span>
                  {barrier}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Future Outlook */}
      <Card className="shadow-sm border border-gray-200">
        <CardHeader>
          <CardTitle className="flex items-center">
            <TrendingUp className="mr-2 h-5 w-5 text-green-600" />
            Future Outlook
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-700 leading-relaxed">{analysis.futureOutlook}</p>
          
          {/* Applications Progress */}
          <div className="mt-4 space-y-3">
            <h5 className="text-sm font-medium text-gray-800">Application Maturity Progress</h5>
            {analysis.applications.map((app, index) => {
              const adoptionProgress = {
                'Mainstream': 100,
                'Scaled': 80,
                'Active': 60,
                'Pilot': 40,
                'Concept': 20
              }[app.adoptionLevel];
              
              return (
                <div key={index} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">{app.category}</span>
                    <span className="text-gray-500">{app.adoptionLevel}</span>
                  </div>
                  <Progress value={adoptionProgress} className="h-2" />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}