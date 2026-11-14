import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { BacktestingResults } from "@/components/backtesting-results"
import { Loader2, PlayCircle, Database, TrendingUp, ArrowLeft, Coins } from 'lucide-react'
import InvestmentDisclaimer from "@/components/investment-disclaimer"

export default function BacktestingPage() {
  const [selectedPeriod, setSelectedPeriod] = useState<'3m' | '6m' | '12m'>('6m');
  const queryClient = useQueryClient();

  // Fetch evaluations count
  const { data: evaluations } = useQuery({
    queryKey: ['/api/evaluations'],
    select: (data: any[]) => data?.length || 0
  });

  // Run Enhanced Framework v3.0 backtesting mutation
  const backtestingMutation = useMutation({
    mutationFn: async (period: string) => {
      const response = await fetch('/api/backtesting/framework', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ period, benchmark: 'BTC' })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Enhanced Framework v3.0 backtesting failed');
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/evaluations'] });
    }
  });

  const handleRunBacktest = () => {
    backtestingMutation.mutate(selectedPeriod);
  };

  const isLoading = backtestingMutation.isPending;
  const results = backtestingMutation.data;
  const error = backtestingMutation.error;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Header */}
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            <a href="/" className="flex items-center gap-2 text-blue-600 hover:text-blue-800">
              <ArrowLeft className="h-4 w-4" />
              <span className="text-sm font-medium">Back to CryptoScore</span>
            </a>
            <div className="flex items-center gap-2">
              <Coins className="h-5 w-5 text-primary" />
              <span className="font-semibold text-gray-900">CryptoScore</span>
            </div>
            <div className="flex gap-2">
              <a href="/hidden-gems">
                <Button size="sm" variant="ghost" className="text-purple-600">
                  Gems
                </Button>
              </a>
              <a href="/one-touch">
                <Button size="sm" variant="ghost" className="text-emerald-600">
                  10x
                </Button>
              </a>
              <a href="/dashboard">
                <Button size="sm" variant="ghost" className="text-blue-600">
                  Dashboard
                </Button>
              </a>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto p-6 space-y-6">
        {/* Investment Disclaimer */}
        <InvestmentDisclaimer variant="banner" />
        
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Enhanced Framework v4.0 Backtesting</h1>
        <p className="text-muted-foreground mt-2">
          Validate Enhanced Framework v4.0 with Advanced Intelligence Systems, risk-focused methodology, and institutional-grade analysis
        </p>
      </div>

      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Database className="w-5 h-5 mr-2" />
            Backtesting Configuration
          </CardTitle>
          <CardDescription>
            Run performance validation analysis for the Enhanced Framework v3.0 with systematic fixes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <label className="text-sm font-medium">Analysis Period</label>
              <Select value={selectedPeriod} onValueChange={(value: any) => setSelectedPeriod(value)}>
                <SelectTrigger className="w-full mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="3m">3 Months</SelectItem>
                  <SelectItem value="6m">6 Months</SelectItem>
                  <SelectItem value="12m">12 Months</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex-1">
              <label className="text-sm font-medium">Available Evaluations</label>
              <div className="text-2xl font-bold mt-1">
                {evaluations || 0}
              </div>
            </div>
            
            <div className="flex-1">
              <Button 
                onClick={handleRunBacktest}
                disabled={isLoading || (evaluations || 0) < 5}
                className="w-full mt-6"
                data-testid="button-run-backtest"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Running Analysis...
                  </>
                ) : (
                  <>
                    <PlayCircle className="w-4 h-4 mr-2" />
                    Run Backtesting
                  </>
                )}
              </Button>
            </div>
          </div>
          
          {(evaluations || 0) < 5 && (
            <Alert className="mt-4">
              <AlertDescription>
                Minimum 5 evaluations required for statistical significance. 
                Current count: {evaluations || 0}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Error Display */}
      {error && (
        <Alert variant="destructive">
          <AlertDescription>
            {error instanceof Error ? error.message : 'An unexpected error occurred'}
          </AlertDescription>
        </Alert>
      )}

      {/* Results */}
      {results && (
        <div>
          <div className="flex items-center mb-4">
            <TrendingUp className="w-5 h-5 mr-2" />
            <h2 className="text-xl font-semibold">
              Backtesting Results - {selectedPeriod.toUpperCase()} Analysis
            </h2>
          </div>
          <BacktestingResults results={results} />
        </div>
      )}

      {/* Methodology Information */}
      <Card>
        <CardHeader>
          <CardTitle>Backtesting Methodology</CardTitle>
          <CardDescription>
            How framework accuracy is measured and validated
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-2">Performance Metrics</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• <strong>Price Returns:</strong> Token price performance over period</li>
                <li>• <strong>Market Cap Changes:</strong> Market valuation evolution</li>
                <li>• <strong>Volume Growth:</strong> Trading activity development</li>
                <li>• <strong>Adoption Metrics:</strong> User base and utility growth</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-medium mb-2">Accuracy Calculation</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• <strong>Category Accuracy:</strong> Individual scoring effectiveness</li>
                <li>• <strong>Risk Prediction:</strong> Risk level vs actual volatility</li>
                <li>• <strong>Overall Correlation:</strong> Score vs performance alignment</li>
                <li>• <strong>Validation Status:</strong> Statistical significance thresholds</li>
              </ul>
            </div>
          </div>
          
          <div className="mt-6 p-4 bg-muted/50 rounded-lg">
            <h4 className="font-medium mb-2">Gap Analysis Improvements (v2.1)</h4>
            <div className="text-sm text-muted-foreground">
              <p>
                This backtesting validates the enhanced framework addressing overlap elimination, 
                tokenomics depth, data-backed speculation metrics, expanded risk assessment, and 
                performance feedback loops for continuous methodology improvement.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}