import type { FastifyRequest, FastifyReply } from "fastify";

/**
 * Constructor signature for a concrete {@link Guard} subclass.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-16
 */
export type TGuard =  new (...args: any[]) => Guard;

/**
 * Base class for route guards that run before a controller action
 * (for example, authentication or authorization checks).
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-16
 */
export abstract class Guard {
    /**
     * Executes the guard logic for an incoming HTTP request.
     *
     * @param request - The incoming Fastify request instance.
     * @param reply - The Fastify reply instance used to short-circuit or respond on failure.
     * @returns Nothing, or a promise that resolves when the guard check completes.
     */
    abstract call(request: FastifyRequest, reply: FastifyReply): Promise<void> | void;
}
