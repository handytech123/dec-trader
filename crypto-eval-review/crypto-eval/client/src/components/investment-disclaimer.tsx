import { AlertTriangle, Shield, Info } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface InvestmentDisclaimerProps {
  variant?: "banner" | "card" | "compact";
  className?: string;
}

export default function InvestmentDisclaimer({ variant = "card", className = "" }: InvestmentDisclaimerProps) {
  if (variant === "banner") {
    return (
      <Alert className={`border-amber-200 bg-amber-50 text-amber-800 ${className}`} data-testid="disclaimer-banner">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription className="text-sm">
          <strong>Research Tool Only:</strong> This analysis is for educational and research purposes. 
          Not financial advice. Consult professionals before making investment decisions.
        </AlertDescription>
      </Alert>
    );
  }

  if (variant === "compact") {
    return (
      <div className={`text-xs text-gray-500 border-l-2 border-amber-400 pl-3 py-2 bg-amber-50/50 ${className}`} data-testid="disclaimer-compact">
        <div className="flex items-center gap-2">
          <Shield className="h-3 w-3 text-amber-600" />
          <span>Research tool - Not investment advice</span>
        </div>
      </div>
    );
  }

  return (
    <Card className={`border-amber-200 bg-amber-50/50 ${className}`} data-testid="disclaimer-card">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div className="space-y-2">
            <h4 className="font-semibold text-amber-800 text-sm">Important Investment Disclaimer</h4>
            <div className="text-sm text-amber-700 space-y-1">
              <p><strong>Research and Analysis Tool Only</strong></p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li>This platform provides educational research and analysis</li>
                <li>Not licensed financial advice or investment recommendations</li>
                <li>Past performance does not guarantee future results</li>
                <li>Cryptocurrency investments carry high risk of loss</li>
                <li>Always conduct your own due diligence</li>
                <li>Consult qualified financial professionals before investing</li>
              </ul>
            </div>
            <div className="flex items-center gap-2 text-xs text-amber-600">
              <Info className="h-3 w-3" />
              <span>Enhanced Framework v4.0 for institutional-grade analysis quality</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}