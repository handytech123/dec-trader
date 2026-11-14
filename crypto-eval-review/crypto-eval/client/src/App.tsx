import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import EvaluationPage from "@/pages/evaluation";
import HiddenGems from "@/pages/hidden-gems";
import Dashboard from "@/pages/dashboard";
import BacktestingPage from "@/pages/backtesting";
import OneTouchPage from "@/pages/one-touch";
import LiquidityPage from "@/pages/liquidity";
import LiquidityTimelinePage from "@/pages/liquidity-timeline";

function Router() {
  return (
    <Switch>
      <Route path="/" component={EvaluationPage} />
      <Route path="/hidden-gems" component={HiddenGems} />
      <Route path="/one-touch" component={OneTouchPage} />
      <Route path="/liquidity" component={LiquidityPage} />
      <Route path="/liquidity/:key" component={LiquidityTimelinePage} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/backtesting" component={BacktestingPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
