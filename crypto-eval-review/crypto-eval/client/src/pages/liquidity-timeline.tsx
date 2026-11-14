import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Droplet, Clock, Activity } from "lucide-react";

type HistoryEntry = {
  timestamp: number;
  sellability: number;
  liquidityUsd: number;
  impactPct: number;
  state: "SELLABLE" | "TRANSITION" | "ILLIQUID";
};

type TimelineResponse = {
  key: string;
  symbol: string;
  history: HistoryEntry[];
};

function StateEmoji({ state }: { state: HistoryEntry["state"] }) {
  const icons = {
    SELLABLE: "🟢",
    TRANSITION: "🟡",
    ILLIQUID: "🔴",
  };
  return <span>{icons[state]}</span>;
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleString();
}

function formatLiquidity(usd: number): string {
  if (usd >= 1_000_000) return `$${(usd / 1_000_000).toFixed(2)}M`;
  if (usd >= 1_000) return `$${(usd / 1_000).toFixed(1)}k`;
  return `$${usd.toLocaleString()}`;
}

export default function LiquidityTimelinePage() {
  const params = useParams();
  const [, navigate] = useLocation();
  const poolKey = params.key ? decodeURIComponent(params.key) : "";

  const { data, isLoading, isError } = useQuery({
    queryKey: ["/api/liquidity/timeline", poolKey],
    queryFn: async () => {
      const r = await fetch(`/api/liquidity/timeline/${encodeURIComponent(poolKey)}`);
      if (!r.ok) throw new Error("Failed to fetch timeline");
      return (await r.json()) as TimelineResponse;
    },
    enabled: !!poolKey,
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
      <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" onClick={() => navigate("/liquidity")}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Watchlist
            </Button>
            <div className="flex items-center gap-2">
              <Droplet className="h-5 w-5 text-cyan-500" />
              <span className="font-semibold">Liquidity Timeline</span>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {isLoading && (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              Loading timeline...
            </CardContent>
          </Card>
        )}

        {isError && (
          <Card className="border-destructive">
            <CardContent className="py-12 text-center text-destructive">
              Failed to load timeline data.
            </CardContent>
          </Card>
        )}

        {data && (
          <>
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  {data.symbol}
                </CardTitle>
                <p className="text-sm text-muted-foreground font-mono">{data.key}</p>
              </CardHeader>
            </Card>

            {data.history.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  No history data available for this pool.
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Clock className="h-4 w-4" />
                    State History ({data.history.length} snapshots)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 max-h-[600px] overflow-y-auto">
                    {[...data.history].reverse().map((entry, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-4 py-2 px-3 rounded bg-muted/50 text-sm"
                      >
                        <span className="text-muted-foreground w-44 flex-shrink-0">
                          {formatDate(entry.timestamp)}
                        </span>
                        <span className="w-8">
                          <StateEmoji state={entry.state} />
                        </span>
                        <span className="w-20 font-medium">{entry.state}</span>
                        <span className="text-muted-foreground">
                          Sellability: <span className="font-mono">{entry.sellability}</span>
                        </span>
                        <span className="text-muted-foreground ml-auto">
                          {formatLiquidity(entry.liquidityUsd)}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}
