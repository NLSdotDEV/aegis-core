/**
 * Fluent duration builder returned by {@link Cache.set} and {@link Cache.remember}
 * to persist cached values with a finite TTL or indefinitely.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-29
 */
export class CacheDuration<T = boolean> {
  constructor(private readonly execute: (duration?: number) => Promise<T>) {}

  /**
   * Persists the cache entry for the given duration in seconds.
   */
  async for(duration: number): Promise<T> {
    if (!Number.isInteger(duration) || duration <= 0) {
      throw new RangeError(
        'Cache duration must be a positive integer (in seconds).',
      );
    }

    return this.execute(duration);
  }

  /**
   * Persists the cache entry indefinitely without an expiration.
   */
  async forever(): Promise<T> {
    return this.execute();
  }
}
