import {
  Queue as BullmqQueue,
  type Job as BullmqJob,
  type JobsOptions,
} from 'bullmq';
import { getQueueConnection } from './connection.js';

export { Job as BullmqJob } from 'bullmq';
export type { ConnectionOptions, JobsOptions, WorkerOptions } from 'bullmq';

/**
 * Constructor signature for a concrete {@link Job} subclass.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-25
 */
export type TJob<T = never> = new (...args: never[]) => Job<T>;

/**
 * Base class for background jobs in Aegis backed by BullMQ.
 *
 * Subclasses declare a target {@link Job.queue} name and implement
 * {@link Job.handle} and {@link Job.failed}.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-25
 */
export abstract class Job<T = unknown> {
  abstract queue: string;

  /**
   * Executes the job with the full BullMQ job instance.
   */
  abstract handle(job: BullmqJob<T>): Promise<void>;

  /**
   * Invoked when the job fails processing.
   */
  abstract failed(data: T, error: Error): Promise<void>;

  private static createProducer(queueName: string) {
    const producer = new BullmqQueue(queueName, {
      connection: getQueueConnection(),
    });
    producer.on('error', (error) => {
      console.error(error);
    });
    return producer;
  }

  private static producers = new Map<
    string,
    ReturnType<typeof Job.createProducer>
  >();

  private static getOrCreateProducer(queueName: string) {
    const existing = this.producers.get(queueName);
    if (existing) {
      return existing;
    }

    const producer = this.createProducer(queueName);
    this.producers.set(queueName, producer);
    return producer;
  }

  /**
   * Dispatches a job payload onto the specified BullMQ queue.
   */
  static async dispatch<T>(
    this: TJob<T>,
    queueName: string,
    data: T,
    opts?: JobsOptions,
  ): Promise<void> {
    const queue = Job.getOrCreateProducer(queueName);
    await queue.add(this.name || queueName, data, opts);
  }

  /**
   * Closes all cached BullMQ producer queues.
   */
  static async closeProducers(): Promise<void> {
    const queues = Array.from(this.producers.values());
    this.producers.clear();
    await Promise.all(queues.map((queue) => queue.close()));
  }
}
