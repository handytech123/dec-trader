interface Tweet {
  id: string;
  text: string;
  public_metrics: {
    retweet_count: number;
    like_count: number;
    reply_count: number;
    quote_count: number;
  };
  created_at: string;
  author_id: string;
}

interface TwitterMetrics {
  total_tweets: number;
  total_engagement: number;
  sentiment_score: number;
  influencer_mentions: number;
  recent_tweets: Tweet[];
  average_engagement: number;
  hype_indicators: number;
}

class TwitterService {
  private readonly baseUrl = 'https://api.twitter.com/2';
  private readonly bearerToken = process.env.TWITTER_BEARER_TOKEN;

  async searchTweets(query: string, maxResults: number = 100): Promise<Tweet[]> {
    if (!this.bearerToken) {
      throw new Error('Twitter Bearer Token not configured');
    }

    const params = new URLSearchParams({
      query: `${query} -is:retweet lang:en`,
      max_results: Math.min(maxResults, 100).toString(),
      'tweet.fields': 'public_metrics,created_at,author_id',
      'user.fields': 'public_metrics,verified'
    });

    try {
      const response = await fetch(`${this.baseUrl}/tweets/search/recent?${params}`, {
        headers: {
          'Authorization': `Bearer ${this.bearerToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        if (response.status === 429) {
          throw new Error('Twitter API rate limit exceeded');
        }
        throw new Error(`Twitter API error: ${response.status}`);
      }

      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Twitter API error:', error);
      throw error;
    }
  }

  async fetchTwitterMetrics(projectName: string): Promise<TwitterMetrics> {
    const searchQueries = [
      `$${projectName}`,
      `#${projectName}`,
      projectName
    ];

    let allTweets: Tweet[] = [];
    
    // Search with multiple query variations
    for (const query of searchQueries) {
      try {
        const tweets = await this.searchTweets(query, 50);
        allTweets = [...allTweets, ...tweets];
        
        // Add delay to respect rate limits
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        console.error(`Twitter search failed for query "${query}":`, error);
      }
    }

    // Remove duplicates by tweet ID
    const uniqueTweets = Array.from(
      new Map(allTweets.map(tweet => [tweet.id, tweet])).values()
    );

    return this.analyzeTwitterData(uniqueTweets);
  }

  private analyzeTwitterData(tweets: Tweet[]): TwitterMetrics {
    const totalEngagement = tweets.reduce((sum, tweet) => {
      return sum + tweet.public_metrics.like_count + 
             tweet.public_metrics.retweet_count + 
             tweet.public_metrics.reply_count + 
             tweet.public_metrics.quote_count;
    }, 0);

    const averageEngagement = tweets.length > 0 ? totalEngagement / tweets.length : 0;
    
    // Analyze sentiment based on engagement patterns and keywords
    const sentimentScore = this.calculateSentimentScore(tweets);
    
    // Count hype indicators
    const hypeIndicators = this.countHypeIndicators(tweets);
    
    // Identify potential influencer mentions (high follower tweets)
    const influencerMentions = tweets.filter(tweet => 
      tweet.public_metrics.like_count > 100 || 
      tweet.public_metrics.retweet_count > 50
    ).length;

    return {
      total_tweets: tweets.length,
      total_engagement: totalEngagement,
      sentiment_score: sentimentScore,
      influencer_mentions: influencerMentions,
      recent_tweets: tweets.slice(0, 10), // Keep top 10 most recent
      average_engagement: Math.round(averageEngagement * 100) / 100,
      hype_indicators: hypeIndicators
    };
  }

  private calculateSentimentScore(tweets: Tweet[]): number {
    if (tweets.length === 0) return 0;

    const positiveKeywords = [
      'bullish', 'moon', 'gem', 'potential', 'strong', 'promising', 
      'innovative', 'breakthrough', 'solid', 'undervalued', 'hodl'
    ];

    const negativeKeywords = [
      'dump', 'crash', 'scam', 'rug', 'bearish', 'overvalued', 
      'bubble', 'risky', 'failing', 'dead'
    ];

    const hypeKeywords = [
      '🚀', '💎', '🌙', 'to the moon', '100x', '1000x', 'pump',
      'lambo', 'when moon', 'diamond hands', 'ape in'
    ];

    let sentimentScore = 0;
    let totalScore = 0;

    tweets.forEach(tweet => {
      const text = tweet.text.toLowerCase();
      let tweetScore = 0;

      // Positive sentiment
      positiveKeywords.forEach(keyword => {
        if (text.includes(keyword)) tweetScore += 1;
      });

      // Negative sentiment
      negativeKeywords.forEach(keyword => {
        if (text.includes(keyword)) tweetScore -= 1;
      });

      // Hype penalty (not necessarily positive)
      hypeKeywords.forEach(keyword => {
        if (text.includes(keyword)) tweetScore -= 0.5;
      });

      // Weight by engagement
      const engagementWeight = Math.min(
        1 + (tweet.public_metrics.like_count + tweet.public_metrics.retweet_count) / 100,
        5
      );

      sentimentScore += tweetScore * engagementWeight;
      totalScore += engagementWeight;
    });

    // Normalize to 0-10 scale
    const normalizedSentiment = totalScore > 0 ? sentimentScore / totalScore : 0;
    return Math.max(0, Math.min(10, 5 + normalizedSentiment * 2));
  }

  private countHypeIndicators(tweets: Tweet[]): number {
    const hypeKeywords = [
      '🚀', '💎', '🌙', 'to the moon', '100x', '1000x', 'pump',
      'lambo', 'when moon', 'diamond hands', 'ape in', 'moon soon',
      'next bitcoin', 'gem alert', 'pump incoming'
    ];

    return tweets.filter(tweet => {
      const text = tweet.text.toLowerCase();
      return hypeKeywords.some(keyword => text.includes(keyword));
    }).length;
  }

  calculateSocialScore(twitterMetrics: TwitterMetrics): number {
    if (twitterMetrics.total_tweets === 0) return 1;

    // Base score from tweet volume (normalized)
    const volumeScore = Math.min(twitterMetrics.total_tweets / 100, 5);
    
    // Engagement quality score
    const engagementScore = Math.min(twitterMetrics.average_engagement / 50, 3);
    
    // Influencer boost
    const influencerBoost = Math.min(twitterMetrics.influencer_mentions * 0.5, 1);
    
    // Hype penalty (if >50% of tweets are hype)
    const hypeRatio = twitterMetrics.hype_indicators / twitterMetrics.total_tweets;
    const hypePenalty = hypeRatio > 0.5 ? -1 : 0;
    
    // Sentiment modifier
    const sentimentModifier = (twitterMetrics.sentiment_score - 5) / 10;

    const finalScore = volumeScore + engagementScore + influencerBoost + hypePenalty + sentimentModifier;
    
    // Ensure score is between 1-10
    return Math.max(1, Math.min(10, finalScore));
  }

  analyzeForEvaluation(twitterMetrics: TwitterMetrics): Partial<Record<string, number>> {
    const socialScore = this.calculateSocialScore(twitterMetrics);
    
    return {
      communityEngagement: socialScore,
      socialSentiment: twitterMetrics.sentiment_score,
      marketHype: Math.max(1, 10 - (twitterMetrics.hype_indicators / Math.max(1, twitterMetrics.total_tweets)) * 10)
    };
  }
}

export const twitterService = new TwitterService();