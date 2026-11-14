import NodeCache from 'node-cache';
import pRetry from 'p-retry';

export interface CacheConfig {
  ttl: number; // Time to live in seconds
  checkperiod: number; // Check for expired keys every X seconds
  useClones: boolean; // Return cloned values to prevent mutations
  maxKeys: number; // Maximum number of keys to store
}

export interface RetryConfig {
  retries: number;
  minTimeout: number; // Initial delay in ms
  maxTimeout: number; // Maximum delay in ms
  factor: number; // Exponential backoff factor
}

export class CacheService {
  private cache: NodeCache;
  private retryConfig: RetryConfig;
  private hitCount = 0;
  private missCount = 0;
  private errorCount = 0;

  constructor(
    cacheConfig: Partial<CacheConfig> = {},
    retryConfig: Partial<RetryConfig> = {}
  ) {
    const defaultCacheConfig: CacheConfig = {
      ttl: 300, // 5 minutes
      checkperiod: 60, // Check every minute
      useClones: true,
      maxKeys: 10000
    };

    const defaultRetryConfig: RetryConfig = {
      retries: 3,
      minTimeout: 1000, // 1 second
      maxTimeout: 10000, // 10 seconds
      factor: 2 // Double the delay each retry
    };

    this.cache = new NodeCache({
      stdTTL: cacheConfig.ttl || defaultCacheConfig.ttl,
      checkperiod: cacheConfig.checkperiod || defaultCacheConfig.checkperiod,
      useClones: cacheConfig.useClones !== false,
      maxKeys: cacheConfig.maxKeys || defaultCacheConfig.maxKeys
    });

    this.retryConfig = { ...defaultRetryConfig, ...retryConfig };
  }

  /**
   * Get value from cache or execute function with retry logic
   */
  async getOrExecute<T>(
    cacheKey: string,
    fn: () => Promise<T>,
    options: {
      ttl?: number;
      skipCache?: boolean;
      skipRetry?: boolean;
    } = {}
  ): Promise<T> {
    // Check cache first (unless skipping)
    if (!options.skipCache) {
      const cachedValue = this.cache.get<T>(cacheKey);
      if (cachedValue !== undefined) {
        this.hitCount++;
        return cachedValue;
      }
    }

    this.missCount++;

    try {
      let result: T;

      if (options.skipRetry) {
        // Execute without retry
        result = await fn();
      } else {
        // Execute with retry logic
        result = await pRetry(async () => {
          try {
            return await fn();
          } catch (error) {
            // Check if error should trigger retry
            if (this.shouldRetry(error)) {
              throw error; // Will trigger retry
            }
            // Don't retry for these errors
            throw new pRetry.AbortError(error as Error);
          }
        }, {
          retries: this.retryConfig.retries,
          minTimeout: this.retryConfig.minTimeout,
          maxTimeout: this.retryConfig.maxTimeout,
          factor: this.retryConfig.factor,
          onFailedAttempt: (error) => {
            console.warn(`Attempt ${error.attemptNumber} failed for ${cacheKey}: ${error.message}`);
          }
        });
      }

      // Cache the result
      if (result !== null && result !== undefined) {
        this.cache.set(cacheKey, result, options.ttl || this.cache.options.stdTTL);
      }

      return result;
    } catch (error) {
      this.errorCount++;
      throw error;
    }
  }

  /**
   * Get multiple values with batch caching support
   */
  async getBatch<T>(
    keys: string[],
    batchFn: (missingKeys: string[]) => Promise<Map<string, T>>,
    options: { ttl?: number; skipCache?: boolean } = {}
  ): Promise<Map<string, T>> {
    const results = new Map<string, T>();
    const missingKeys: string[] = [];

    // Check cache for each key
    if (!options.skipCache) {
      for (const key of keys) {
        const cachedValue = this.cache.get<T>(key);
        if (cachedValue !== undefined) {
          results.set(key, cachedValue);
          this.hitCount++;
        } else {
          missingKeys.push(key);
          this.missCount++;
        }
      }
    } else {
      missingKeys.push(...keys);
      this.missCount += keys.length;
    }

    // Fetch missing values
    if (missingKeys.length > 0) {
      try {
        const batchResults = await pRetry(async () => {
          try {
            return await batchFn(missingKeys);
          } catch (error) {
            if (this.shouldRetry(error)) {
              throw error;
            }
            throw new pRetry.AbortError(error as Error);
          }
        }, {
          retries: this.retryConfig.retries,
          minTimeout: this.retryConfig.minTimeout,
          maxTimeout: this.retryConfig.maxTimeout,
          factor: this.retryConfig.factor
        });

        // Cache and add to results
        for (const [key, value] of batchResults) {
          if (value !== null && value !== undefined) {
            this.cache.set(key, value, options.ttl || this.cache.options.stdTTL);
            results.set(key, value);
          }
        }
      } catch (error) {
        this.errorCount++;
        console.error(`Batch operation failed for keys ${missingKeys.join(', ')}:`, error);
        // Return partial results (cached values only)
      }
    }

    return results;
  }

  /**
   * Manually cache a value
   */
  set<T>(key: string, value: T, ttl?: number): boolean {
    return this.cache.set(key, value, ttl || this.cache.options.stdTTL);
  }

  /**
   * Get value from cache only
   */
  get<T>(key: string): T | undefined {
    const value = this.cache.get<T>(key);
    if (value !== undefined) {
      this.hitCount++;
    } else {
      this.missCount++;
    }
    return value;
  }

  /**
   * Delete from cache
   */
  del(key: string | string[]): number {
    return this.cache.del(key);
  }

  /**
   * Check if key exists in cache
   */
  has(key: string): boolean {
    return this.cache.has(key);
  }

  /**
   * Get cache statistics
   */
  getStats() {
    const cacheStats = this.cache.getStats();
    return {
      ...cacheStats,
      hitRate: this.hitCount / (this.hitCount + this.missCount) || 0,
      missRate: this.missCount / (this.hitCount + this.missCount) || 0,
      hits: this.hitCount,
      misses: this.missCount,
      errors: this.errorCount,
      size: cacheStats.keys
    };
  }

  /**
   * Clear all cache
   */
  flushAll(): void {
    this.cache.flushAll();
    this.hitCount = 0;
    this.missCount = 0;
    this.errorCount = 0;
  }

  /**
   * Get all cache keys
   */
  keys(): string[] {
    return this.cache.keys();
  }

  /**
   * Get cache TTL for a key
   */
  getTtl(key: string): number | undefined {
    return this.cache.getTtl(key);
  }

  /**
   * Update TTL for a key
   */
  updateTtl(key: string, ttl: number): boolean {
    return this.cache.ttl(key, ttl);
  }

  private shouldRetry(error: any): boolean {
    // Retry on network errors, rate limits, and server errors
    const retryableErrors = [
      'ENOTFOUND',
      'ECONNRESET',
      'ETIMEDOUT',
      'ECONNREFUSED'
    ];

    // Check error code
    if (error?.code && retryableErrors.includes(error.code)) {
      return true;
    }

    // Check HTTP status codes
    if (error?.response?.status) {
      const status = error.response.status;
      return (
        status === 429 || // Rate limited
        status === 502 || // Bad Gateway
        status === 503 || // Service Unavailable
        status === 504 || // Gateway Timeout
        (status >= 500 && status < 600) // Server errors
      );
    }

    // Check if it's a timeout error
    if (error?.message?.includes('timeout')) {
      return true;
    }

    return false;
  }
}

// Create different cache instances for different data types
export const projectCache = new CacheService(
  { ttl: 600, maxKeys: 5000 }, // 10 minutes for project info
  { retries: 3, minTimeout: 1000, maxTimeout: 8000 }
);

export const snapshotCache = new CacheService(
  { ttl: 300, maxKeys: 10000 }, // 5 minutes for market snapshots
  { retries: 3, minTimeout: 500, maxTimeout: 5000 }
);

export const searchCache = new CacheService(
  { ttl: 1800, maxKeys: 2000 }, // 30 minutes for search results
  { retries: 2, minTimeout: 1000, maxTimeout: 4000 }
);

// Health check cache - shorter TTL
export const healthCache = new CacheService(
  { ttl: 60, maxKeys: 100 }, // 1 minute for health checks
  { retries: 1, minTimeout: 500, maxTimeout: 2000 }
);