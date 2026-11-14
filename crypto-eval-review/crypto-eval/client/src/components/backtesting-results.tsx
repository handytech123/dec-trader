import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts'
import { AlertTriangle, CheckCircle, AlertCircle, TrendingUp, TrendingDown } from 'lucide-react'

interface BacktestingResultsProps {
  results: {
    totalEvaluations: number;
    averageAccuracy: number;
    categoryPerformance: Record<string, number>;
    riskModelAccuracy: number;
    recommendedAdjustments: string[];
    lastUpdated: string;
  };
}

export function BacktestingResults({ results }: BacktestingResultsProps) {
  const categoryData = Object.entries(results.categoryPerformance).map(([category, accuracy]) => ({
    category: category.charAt(0).toUpperCase() + category.slice(1).replace(/([A-Z])/g, ' $1'),
    accuracy: Math.round(accuracy),
    fill: accuracy >= 70 ? '#22c55e' : accuracy >= 60 ? '#f59e0b' : '#ef4444'
  }));

  const radarData = categoryData.map(item => ({
    category: item.category.split(' ')[0], // Shortened for radar chart
    accuracy: item.accuracy,
    fullMark: 100
  }));

  const getAccuracyStatus = (accuracy: number) => {
    if (accuracy >= 80) return { color: 'green', icon: CheckCircle, label: 'Excellent' };
    if (accuracy >= 70) return { color: 'blue', icon: TrendingUp, label: 'Good' };
    if (accuracy >= 60) return { color: 'yellow', icon: AlertCircle, label: 'Moderate' };
    return { color: 'red', icon: TrendingDown, label: 'Needs Improvement' };
  };

  const overallStatus = getAccuracyStatus(results.averageAccuracy);
  const riskStatus = getAccuracyStatus(results.riskModelAccuracy);

  const priorityAdjustments = results.recommendedAdjustments.filter(adj => 
    adj.includes('major methodology revision') || adj.includes('Risk model accuracy low')
  );
  
  const categoryAdjustments = results.recommendedAdjustments.filter(adj => 
    adj.includes('category underperforming')
  );

  const systemAdjustments = results.recommendedAdjustments.filter(adj => 
    adj.includes('Score compression') || adj.includes('Framework performing well')
  );

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Framework Accuracy</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-2xl font-bold">{results.averageAccuracy}%</div>
              <Badge variant={overallStatus.color as any} className="ml-2">
                <overallStatus.icon className="w-3 h-3 mr-1" />
                {overallStatus.label}
              </Badge>
            </div>
            <Progress value={results.averageAccuracy} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Risk Model Accuracy</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-2xl font-bold">{results.riskModelAccuracy}%</div>
              <Badge variant={riskStatus.color as any} className="ml-2">
                <riskStatus.icon className="w-3 h-3 mr-1" />
                {riskStatus.label}
              </Badge>
            </div>
            <Progress value={results.riskModelAccuracy} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Evaluations Tested</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{results.totalEvaluations}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Last updated: {new Date(results.lastUpdated).toLocaleDateString()}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Priority Alerts */}
      {priorityAdjustments.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Critical Framework Issues</AlertTitle>
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1 mt-2">
              {priorityAdjustments.map((adjustment, index) => (
                <li key={index} className="text-sm">{adjustment}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {/* Category Performance Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Category Performance Breakdown</CardTitle>
            <CardDescription>
              Accuracy scores for each evaluation category
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={categoryData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="category" 
                  fontSize={11}
                  angle={-45}
                  textAnchor="end"
                  height={80}
                />
                <YAxis fontSize={11} />
                <Tooltip 
                  formatter={(value) => [`${value}%`, 'Accuracy']}
                  labelStyle={{ fontSize: '12px' }}
                />
                <Bar dataKey="accuracy" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Category Accuracy Radar</CardTitle>
            <CardDescription>
              Overall category performance visualization
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="category" fontSize={11} />
                <PolarRadiusAxis angle={45} domain={[0, 100]} fontSize={10} />
                <Radar 
                  name="Accuracy" 
                  dataKey="accuracy" 
                  stroke="#8884d8" 
                  fill="#8884d8" 
                  fillOpacity={0.3}
                  strokeWidth={2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Issues */}
        {categoryAdjustments.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <AlertCircle className="w-4 h-4 mr-2 text-yellow-500" />
                Category Improvements
              </CardTitle>
              <CardDescription>
                Specific categories requiring attention
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {categoryAdjustments.map((adjustment, index) => {
                  const match = adjustment.match(/(\w+) category underperforming \((\d+)%\)/);
                  const categoryName = match?.[1] || 'Unknown';
                  const accuracy = match?.[2] || '0';
                  
                  return (
                    <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div>
                        <div className="font-medium capitalize">{categoryName}</div>
                        <div className="text-sm text-muted-foreground">
                          Review metrics and weightings
                        </div>
                      </div>
                      <Badge variant="secondary">{accuracy}%</Badge>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        {/* System Recommendations */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <CheckCircle className="w-4 h-4 mr-2 text-green-500" />
              System Recommendations
            </CardTitle>
            <CardDescription>
              Framework-level improvements and optimizations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {systemAdjustments.length > 0 ? (
                systemAdjustments.map((adjustment, index) => (
                  <div key={index} className="p-3 bg-muted/50 rounded-lg">
                    <div className="text-sm">{adjustment}</div>
                  </div>
                ))
              ) : (
                <div className="p-3 bg-green-50 dark:bg-green-950/50 rounded-lg">
                  <div className="text-sm text-green-700 dark:text-green-300">
                    No system-level issues detected. Continue monitoring performance.
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Insights</CardTitle>
          <CardDescription>
            Key findings from backtesting analysis
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-sm mb-2">Strongest Categories</h4>
                <div className="space-y-2">
                  {categoryData
                    .sort((a, b) => b.accuracy - a.accuracy)
                    .slice(0, 3)
                    .map((category, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <span className="text-sm">{category.category}</span>
                        <Badge variant="outline">{category.accuracy}%</Badge>
                      </div>
                    ))
                  }
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-sm mb-2">Areas for Improvement</h4>
                <div className="space-y-2">
                  {categoryData
                    .sort((a, b) => a.accuracy - b.accuracy)
                    .slice(0, 3)
                    .map((category, index) => (
                      <div key={index} className="flex items-center justify-between">
                        <span className="text-sm">{category.category}</span>
                        <Badge variant="secondary">{category.accuracy}%</Badge>
                      </div>
                    ))
                  }
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}