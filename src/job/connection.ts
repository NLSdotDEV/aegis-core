import type { ConnectionOptions, RedisOptions } from 'bullmq';

let customConnection: ConnectionOptions | undefined;

/**
 * Resolves Redis connection options from environment variables when no custom
 * connection has been configured via {@link setQueueConnection}.
 */
function resolveEnvConnection(): ConnectionOptions {
  if (process.env.REDIS_URL) {
    return { url: process.env.REDIS_URL };
  }

  const options: RedisOptions = {};

  if (process.env.REDIS_HOST) {
    options.host = process.env.REDIS_HOST;
  }
  if (process.env.REDIS_PORT) {
    options.port = Number(process.env.REDIS_PORT);
  }
  if (process.env.REDIS_USERNAME) {
    options.username = process.env.REDIS_USERNAME;
  }
  if (process.env.REDIS_PASSWORD) {
    options.password = process.env.REDIS_PASSWORD;
  }
  if (process.env.REDIS_DB) {
    options.db = Number(process.env.REDIS_DB);
  }

  return options;
}

/**
 * Sets a custom Redis connection configuration for Aegis queues and workers.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-25
 */
export function setQueueConnection(connection: ConnectionOptions): void {
  customConnection = connection;
}

/**
 * Returns the active Redis connection options (custom or environment-derived).
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-25
 */
export function getQueueConnection(): ConnectionOptions {
  return customConnection ?? resolveEnvConnection();
}

/**
 * Resets any custom Redis connection configuration back to environment defaults.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-25
 */
export function resetQueueConnection(): void {
  customConnection = undefined;
}
