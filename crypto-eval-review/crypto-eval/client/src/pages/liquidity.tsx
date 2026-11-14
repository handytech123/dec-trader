import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Droplet, RefreshCw, ArrowLeft, Coins, Activity, AlertCircle } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { LiquiditySparkline } from "@/components/LiquiditySparkline";

type DryRunInfo = {
  open: boolean;
  opportunities: number;
  lastWindowHours: number | null;
};

type CycleMaturity = "NONE" | "EARLY" | "FORMING" | "ESTABLISHED";

type WatchlistItem = {
  key: string;
  symbol: string;
  chain: string;
  dex: string;
  pairAddress: string;
  state: "SELLABLE" | "TRANSITION" | "ILLIQUID";
  sellability: number;
  impactPct: number;
  liquidityUsd: number;
  cycles: number;
  avgRefillDays: number | null;
  lastSeen: string;
  dryRun: DryRunInfo;
  maturity: CycleMaturity;
  trend: number[];
  lastSnapshotAt: string | null;
  snapshotAgeHours: number;
  isStale: boolean;
};

type WatchlistResponse = {
  count: number;
  items: WatchlistItem[];
};

function formatLiquidity(usd: number): string {
  if (usd >= 10_000_000) return `$${(usd / 1_000_000).toFixed(1)}M`;
  if (usd >= 100_000) return `$${(usd / 1_000).toFixed(0)}k`;
  return `$${usd.toLocaleString()}`;
}

function StateBadge({ state }: { state: WatchlistItem["state"] }) {
  const config = {
    SELLABLE: { emoji: "🟢", variant: "default" as const, className: "bg-green-100 text-green-800 border-green-300" },
    TRANSITION: { emoji: "🟡", variant: "secondary" as const, className: "bg-yellow-100 text-yellow-800 border-yellow-300" },
    ILLIQUID: { emoji: "🔴", variant: "destructive" as const, className: "bg-red-100 text-red-800 border-red-300" },
  };
  const c = config[state];
  return (
    <Badge variant={c.variant} className={c.className}>
      {c.emoji} {state}
    </Badge>
  );
}

function DryRunBadge({ dryRun }: { dryRun: DryRunInfo }) {
  if (dryRun.open) {
    return (
      <Badge className="bg-green-500 text-white">
        🟢 OPEN
      </Badge>
    );
  }
  return (
    <span className="text-muted-foreground text-sm">
      {dryRun.opportunities} opp{dryRun.opportunities !== 1 ? "s" : ""}
    </span>
  );
}

function MaturityBadge({ maturity }: { maturity: CycleMaturity }) {
  const config = {
    NONE: { emoji: "⚪", label: "None", tooltip: "No completed cycles", className: "bg-gray-100 text-gray-600" },
    EARLY: { emoji: "🟡", label: "Early", tooltip: "One completed liquidity cycle", className: "bg-yellow-100 text-yellow-800" },
    FORMING: { emoji: "🔵", label: "Forming", tooltip: "Repeated behavior detected", className: "bg-blue-100 text-blue-800" },
    ESTABLISHED: { emoji: "🟢", label: "Established", tooltip: "Consistent multi-cycle pattern", className: "bg-green-100 text-green-800" },
  };
  const c = config[maturity];
  return (
    <Tooltip>
      <TooltipTrigger>
        <Badge variant="outline" className={c.className}>
          {c.emoji} {c.label}
        </Badge>
      </TooltipTrigger>
      <TooltipContent>{c.tooltip}</TooltipContent>
    </Tooltip>
  );
}

export default function LiquidityPage() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["/api/liquidity/watchlist"],
    queryFn: async () => {
      const r = await fetch("/api/liquidity/watchlist");
      if (!r.ok) throw new Error("Failed to fetch watchlist");
      return (await r.json()) as WatchlistResponse;
    },
    refetchOnWindowFocus: false,
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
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
              <a href="/one-touch">
                <Button size="sm" variant="ghost" className="text-amber-600">
                  10x Gems
                </Button>
              </a>
              <a href="/hidden-gems">
                <Button size="sm" variant="ghost" className="text-purple-600">
                  Gems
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
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <Droplet className="h-8 w-8 text-blue-500" />
                <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">
                  Liquidity Watchlist
                </h1>
              </div>
              <p className="text-muted-foreground max-w-2xl">
                Read-only view of tracked liquidity pools. Monitor state changes, cycles, and dry-run opportunities.
              </p>
            </div>
            <Button
              onClick={() => refetch()}
              disabled={isLoading}
              className="gap-2"
              size="lg"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
              {isLoading ? "Loading..." : "Refresh"}
            </Button>
          </div>

          {isError && (
            <Card className="bg-destructive/10 border-destructive mb-6">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="h-5 w-5" />
                  <p className="font-medium">Failed to load watchlist. Please try again.</p>
                </div>
              </CardContent>
            </Card>
          )}

          {!isLoading && data?.count === 0 && (
            <Card className="border-dashed">
              <CardContent className="pt-6">
                <div className="text-center py-12">
                  <Activity className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No liquidity pools tracked</h3>
                  <p className="text-muted-foreground">
                    This page populates as the liquidity engine runs.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {!isLoading && data && data.count > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Tracked Pools ({data.count})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Token</TableHead>
                        <TableHead>Chain</TableHead>
                        <TableHead>DEX</TableHead>
                        <TableHead>State</TableHead>
                        <TableHead>Trend</TableHead>
                        <TableHead className="text-right">Sellability</TableHead>
                        <TableHead className="text-right">Impact %</TableHead>
                        <TableHead className="text-right">Liquidity</TableHead>
                        <TableHead className="text-right">Cycles</TableHead>
                        <TableHead>Maturity</TableHead>
                        <TableHead className="text-right">Avg Refill</TableHead>
                        <TableHead>Dry-Run</TableHead>
                        <TableHead>Last Seen</TableHead>
                        <TableHead>Snapshot Age</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.items.map((item) => (
                        <TableRow key={item.key}>
                          <TableCell className="font-medium">
                            <a 
                              href={`/liquidity/${encodeURIComponent(item.key)}`}
                              className="text-cyan-600 hover:text-cyan-800 hover:underline"
                            >
                              {item.symbol}
                            </a>
                          </TableCell>
                          <TableCell className="capitalize">{item.chain}</TableCell>
                          <TableCell className="capitalize">{item.dex}</TableCell>
                          <TableCell>
                            <StateBadge state={item.state} />
                          </TableCell>
                          <TableCell>
                            <LiquiditySparkline points={item.trend} />
                          </TableCell>
                          <TableCell className="text-right font-mono">{item.sellability}</TableCell>
                          <TableCell className="text-right font-mono">
                            {item.impactPct.toFixed(1)}%
                          </TableCell>
                          <TableCell className="text-right">
                            {item.liquidityUsd >= 10_000_000 ? (
                              <Tooltip>
                                <TooltipTrigger>
                                  <span className="font-mono">{formatLiquidity(item.liquidityUsd)}</span>
                                </TooltipTrigger>
                                <TooltipContent>
                                  ${item.liquidityUsd.toLocaleString()}
                                </TooltipContent>
                              </Tooltip>
                            ) : (
                              <span className="font-mono">{formatLiquidity(item.liquidityUsd)}</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-mono">{item.cycles}</TableCell>
                          <TableCell>
                            <MaturityBadge maturity={item.maturity} />
                          </TableCell>
                          <TableCell className="text-right text-sm text-muted-foreground">
                            {item.avgRefillDays !== null ? `${item.avgRefillDays.toFixed(1)}d` : '-'}
                          </TableCell>
                          <TableCell>
                            <DryRunBadge dryRun={item.dryRun} />
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {new Date(item.lastSeen).toLocaleString()}
                          </TableCell>
                          <TableCell className="text-sm">
                            <div className="flex items-center gap-1.5">
                              <span className="text-muted-foreground">
                                {item.snapshotAgeHours < 1
                                  ? `${Math.round(item.snapshotAgeHours * 60)}m ago`
                                  : `${item.snapshotAgeHours.toFixed(1)}h ago`}
                              </span>
                              {item.isStale && (
                                <Badge variant="outline" className="text-xs px-1.5 py-0 text-amber-600 border-amber-300 bg-amber-50">
                                  Stale
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
