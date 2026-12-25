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
export type TJob<T = never> = (new (...args: never[]) => Job<T>) & {
  readonly queue: string;
};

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
  static queue: string = 'default';

  /**
   * Executes the job with the full BullMQ job instance.
   */
  abstract handle(job: BullmqJob<T>): Promise<void>;

  /**
   * Invoked with the full BullMQ job instance and error when processing fails.
   */
  abstract failed(job: BullmqJob<T>, error: Error): Promise<void>;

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
   * Dispatches a job payload onto the queue configured via {@link Job.queue}.
   */
  static async dispatch<T>(
    this: TJob<T>,
    data: T,
    opts?: JobsOptions,
  ): Promise<void> {
    const queue = Job.getOrCreateProducer(this.queue);
    await queue.add(this.name || this.queue, data, opts);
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
