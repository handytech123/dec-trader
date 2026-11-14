interface CryptoPanicPost {
  kind: string;
  domain: string;
  title: string;
  published_at: string;
  slug: string;
  id: number;
  url: string;
  created_at: string;
  votes: {
    negative: number;
    positive: number;
    important: number;
    liked: number;
    disliked: number;
    lol: number;
    toxic: number;
    saved: number;
  };
  source: {
    domain: string;
    title: string;
    region: string;
    path: string | null;
  };
  currencies?: Array<{
    code: string;
    title: string;
    slug: string;
    url: string;
  }>;
}

interface CryptoPanicResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: CryptoPanicPost[];
}

interface NewsAnalysis {
  totalNews: number;
  sentimentScore: number; // -1 to 1 scale
  positiveNews: number;
  negativeNews: number;
  importantNews: number;
  recentNews: CryptoPanicPost[];
  lastUpdate: string;
}

class CryptoPanicService {
  private readonly baseUrl = 'https://cryptopanic.com/api/v1';
  private readonly apiKey: string;

  constructor() {
    this.apiKey = process.env.CRYPTOPANIC_API_KEY || '';
    console.log('CryptoPanic API key status:', this.apiKey ? 'Available' : 'Missing');
    if (!this.apiKey) {
      console.warn('CryptoPanic API key not found. News analysis will be disabled.');
    }
  }

  async getNewsForCurrency(currencyCode: string, limit: number = 20): Promise<NewsAnalysis | null> {
    if (!this.apiKey) {
      console.warn('CryptoPanic API key not available');
      return null;
    }

    try {
      const params = new URLSearchParams({
        auth_token: this.apiKey,
        public: 'true',
        kind: 'news'
      });

      // Add currency filter if provided
      if (currencyCode && currencyCode !== 'ALL') {
        params.append('currencies', currencyCode.toUpperCase());
      }

      const response = await fetch(`${this.baseUrl}/posts/?${params}`, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'CryptoScore/1.0'
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`CryptoPanic API error: ${response.status} - ${errorText}`);
        
        if (response.status === 401) {
          console.error('CryptoPanic API: Unauthorized - check API key');
        } else if (response.status === 429) {
          console.error('CryptoPanic API: Rate limit exceeded');
          // Return a mock analysis to indicate quota exceeded
          return {
            totalNews: 0,
            sentimentScore: 0,
            positiveNews: 0,
            negativeNews: 0,
            importantNews: 0,
            recentNews: [],
            lastUpdate: new Date().toISOString(),
            error: 'API quota exceeded'
          } as NewsAnalysis & { error: string };
        } else if (response.status === 400) {
          console.error('CryptoPanic API: Bad request - check parameters');
          // Return error info for invalid token
          return {
            totalNews: 0,
            sentimentScore: 0,
            positiveNews: 0,
            negativeNews: 0,
            importantNews: 0,
            recentNews: [],
            lastUpdate: new Date().toISOString(),
            error: 'Invalid API token'
          } as NewsAnalysis & { error: string };
        }
        return null;
      }

      const data: CryptoPanicResponse = await response.json();
      return this.analyzeNews(data.results);

    } catch (error) {
      console.error('Error fetching CryptoPanic news:', error);
      return null;
    }
  }

  private analyzeNews(posts: CryptoPanicPost[]): NewsAnalysis {
    let positiveNews = 0;
    let negativeNews = 0;
    let importantNews = 0;
    let sentimentSum = 0;

    posts.forEach(post => {
      const votes = post.votes;
      const netPositive = votes.positive - votes.negative;
      const netImportant = votes.important;
      
      if (netPositive > 0) {
        positiveNews++;
        sentimentSum += Math.min(netPositive / 10, 1); // Cap influence
      } else if (netPositive < 0) {
        negativeNews++;
        sentimentSum += Math.max(netPositive / 10, -1); // Cap influence
      }

      if (netImportant > 2) {
        importantNews++;
      }

      // Additional sentiment from title analysis (basic keywords)
      const title = post.title.toLowerCase();
      const positiveKeywords = ['bullish', 'surge', 'moon', 'pump', 'rally', 'breakthrough', 'adoption'];
      const negativeKeywords = ['bearish', 'crash', 'dump', 'hack', 'scam', 'regulation', 'ban'];

      positiveKeywords.forEach(keyword => {
        if (title.includes(keyword)) sentimentSum += 0.1;
      });

      negativeKeywords.forEach(keyword => {
        if (title.includes(keyword)) sentimentSum -= 0.1;
      });
    });

    const averageSentiment = posts.length > 0 ? sentimentSum / posts.length : 0;
    const normalizedSentiment = Math.max(-1, Math.min(1, averageSentiment));

    return {
      totalNews: posts.length,
      sentimentScore: normalizedSentiment,
      positiveNews,
      negativeNews,
      importantNews,
      recentNews: posts.slice(0, 5), // Top 5 recent news
      lastUpdate: new Date().toISOString()
    };
  }

  generateNewsInsights(analysis: NewsAnalysis): string {
    if (!analysis) return 'No news analysis available';

    const { sentimentScore, totalNews, positiveNews, negativeNews, importantNews } = analysis;
    
    let sentiment = 'neutral';
    if (sentimentScore > 0.3) sentiment = 'very positive';
    else if (sentimentScore > 0.1) sentiment = 'positive';
    else if (sentimentScore < -0.3) sentiment = 'very negative';
    else if (sentimentScore < -0.1) sentiment = 'negative';

    const insights = [
      `Recent news sentiment: ${sentiment} (${(sentimentScore * 100).toFixed(1)}% confidence)`,
      `${totalNews} news articles analyzed`,
      `${positiveNews} positive, ${negativeNews} negative, ${importantNews} high-impact stories`
    ];

    return insights.join(' • ');
  }

  // Analyze news impact on different evaluation categories
  analyzeNewsForEvaluation(analysis: NewsAnalysis | null): Partial<Record<string, number>> {
    if (!analysis) return {};

    const { sentimentScore, importantNews, totalNews } = analysis;
    const suggestions: Partial<Record<string, number>> = {};

    // News sentiment affects multiple categories
    const sentimentMultiplier = Math.max(0.1, Math.min(0.9, (sentimentScore + 1) / 2));

    // Team & Transparency: Important news often relates to team activities
    if (importantNews > 0) {
      suggestions.teamCredibility = Math.min(10, 5 + (importantNews * 0.5));
      suggestions.projectTransparency = Math.min(10, 5 + (importantNews * 0.3));
    }

    // Traction & Ecosystem: Positive news indicates growing interest
    if (sentimentScore > 0) {
      suggestions.partnershipEcosystem = Math.min(10, 5 + (sentimentScore * 3));
      suggestions.communityEngagement = Math.min(10, 5 + (sentimentScore * 2.5));
    }

    // Risk & Compliance: Negative news often relates to regulatory issues
    if (sentimentScore < -0.2) {
      suggestions.regulatoryCompliance = Math.max(1, 8 + (sentimentScore * 5));
      suggestions.governanceProtection = Math.max(1, 7 + (sentimentScore * 3));
    }

    // High news volume indicates active project
    if (totalNews > 10) {
      suggestions.communityEngagement = Math.min(10, (suggestions.communityEngagement || 5) + 1);
    }

    return suggestions;
  }
}

export const cryptoPanicService = new CryptoPanicService();
export type { NewsAnalysis, CryptoPanicPost };