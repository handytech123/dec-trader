// Using Node.js built-in fetch

interface YouTubeVideo {
  title: string;
  views: number;
  id: string;
}

interface YouTubeMetrics {
  total_views: number;
  hype_flags: number;
  videos: YouTubeVideo[];
}

export class YouTubeService {
  private apiKey: string;
  private searchUrl = "https://www.googleapis.com/youtube/v3/search";
  private statsUrl = "https://www.googleapis.com/youtube/v3/videos";

  constructor() {
    this.apiKey = process.env.YOUTUBE_API_KEY || '';
  }

  async fetchYouTubeMetrics(coinName: string, maxResults: number = 10): Promise<YouTubeMetrics> {
    if (!this.apiKey) {
      throw new Error('YouTube API key not configured');
    }

    try {
      // Step 1: Search for videos
      const searchParams = {
        part: "snippet",
        q: `${coinName} crypto`,
        type: "video",
        maxResults: maxResults,
        order: "date",
        key: this.apiKey
      };

      const searchUrl = `${this.searchUrl}?${new URLSearchParams(searchParams as any).toString()}`;
      const searchResponse = await fetch(searchUrl);
      const searchData = await searchResponse.json();

      let totalViews = 0;
      const hypeKeywords = ["100x", "moon", "explode", "altseason", "next big thing", "pump", "breakout", "bullish"];
      let hypeFlags = 0;
      const videos: YouTubeVideo[] = [];

      // Get video IDs for batch stats request
      const videoIds = searchData.items?.map((item: any) => item.id.videoId).join(',') || '';
      
      if (videoIds) {
        // Step 2: Get video stats in batch
        const statsParams = {
          part: "statistics",
          id: videoIds,
          key: this.apiKey
        };
        
        const statsUrl = `${this.statsUrl}?${new URLSearchParams(statsParams as any).toString()}`;
        const statsResponse = await fetch(statsUrl);
        const statsData = await statsResponse.json();

        // Process videos and stats
        for (let i = 0; i < (searchData.items?.length || 0); i++) {
          const item = searchData.items[i];
          const videoId = item.id.videoId;
          const title = item.snippet.title;
          
          let views = 0;
          if (statsData.items && statsData.items[i]) {
            try {
              views = parseInt(statsData.items[i].statistics?.viewCount || '0');
            } catch (error) {
              views = 0;
            }
          }

          totalViews += views;

          // Check for hype keywords
          if (hypeKeywords.some(keyword => title.toLowerCase().includes(keyword.toLowerCase()))) {
            hypeFlags += 1;
          }

          videos.push({
            title: title,
            views: views,
            id: videoId
          });
        }
      }

      return {
        total_views: totalViews,
        hype_flags: hypeFlags,
        videos: videos
      };
    } catch (error) {
      console.error('YouTube API error:', error);
      throw new Error('Failed to fetch YouTube metrics');
    }
  }

  // Calculate community engagement score based on YouTube metrics
  calculateCommunityScore(metrics: YouTubeMetrics): number {
    const { total_views, hype_flags, videos } = metrics;
    
    // Base score from view count (normalized)
    const viewScore = Math.min(total_views / 100000, 10); // Max 10 points for 100k+ views
    
    // Penalty for excessive hype (indicates potential pump/dump)
    const hypeRatio = videos.length > 0 ? hype_flags / videos.length : 0;
    const hypePenalty = hypeRatio > 0.5 ? 2 : 0; // Deduct points if >50% videos have hype keywords
    
    // Consistency bonus (multiple videos with decent views)
    const consistentVideos = videos.filter(v => v.views > 1000).length;
    const consistencyBonus = Math.min(consistentVideos * 0.5, 2);
    
    // Final score (1-10 scale)
    const rawScore = viewScore + consistencyBonus - hypePenalty;
    return Math.max(1, Math.min(10, rawScore));
  }
}

export const youtubeService = new YouTubeService();