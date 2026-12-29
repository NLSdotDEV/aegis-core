import 'dotenv/config';
import { Redis, type RedisOptions } from 'ioredis';
import { CacheDuration } from './cache-duration.js';
import { CacheLock } from './cache-lock.js';

export type { Redis, RedisOptions } from 'ioredis';

const commonOptions: RedisOptions = {
  keyPrefix: process.env.CACHE_PREFIX || undefined,
  lazyConnect: true,
  maxRetriesPerRequest: 3,
};

/**
 * Static Redis-backed cache manager for the Aegis framework.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-29
 */
export class Cache {
  private static _cacheDriver: Redis | null = null;

  private static assertKey(key: string): void {
    if (!key.trim()) {
      throw new Error('Cache key must be a non-empty string.');
    }
  }

  private static deserialize<T>(raw: string): T {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return raw as unknown as T;
    }
  }

  /**
   * Initializes the shared `ioredis` client using environment variables or
   * custom {@link RedisOptions}.
   */
  static async init(options?: RedisOptions): Promise<void> {
    if (this._cacheDriver) return;

    const mergedOptions: RedisOptions = {
      ...commonOptions,
      ...options,
    };

    const client = process.env.REDIS_URL
      ? new Redis(process.env.REDIS_URL, mergedOptions)
      : new Redis({
          host: process.env.REDIS_HOST || 'localhost',
          port: Number(process.env.REDIS_PORT) || 6379,
          username: process.env.REDIS_USERNAME || undefined,
          password: process.env.REDIS_PASSWORD || undefined,
          db: Number(process.env.REDIS_DB) || 0,
          ...mergedOptions,
        });

    if (mergedOptions.lazyConnect) {
      await client.connect();
    }

    this._cacheDriver = client;
  }

  /**
   * Returns the initialized `ioredis` client instance.
   */
  static get cacheDriver(): Redis {
    if (!this._cacheDriver) {
      throw new Error(
        'Cache driver is not initialized. Call Cache.init() during bootstrap before using Cache.',
      );
    }
    return this._cacheDriver;
  }

  /**
   * Serializes and stores a value under the given key, returning a
   * {@link CacheDuration} builder to specify TTL or persist forever.
   */
  static set<T>(key: string, value: T): CacheDuration<boolean> {
    this.assertKey(key);
    if (value === undefined) {
      throw new TypeError(
        'Cache value cannot be undefined. Use null or Cache.del(key) instead.',
      );
    }

    const driver = this.cacheDriver;
    const payload = JSON.stringify(value);

    return new CacheDuration<boolean>(async (duration) => {
      const result =
        duration !== undefined
          ? await driver.set(key, payload, 'EX', duration)
          : await driver.set(key, payload);
      return result === 'OK';
    });
  }

  /**
   * Retrieves and deserializes a cached value by key, or returns `null` if absent.
   */
  static async get<T = unknown>(key: string): Promise<T | null> {
    this.assertKey(key);
    const raw = await this.cacheDriver.get(key);
    if (raw === null) {
      return null;
    }

    return this.deserialize<T>(raw);
  }

  /**
   * Checks whether a key exists in the cache.
   */
  static async has(key: string): Promise<boolean> {
    this.assertKey(key);
    const count = await this.cacheDriver.exists(key);
    return count > 0;
  }

  /**
   * Deletes a key from the cache.
   */
  static async del(key: string): Promise<boolean> {
    this.assertKey(key);
    const deleted = await this.cacheDriver.del(key);
    return deleted > 0;
  }

  /**
   * Returns a cached value if present, or computes, stores, and returns it
   * via the provided callback.
   */
  static remember<T>(
    key: string,
    callback: () => Promise<T> | T,
  ): CacheDuration<T> {
    this.assertKey(key);
    const driver = this.cacheDriver;

    return new CacheDuration<T>(async (duration) => {
      const raw = await driver.get(key);
      if (raw !== null) {
        return this.deserialize<T>(raw);
      }

      const fresh = await callback();
      if (duration !== undefined) {
        await this.set(key, fresh).for(duration);
      } else {
        await this.set(key, fresh).forever();
      }

      return fresh;
    });
  }

  /**
   * Creates a {@link CacheLock} helper bound to the active Redis driver.
   */
  static lock(): Omit<CacheLock, 'for'> {
    return new CacheLock(this.cacheDriver);
  }

  /**
   * Gracefully closes the active Redis connection.
   */
  static async disconnect(): Promise<void> {
    if (!this._cacheDriver) return;

    const client = this._cacheDriver;
    this._cacheDriver = null;
    await client.quit();
  }
}
