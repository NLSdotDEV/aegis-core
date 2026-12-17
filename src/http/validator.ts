import { TObject } from "typebox"

/**
 * Schema definition returned by a {@link Validator} for Fastify request validation.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-16
 */
export interface IValidator {
    /** TypeBox schema for validating the request body. */
    body?: TObject;
    /** TypeBox schema for validating URL query string parameters. */
    querystring?: TObject;
    /** TypeBox schema for validating route path parameters. */
    params?: TObject;
}

/**
 * Constructor signature for a concrete {@link Validator} subclass.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-16
 */
export type TValidator = new (...args: any[]) => Validator;

/**
 * Base class for route request validators using TypeBox schemas.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-16
 */
export abstract class Validator {
    /**
     * Returns the TypeBox validation schemas for the route.
     *
     * @returns An {@link IValidator} object containing optional `body`, `querystring`, and `params` schemas.
     */
    abstract validate(): IValidator;
}
