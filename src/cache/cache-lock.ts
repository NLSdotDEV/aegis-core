import type { Redis } from 'ioredis';

/**
 * Distributed Redis-backed lock helper for Aegis cache operations.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-29
 */
export class CacheLock {
  private key: string | null = null;

  constructor(private readonly driver: Redis) {}

  /**
   * Targets a lock key to acquire via {@link CacheLock.for}.
   */
  acquire(key: string): Pick<CacheLock, 'for'> {
    if (!key.trim()) {
      throw new Error('Lock key must be a non-empty string.');
    }

    this.key = key;
    return this;
  }

  /**
   * Attempts to acquire the targeted lock for the given duration in seconds.
   */
  async for(duration: number): Promise<boolean> {
    if (!this.key) {
      throw new Error(
        'Lock key is not set. Call acquire(key) before for(duration).',
      );
    }

    if (!Number.isInteger(duration) || duration <= 0) {
      throw new RangeError(
        'Lock duration must be a positive integer (in seconds).',
      );
    }

    const result = await this.driver.set(
      `lock:${this.key}`,
      '1',
      'EX',
      duration,
      'NX',
    );

    return result === 'OK';
  }

  /**
   * Releases the lock associated with the given key.
   */
  async release(key: string): Promise<boolean> {
    if (!key.trim()) {
      throw new Error('Lock key must be a non-empty string.');
    }

    const deleted = await this.driver.del(`lock:${key}`);
    return deleted > 0;
  }
}
