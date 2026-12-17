import type { FastifyReply, FastifyRequest } from "fastify";

/**
 * Constructor signature for a concrete {@link Controller} subclass.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-16
 */
export type TController = new (...args: unknown[]) => Controller;

/**
 * Signature for an HTTP controller action method invoked by Fastify.
 *
 * @param request - The incoming Fastify request instance.
 * @param reply - The Fastify reply instance used to send the response.
 * @returns A value or promise resolved when the action finishes handling the request.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-16
 */
export type ControllerAction = (
    request: FastifyRequest,
    reply: FastifyReply,
) => Promise<unknown> | unknown;

/**
 * Base class for HTTP controllers in Aegis.
 *
 * Subclasses define action methods referenced by name in route registrations.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-16
 */
export abstract class Controller {
    [action: string]: unknown;
}
