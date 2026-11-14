import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Loader2, TrendingUp, DollarSign } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface CoinPaprikaProject {
  id: string;
  name: string;
  symbol: string;
  rank: number;
  isActive: boolean;
  type: string;
  price?: number;
  marketCap?: number;
}

interface ProjectSearchProps {
  onProjectSelect: (project: { id: string; name: string; symbol: string }) => void;
  selectedProject?: { id: string; name: string; symbol: string } | null;
  resetTrigger?: number; // Add reset trigger prop
}

export default function ProjectSearch({ onProjectSelect, selectedProject, resetTrigger }: ProjectSearchProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  // Reset search when resetTrigger changes
  useEffect(() => {
    if (resetTrigger !== undefined) {
      setSearchQuery("");
      setDebouncedQuery("");
      setSearchResults([]);
      setError(null);
    }
  }, [resetTrigger]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Direct fetch approach for better mobile compatibility
  const [searchResults, setSearchResults] = useState<CoinPaprikaProject[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Perform search when debounced query changes
  useEffect(() => {
    if (debouncedQuery.length >= 2) {
      setIsLoading(true);
      setError(null);
      
      fetch(`/api/crypto-projects/search?q=${encodeURIComponent(debouncedQuery)}`)
        .then(response => {
          if (!response.ok) {
            throw new Error(`Search failed: ${response.status}`);
          }
          return response.json();
        })
        .then((results: CoinPaprikaProject[]) => {
          setSearchResults(results);
          setError(null);
        })
        .catch((err) => {
          console.error('Search error:', err);
          setError(err);
          setSearchResults([]);
        })
        .finally(() => {
          setIsLoading(false);
        });
    } else {
      setSearchResults([]);
      setError(null);
      setIsLoading(false);
    }
  }, [debouncedQuery]);

  const handleProjectSelect = (project: CoinPaprikaProject) => {
    onProjectSelect({
      id: project.id,
      name: project.name,
      symbol: project.symbol.toUpperCase()
    });
    setSearchQuery("");
    setSearchResults([]); // Clear results after selection
  };

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search cryptocurrency projects (e.g., Bitcoin, Ethereum, Solana)"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
        {isLoading && (
          <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-muted-foreground" />
        )}
      </div>

      {selectedProject && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">{selectedProject.name}</h4>
                  <p className="text-sm text-gray-600">{selectedProject.symbol}</p>
                </div>
              </div>
              <Badge variant="outline" className="border-primary text-primary">
                Selected
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}



      {/* Always show search results when available - mobile friendly */}
      {searchResults && searchResults.length > 0 && !selectedProject && (
        <Card className="max-h-96 overflow-y-auto">
          <CardContent className="p-0">
            <div className="divide-y divide-gray-100">
              {searchResults.slice(0, 10).map((project) => (
                <button
                  key={project.id}
                  onClick={() => handleProjectSelect(project)}
                  className="w-full p-3 text-left hover:bg-gray-50 active:bg-gray-100 transition-colors focus:outline-none focus:bg-gray-50 touch-manipulation"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <DollarSign className="h-5 w-5 text-primary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h5 className="font-semibold text-gray-900 text-base leading-tight">{project.name}</h5>
                        <div className="flex items-center space-x-2 text-sm text-gray-600 mt-1">
                          <span className="font-medium">{project.symbol.toUpperCase()}</span>
                          {project.rank && project.rank < 1000 && (
                            <>
                              <span>•</span>
                              <span>#{project.rank}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col space-y-1 flex-shrink-0">
                      <Badge variant={project.isActive ? "default" : "secondary"} className="text-xs">
                        {project.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Show loading state */}
      {isLoading && searchQuery && (
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-gray-500">
              <Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin" />
              <p className="text-sm">Searching...</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Show no results message */}
      {searchQuery && debouncedQuery && !isLoading && (!searchResults || searchResults.length === 0) && (
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-gray-500">
              <Search className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <h4 className="font-medium mb-1">No results for "{searchQuery}"</h4>
              <p className="text-sm">Try "BTC", "ETH", or "SOL"</p>
            </div>
          </CardContent>
        </Card>
      )}

      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4">
            <p className="text-red-600 text-sm">Error: {error.message}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}