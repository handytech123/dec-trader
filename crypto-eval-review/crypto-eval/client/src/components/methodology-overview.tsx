import { Card, CardContent } from "@/components/ui/card";
import { Code, Users, Network, Coins, Link, Shield, TrendingUp } from "lucide-react";

const categories = [
  {
    title: "Risk Assessment",
    weight: "25%",
    icon: Shield,
    color: "text-danger bg-red-100",
    items: [
      "Hard caps for dangerous projects",
      "Graduated risk penalties",
      "Security & regulatory compliance",
      "Centralization & governance risks"
    ]
  },
  {
    title: "Enhanced Tokenomics",
    weight: "20%",
    icon: Coins,
    color: "text-warning bg-yellow-100",
    items: [
      "FDV/MC ratio analysis",
      "Unlock pressure calculations",
      "Distribution quality scoring",
      "Utility mechanics assessment"
    ]
  },
  {
    title: "Sector-Normalized Technology",
    weight: "15%",
    icon: Code,
    color: "text-primary bg-blue-100",
    items: [
      "Category-specific requirements",
      "Excellence bonus system",
      "Innovation & code quality",
      "Developer documentation"
    ]
  },
  {
    title: "Fundamental Traction",
    weight: "15%",
    icon: Network,
    color: "text-purple-600 bg-purple-100",
    items: [
      "Transaction volume metrics",
      "Partnership validation",
      "Real-world adoption",
      "TVL & usage analytics"
    ]
  },
  {
    title: "Fixed Market Quality",
    weight: "10%",
    icon: Link,
    color: "text-indigo-600 bg-indigo-100",
    items: [
      "Core liquidity assessment",
      "Market depth analysis",
      "Stability metrics",
      "Size-adjusted scoring"
    ]
  },
  {
    title: "Fixed Speculative Traction", 
    weight: "10%",
    icon: TrendingUp,
    color: "text-emerald-600 bg-emerald-100",
    items: [
      "Social engagement analysis",
      "Hype cycle correlation",
      "Community momentum",
      "Sentiment indicators"
    ]
  },
  {
    title: "Regime-Aware Team Scoring",
    weight: "5%",
    icon: Users,
    color: "text-success bg-green-100",
    items: [
      "Project-type adapted scoring",
      "Team verification & transparency",
      "Governance protection",
      "Development quality focus"
    ]
  }
];

export default function MethodologyOverview() {
  return (
    <section className="mb-12">
      <Card className="shadow-sm border border-gray-200">
        <CardContent className="p-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center mr-3">
              <div className="w-4 h-4 border-2 border-white rounded-sm"></div>
            </div>
            Evaluation Framework
          </h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {categories.map((category, index) => {
              const IconComponent = category.icon;
              return (
                <div
                  key={index}
                  className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center mb-4">
                    <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${category.color}`}>
                      <IconComponent className="h-5 w-5" />
                    </div>
                    <div className="ml-4">
                      <h4 className="font-semibold text-gray-900">{category.title}</h4>
                      <p className={`text-sm font-medium ${category.color.split(' ')[0]}`}>
                        {category.weight} Weight
                      </p>
                    </div>
                  </div>
                  <ul className="text-sm text-gray-600 space-y-1">
                    {category.items.map((item, itemIndex) => (
                      <li key={itemIndex}>• {item}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
