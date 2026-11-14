/**
 * GitHub API Service for development activity metrics
 * Tracks commits, contributors, and repository health
 */

export interface GitHubRepository {
  id: number;
  name: string;
  full_name: string;
  description: string;
  html_url: string;
  stargazers_count: number;
  watchers_count: number;
  forks_count: number;
  open_issues_count: number;
  language: string;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  size: number;
  archived: boolean;
  disabled: boolean;
  license: {
    key: string;
    name: string;
  } | null;
}

export interface GitHubCommitActivity {
  week: number;
  total: number;
  days: number[];
}

export interface GitHubContributor {
  login: string;
  id: number;
  avatar_url: string;
  html_url: string;
  contributions: number;
  type: string;
}

export interface DevelopmentMetrics {
  repositoryCount: number;
  totalStars: number;
  totalForks: number;
  recentCommits: number;
  contributorCount: number;
  lastCommitDate: string;
  developmentScore: number;
  primaryLanguage: string;
  repositoryHealth: 'excellent' | 'good' | 'fair' | 'poor';
  riskFlags: string[];
}

export class GitHubService {
  private static readonly BASE_URL = 'https://api.github.com';
  private static readonly RATE_LIMIT_DELAY = 1000; // 1 second between calls

  /**
   * Search for repositories by organization or project name
   */
  static async searchRepositories(query: string, limit: number = 10): Promise<GitHubRepository[]> {
    try {
      const params = new URLSearchParams({
        q: query,
        sort: 'stars',
        order: 'desc',
        per_page: limit.toString()
      });

      const response = await fetch(`${this.BASE_URL}/search/repositories?${params}`, {
        headers: this.getHeaders()
      });

      if (!response.ok) {
        if (response.status === 403 || response.status === 429) {
          console.log('GitHub API: Rate limit exceeded');
          return [];
        }
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const data = await response.json();
      await this.delay(this.RATE_LIMIT_DELAY);
      return data.items || [];
    } catch (error) {
      console.error('GitHub repository search error:', error);
      return [];
    }
  }

  /**
   * Get commit activity for a repository
   */
  static async getCommitActivity(owner: string, repo: string): Promise<GitHubCommitActivity[]> {
    try {
      const response = await fetch(
        `${this.BASE_URL}/repos/${owner}/${repo}/stats/commit_activity`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        if (response.status === 403 || response.status === 429) {
          console.log('GitHub API: Rate limit exceeded');
          return [];
        }
        return [];
      }

      const data = await response.json();
      await this.delay(this.RATE_LIMIT_DELAY);
      return data || [];
    } catch (error) {
      console.error('GitHub commit activity fetch error:', error);
      return [];
    }
  }

  /**
   * Get contributors for a repository
   */
  static async getContributors(owner: string, repo: string, limit: number = 30): Promise<GitHubContributor[]> {
    try {
      const params = new URLSearchParams({
        per_page: limit.toString()
      });

      const response = await fetch(
        `${this.BASE_URL}/repos/${owner}/${repo}/contributors?${params}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) {
        if (response.status === 403 || response.status === 429) {
          console.log('GitHub API: Rate limit exceeded');
          return [];
        }
        return [];
      }

      const data = await response.json();
      await this.delay(this.RATE_LIMIT_DELAY);
      return data || [];
    } catch (error) {
      console.error('GitHub contributors fetch error:', error);
      return [];
    }
  }

  /**
   * Analyze development metrics for a cryptocurrency project
   */
  static async analyzeDevelopmentActivity(projectName: string): Promise<DevelopmentMetrics> {
    try {
      // Search for repositories related to the project
      console.log(`Searching repositories for: ${projectName}`);
      const repositories = await this.searchRepositories(projectName, 5);
      console.log(`Found ${repositories.length} repositories for ${projectName}:`, repositories.map(r => r.name));
      
      if (repositories.length === 0) {
        return this.getDefaultMetrics();
      }

      let totalStars = 0;
      let totalForks = 0;
      let contributorCount = 0;
      let recentCommits = 0;
      let lastCommitDate = '';
      const languages: string[] = [];
      const riskFlags: string[] = [];

      // Analyze top repositories
      for (const repo of repositories.slice(0, 3)) {
        totalStars += repo.stargazers_count;
        totalForks += repo.forks_count;
        
        if (repo.language) {
          languages.push(repo.language);
        }

        // Check for risk flags
        if (repo.archived) {
          riskFlags.push('archived-repository');
        }
        
        if (repo.open_issues_count > 100) {
          riskFlags.push('high-open-issues');
        }

        // Get recent activity
        const [owner, repoName] = repo.full_name.split('/');
        const commitActivity = await this.getCommitActivity(owner, repoName);
        const contributors = await this.getContributors(owner, repoName);
        
        contributorCount += contributors.length;
        
        // Calculate recent commits (last 4 weeks)
        if (commitActivity && Array.isArray(commitActivity)) {
          const recentWeeks = commitActivity.slice(-4);
          const weeklyCommits = recentWeeks.reduce((sum, week) => sum + week.total, 0);
          recentCommits += weeklyCommits;
        }

        // Track most recent commit
        if (repo.pushed_at > lastCommitDate) {
          lastCommitDate = repo.pushed_at;
        }
      }

      // Calculate development score (0-100)
      const developmentScore = this.calculateDevelopmentScore({
        repositoryCount: repositories.length,
        totalStars,
        totalForks,
        recentCommits,
        contributorCount,
        lastCommitDate,
        riskFlags
      });

      // Determine repository health
      const repositoryHealth = this.assessRepositoryHealth(developmentScore, riskFlags.length);

      return {
        repositoryCount: repositories.length,
        totalStars,
        totalForks,
        recentCommits,
        contributorCount,
        lastCommitDate,
        developmentScore,
        primaryLanguage: this.getMostCommonLanguage(languages),
        repositoryHealth,
        riskFlags
      };
    } catch (error) {
      console.error('Development activity analysis error:', error);
      return this.getDefaultMetrics();
    }
  }

  /**
   * Calculate development score based on various metrics
   */
  private static calculateDevelopmentScore(metrics: {
    repositoryCount: number;
    totalStars: number;
    totalForks: number;
    recentCommits: number;
    contributorCount: number;
    lastCommitDate: string;
    riskFlags: string[];
  }): number {
    let score = 0;

    // Repository presence (20 points)
    if (metrics.repositoryCount >= 3) score += 20;
    else if (metrics.repositoryCount >= 2) score += 15;
    else if (metrics.repositoryCount >= 1) score += 10;

    // Community interest (25 points)
    if (metrics.totalStars >= 10000) score += 25;
    else if (metrics.totalStars >= 5000) score += 20;
    else if (metrics.totalStars >= 1000) score += 15;
    else if (metrics.totalStars >= 100) score += 10;
    else if (metrics.totalStars >= 10) score += 5;

    // Recent activity (25 points)
    if (metrics.recentCommits >= 50) score += 25;
    else if (metrics.recentCommits >= 20) score += 20;
    else if (metrics.recentCommits >= 10) score += 15;
    else if (metrics.recentCommits >= 5) score += 10;
    else if (metrics.recentCommits >= 1) score += 5;

    // Developer engagement (20 points)
    if (metrics.contributorCount >= 50) score += 20;
    else if (metrics.contributorCount >= 20) score += 15;
    else if (metrics.contributorCount >= 10) score += 10;
    else if (metrics.contributorCount >= 5) score += 5;

    // Recency (10 points)
    const daysSinceLastCommit = metrics.lastCommitDate ? 
      (Date.now() - new Date(metrics.lastCommitDate).getTime()) / (1000 * 60 * 60 * 24) : 365;
    
    if (daysSinceLastCommit <= 7) score += 10;
    else if (daysSinceLastCommit <= 30) score += 8;
    else if (daysSinceLastCommit <= 90) score += 5;
    else if (daysSinceLastCommit <= 180) score += 2;

    // Apply risk penalties
    score -= metrics.riskFlags.length * 5;

    return Math.max(0, Math.min(100, score));
  }

  /**
   * Assess overall repository health
   */
  private static assessRepositoryHealth(score: number, riskFlagCount: number): 'excellent' | 'good' | 'fair' | 'poor' {
    if (score >= 80 && riskFlagCount === 0) return 'excellent';
    if (score >= 60 && riskFlagCount <= 1) return 'good';
    if (score >= 40 && riskFlagCount <= 2) return 'fair';
    return 'poor';
  }

  /**
   * Get most common programming language
   */
  private static getMostCommonLanguage(languages: string[]): string {
    if (languages.length === 0) return 'Unknown';
    
    const languageCount: Record<string, number> = {};
    languages.forEach(lang => {
      languageCount[lang] = (languageCount[lang] || 0) + 1;
    });

    return Object.entries(languageCount)
      .sort(([,a], [,b]) => b - a)[0][0];
  }

  /**
   * Get default metrics when no data is available
   */
  private static getDefaultMetrics(): DevelopmentMetrics {
    return {
      repositoryCount: 0,
      totalStars: 0,
      totalForks: 0,
      recentCommits: 0,
      contributorCount: 0,
      lastCommitDate: '',
      developmentScore: 0,
      primaryLanguage: 'Unknown',
      repositoryHealth: 'poor',
      riskFlags: ['no-github-presence']
    };
  }

  /**
   * Get headers for GitHub API requests
   */
  private static getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'CryptoScore-Bot'
    };

    // Add GitHub token if available
    if (process.env.GITHUB_TOKEN) {
      headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;
    }

    return headers;
  }

  /**
   * Utility method to add delay between API calls
   */
  private static delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}