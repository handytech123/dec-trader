import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Coins, FileText, Trophy, BarChart3, ArrowLeft, Plus } from "lucide-react";
import MethodologyOverview from "@/components/methodology-overview";
import EvaluationForm from "@/components/evaluation-form";
import ResultsDisplay from "@/components/results-display";
import ApplicationsDisplay from "@/components/applications-display";
import InvestmentDisclaimer from "@/components/investment-disclaimer";
import type { ProjectEvaluation } from "@shared/schema";

export default function EvaluationPage() {
  const [currentEvaluation, setCurrentEvaluation] = useState<ProjectEvaluation | null>(null);
  const [marketsData, setMarketsData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<"evaluate" | "methodology" | "results" | "applications">("evaluate");

  const handleEvaluationComplete = (evaluation: ProjectEvaluation, markets?: any) => {
    setCurrentEvaluation(evaluation);
    setMarketsData(markets);
    setActiveTab("results");
  };

  const handleNewEvaluation = () => {
    setActiveTab("evaluate");
  };

  return (
    <div className="min-h-screen bg-gray-50 w-full">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center py-4 sm:py-0 sm:h-16">
            <div className="flex items-center w-full sm:w-auto justify-between">
              <div className="flex-shrink-0">
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-primary flex items-center">
                    <Coins className="mr-2 h-5 w-5 sm:h-6 sm:w-6" />
                    <span className="sm:inline">CryptoScore</span>
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-500 mt-1">Enhanced Framework v4.0</p>
                </div>
              </div>

            </div>
            
            {/* Navigation - Mobile: full width row, Desktop: inline */}
            <div className="flex items-center justify-between w-full sm:w-auto mt-3 sm:mt-0 flex-wrap">
              <nav className="flex space-x-2 sm:space-x-4 md:ml-8 md:space-x-8 flex-1 sm:flex-initial flex-wrap">
                <button
                  onClick={() => setActiveTab("evaluate")}
                  className={`px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium rounded ${
                    activeTab === "evaluate"
                      ? "text-gray-900 bg-gray-100"
                      : "text-gray-500 hover:text-primary hover:bg-gray-50"
                  }`}
                >
                  Evaluate
                </button>
                <button
                  onClick={() => setActiveTab("methodology")}
                  className={`px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium rounded ${
                    activeTab === "methodology"
                      ? "text-gray-900 bg-gray-100"
                      : "text-gray-500 hover:text-primary hover:bg-gray-50"
                  }`}
                >
                  Method
                </button>
                <button
                  onClick={() => setActiveTab("results")}
                  className={`px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium rounded ${
                    activeTab === "results"
                      ? "text-gray-900 bg-gray-100"
                      : "text-gray-500 hover:text-primary hover:bg-gray-50"
                  } ${!currentEvaluation ? "opacity-50 cursor-not-allowed" : ""}`}
                  disabled={!currentEvaluation}
                >
                  Results
                </button>
                <button
                  onClick={() => setActiveTab("applications")}
                  className={`px-2 sm:px-3 py-2 text-xs sm:text-sm font-medium rounded ${
                    activeTab === "applications"
                      ? "text-gray-900 bg-gray-100"
                      : "text-gray-500 hover:text-primary hover:bg-gray-50"
                  } ${!currentEvaluation ? "opacity-50 cursor-not-allowed" : ""}`}
                  disabled={!currentEvaluation}
                >
                  Apps
                </button>
              </nav>
              
              {/* Navigation buttons - All page links */}
              <div className="flex items-center space-x-1 sm:space-x-2 ml-2 flex-wrap">
                <a href="/dashboard">
                  <Button size="sm" variant="outline" className="border-blue-500 text-blue-600 hover:bg-blue-50 mb-1">
                    <BarChart3 className="mr-1 sm:mr-2 h-3 sm:h-4 w-3 sm:w-4" />
                    <span className="text-xs sm:text-sm">Dashboard</span>
                  </Button>
                </a>
                <a href="/hidden-gems">
                  <Button size="sm" variant="outline" className="border-purple-500 text-purple-600 hover:bg-purple-50 mb-1">
                    <span className="mr-1 sm:mr-2">💎</span>
                    <span className="text-xs sm:text-sm">Gems</span>
                  </Button>
                </a>
                <a href="/one-touch" data-testid="link-one-touch">
                  <Button size="sm" variant="outline" className="border-emerald-500 text-emerald-600 hover:bg-emerald-50 mb-1">
                    <span className="mr-1 sm:mr-2">✨</span>
                    <span className="text-xs sm:text-sm">10x Gems</span>
                  </Button>
                </a>
                <a href="/backtesting">
                  <Button size="sm" variant="outline" className="border-orange-500 text-orange-600 hover:bg-orange-50 mb-1">
                    <BarChart3 className="mr-1 sm:mr-2 h-3 sm:h-4 w-3 sm:w-4" />
                    <span className="text-xs sm:text-sm">Backtest</span>
                  </Button>
                </a>
                <a href="/liquidity">
                  <Button size="sm" variant="outline" className="border-cyan-500 text-cyan-600 hover:bg-cyan-50 mb-1">
                    <span className="mr-1 sm:mr-2">💧</span>
                    <span className="text-xs sm:text-sm">Liq</span>
                  </Button>
                </a>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Investment Disclaimer */}
        <div className="mb-6">
          <InvestmentDisclaimer variant="banner" />
        </div>

        {/* Hero Section */}
        <div className="text-center mb-8 sm:mb-12">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
            Enhanced Framework v4.0 - Crypto Project Evaluation
          </h2>
          <p className="text-base sm:text-lg lg:text-xl text-gray-600 max-w-3xl mx-auto px-4">
            Advanced Intelligence Systems with institutional-grade analysis across 8 key categories
            for comprehensive cryptocurrency project evaluation
          </p>
        </div>

        {/* Tab Content */}
        {activeTab === "methodology" && <MethodologyOverview />}
        
        {activeTab === "evaluate" && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 lg:gap-8">
            <EvaluationForm onEvaluationComplete={handleEvaluationComplete} />
            {currentEvaluation && (
              <div className="xl:sticky xl:top-24 xl:self-start">
                <ResultsDisplay evaluation={currentEvaluation} markets={marketsData} />
              </div>
            )}
          </div>
        )}
        
        {activeTab === "results" && currentEvaluation && (
          <div className="max-w-4xl mx-auto">
            <div className="mb-6 flex justify-between items-center">
              <h3 className="text-2xl font-bold text-gray-900 flex items-center">
                <Trophy className="mr-2 h-6 w-6 text-primary" />
                Evaluation Results
              </h3>
              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={handleNewEvaluation}
                  className="flex items-center"
                >
                  <ArrowLeft className="mr-1 h-4 w-4" />
                  Back to Form
                </Button>
                <Button
                  variant="default"
                  onClick={() => {
                    setCurrentEvaluation(null);
                    setActiveTab("evaluate");
                  }}
                  className="bg-primary text-white hover:bg-blue-700 flex items-center"
                >
                  <Plus className="mr-1 h-4 w-4" />
                  New Evaluation
                </Button>
              </div>
            </div>
            <ResultsDisplay evaluation={currentEvaluation} markets={marketsData} />
          </div>
        )}

        {activeTab === "applications" && currentEvaluation && (
          <div className="max-w-6xl mx-auto">
            <div className="mb-6 flex justify-between items-center">
              <h3 className="text-2xl font-bold text-gray-900 flex items-center">
                <BarChart3 className="mr-2 h-6 w-6 text-emerald-600" />
                Real-World Applications Analysis
              </h3>
              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={() => setActiveTab("results")}
                  className="flex items-center"
                >
                  <ArrowLeft className="mr-1 h-4 w-4" />
                  Back to Results
                </Button>
                <Button
                  variant="default"
                  onClick={() => {
                    setCurrentEvaluation(null);
                    setActiveTab("evaluate");
                  }}
                  className="bg-primary text-white hover:bg-blue-700 flex items-center"
                >
                  <Plus className="mr-1 h-4 w-4" />
                  New Evaluation
                </Button>
              </div>
            </div>
            <ApplicationsDisplay 
              projectName={currentEvaluation.projectName} 
              tokenSymbol={currentEvaluation.tokenSymbol} 
            />
          </div>
        )}
      </main>
    </div>
  );
}
