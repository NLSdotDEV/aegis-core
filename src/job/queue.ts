import { Worker, type ConnectionOptions, type WorkerOptions } from 'bullmq';
import {
  getQueueConnection,
  resetQueueConnection,
  setQueueConnection,
} from './connection.js';
import { Job, type BullmqJob, type TJob } from './job.js';

/**
 * Central queue registry and worker manager for Aegis background jobs.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-25
 */
export class Queue {
  private static registry: Map<string, TJob> = new Map<string, TJob>();
  private static workers: Worker<never>[] = [];

  /**
   * Configures the Redis connection used by Aegis queues and workers.
   */
  static configure(connection: ConnectionOptions): void {
    setQueueConnection(connection);
  }

  /**
   * Returns the active Redis connection options.
   */
  static getConnection(): ConnectionOptions {
    return getQueueConnection();
  }

  /**
   * Registers one or more {@link Job} classes in the queue registry.
   */
  static listen(jobs: TJob[] | TJob): void {
    if (Array.isArray(jobs)) {
      for (const job of jobs) {
        this.registry.set(job.name, job);
      }
      return;
    }
    this.registry.set(jobs.name, jobs);
  }

  /**
   * Returns all registered {@link Job} constructors as an array.
   */
  static getJobsArray(): TJob[] {
    return Array.from(this.registry.values());
  }

  /**
   * Clears the job registry and resets any custom Redis connection.
   */
  static clear(): void {
    this.registry.clear();
    resetQueueConnection();
  }

  /**
   * Registers BullMQ workers for the given {@link Job} classes (or all
   * registered jobs by default) so dispatched jobs are processed.
   */
  static async registerWorker(
    jobs: readonly TJob[] = this.getJobsArray(),
    opts?: Omit<WorkerOptions, 'connection'> & {
      connection?: ConnectionOptions;
    },
  ): Promise<Worker<never>[]> {
    const byQueue = new Map<string, Map<string, Job<never>>>();

    for (const JobClass of jobs) {
      const instance = new JobClass();
      let handlers = byQueue.get(instance.queue);
      if (!handlers) {
        handlers = new Map<string, Job<never>>();
        byQueue.set(instance.queue, handlers);
      }
      handlers.set(JobClass.name, instance);
    }

    const created: Worker<never>[] = [];

    for (const [queueName, handlers] of byQueue.entries()) {
      const defaultHandler = handlers.values().next().value;
      const worker = new Worker<never>(
        queueName,
        async (bullJob: BullmqJob<never>) => {
          const target =
            handlers.get(bullJob.name) ??
            (handlers.size === 1 ? defaultHandler : undefined);
          if (!target) {
            throw new Error(
              `No registered job handler found for "${bullJob.name}" on queue "${queueName}"`,
            );
          }
          await target.handle(bullJob);
        },
        {
          ...opts,
          connection: opts?.connection ?? getQueueConnection(),
        },
      );

      worker.on('failed', (bullJob, error) => {
        if (!bullJob) {
          return;
        }
        const target =
          handlers.get(bullJob.name) ??
          (handlers.size === 1 ? defaultHandler : undefined);
        if (target) {
          void Promise.resolve(target.failed(bullJob.data, error)).catch(
            (failedHandlerError) => {
              console.error(failedHandlerError);
            },
          );
        }
      });

      worker.on('error', (error) => {
        console.error(error);
      });

      this.workers.push(worker);
      created.push(worker);
    }

    return created;
  }

  /**
   * Closes all active workers and cached producer queues.
   */
  static async close(): Promise<void> {
    const activeWorkers = this.workers;
    this.workers = [];
    await Promise.all(activeWorkers.map((worker) => worker.close()));
    await Job.closeProducers();
  }
}
