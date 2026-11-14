import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sparkles, RefreshCw, TrendingUp, DollarSign, BarChart3, Shield, ArrowLeft, Coins } from "lucide-react";

type Item = {
  symbol: string;
  name: string;
  rank: number;
  marketCapUsd: number;
  volume24hUsd: number;
  numExchanges: number;
  pickScore: number;
  scores: { total: number; fundamentals: number; tokenomics: number; technology: number; risk: number };
  reasons: string[];
};

export default function OneTouchPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["/api/one-touch-gems"],
    queryFn: async () => {
      const r = await fetch("/api/one-touch-gems");
      if (!r.ok) throw new Error("Failed");
      return (await r.json()) as { generatedAt: string; count: number; items: Item[] };
    },
    refetchOnWindowFocus: false,
  });

  useEffect(() => { refetch(); }, [refetch]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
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
              <a href="/liquidity">
                <Button size="sm" variant="ghost" className="text-cyan-600">
                  Liq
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

      <div className="p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Sparkles className="h-8 w-8 text-primary" />
                <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent" data-testid="heading-one-touch">
                  One-Touch 10x Gems
                </h1>
              </div>
              <p className="text-muted-foreground max-w-2xl" data-testid="text-description">
                Curated small/mid-caps with tradable liquidity and strong fundamentals. Auto-ranks by Fundamentals, 
                Tokenomics, Technology and lower risk.
              </p>
            </div>
            <Button
              onClick={() => refetch()}
              disabled={isLoading}
              className="gap-2"
              size="lg"
              data-testid="button-refresh"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
              {isLoading ? "Scanning…" : "Refresh"}
            </Button>
          </div>

        {/* Error State */}
        {isError && (
          <Card className="bg-destructive/10 border-destructive mb-6">
            <CardContent className="pt-6">
              <p className="text-destructive font-medium">Failed to load results. Please try again.</p>
            </CardContent>
          </Card>
        )}

        {/* Empty State */}
        {!isLoading && data?.items?.length === 0 && (
          <Card className="bg-muted/50">
            <CardContent className="pt-6">
              <p className="text-muted-foreground text-center">No candidates passed filters. Try again later.</p>
            </CardContent>
          </Card>
        )}

        {/* Results Grid */}
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          {data?.items?.map((g) => (
            <Card 
              key={g.symbol} 
              className="group hover:shadow-lg transition-all duration-300 border-2 hover:border-primary/50"
              data-testid={`card-gem-${g.symbol}`}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1 flex-1">
                    <CardTitle className="text-xl group-hover:text-primary transition-colors" data-testid={`text-name-${g.symbol}`}>
                      {g.name}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono" data-testid={`text-symbol-${g.symbol}`}>
                        {g.symbol}
                      </Badge>
                      <span className="text-xs text-muted-foreground" data-testid={`text-rank-${g.symbol}`}>
                        Rank #{g.rank}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1 text-primary font-bold text-lg" data-testid={`text-pickscore-${g.symbol}`}>
                      <TrendingUp className="h-4 w-4" />
                      {g.pickScore.toFixed(1)}
                    </div>
                    <div className="text-xs text-muted-foreground">PickScore</div>
                    <Badge variant="secondary" className="mt-1" data-testid={`text-total-${g.symbol}`}>
                      Total {g.scores.total.toFixed(1)}
                    </Badge>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* Key Metrics Grid */}
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <DollarSign className="h-3 w-3" />
                      <span>Market Cap</span>
                    </div>
                    <div className="font-semibold" data-testid={`text-mcap-${g.symbol}`}>
                      ${Math.round(g.marketCapUsd ?? 0).toLocaleString()}
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <BarChart3 className="h-3 w-3" />
                      <span>Vol 24h</span>
                    </div>
                    <div className="font-semibold" data-testid={`text-volume-${g.symbol}`}>
                      ${Math.round(g.volume24hUsd ?? 0).toLocaleString()}
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    <div className="text-muted-foreground">Exchanges</div>
                    <div className="font-semibold" data-testid={`text-exchanges-${g.symbol}`}>
                      {g.numExchanges ?? "—"}
                    </div>
                  </div>
                  
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Shield className="h-3 w-3" />
                      <span>Risk</span>
                    </div>
                    <div className="font-semibold" data-testid={`text-risk-${g.symbol}`}>
                      {(g.scores.risk ?? 0).toFixed(1)}
                    </div>
                  </div>
                </div>

                {/* Score Breakdown */}
                <div className="space-y-2 p-3 bg-muted/50 rounded-lg">
                  <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Score Breakdown
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <div className="text-muted-foreground">Fund.</div>
                      <div className="font-semibold">{g.scores.fundamentals.toFixed(1)}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Token.</div>
                      <div className="font-semibold">{g.scores.tokenomics.toFixed(1)}</div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Tech.</div>
                      <div className="font-semibold">{g.scores.technology.toFixed(1)}</div>
                    </div>
                  </div>
                </div>

                {/* Reasons/Tags */}
                <div className="flex flex-wrap gap-2">
                  {g.reasons.map((r, i) => (
                    <Badge 
                      key={i} 
                      variant="outline" 
                      className="text-xs bg-primary/5 hover:bg-primary/10 transition-colors"
                    >
                      {r}
                    </Badge>
                  ))}
                </div>

                {/* Action Links */}
                <div className="flex gap-3 pt-2 border-t">
                  <a
                    className="text-sm font-medium text-primary hover:underline flex items-center gap-1"
                    href={`https://coinmarketcap.com/currencies/${(g.name || "").toLowerCase().replace(/\s+/g, "-")}/`}
                    target="_blank" 
                    rel="noreferrer"
                    data-testid={`link-cmc-${g.symbol}`}
                  >
                    View on CMC →
                  </a>
                  <a
                    className="text-sm font-medium text-primary hover:underline flex items-center gap-1"
                    href={`https://dexscreener.com/search?q=${encodeURIComponent(g.symbol)}`}
                    target="_blank" 
                    rel="noreferrer"
                    data-testid={`link-dex-${g.symbol}`}
                  >
                    DEXScreener →
                  </a>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

          {/* Footer Info */}
          {data && data.items.length > 0 && (
            <div className="mt-8 text-center text-sm text-muted-foreground">
              <p>
                Showing {data.count} gems • Generated at {new Date(data.generatedAt).toLocaleTimeString()}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
