import { Controller } from "../controller.js";
import { Guard } from "../guard.js";
import { Validator } from "../validator.js";

/**
 * Represents a registered HTTP route entry within the routing table.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-16
 */
export interface RouteDefinition {
    /** The HTTP method handled by this route. */
    method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
    /** The URL path pattern for the route. */
    path: string;
    /** The instantiated controller that handles requests matching this route. */
    controller: Controller;
    /** The name of the controller method to invoke for this route. */
    action: string;
    /** Optional route guard instance executed before the controller action. */
    guard?: Guard;
    /** Optional rate-limit threshold applied to this route. */
    limit?: number;
    /** Optional unique name identifying this route. */
    name?: string;
    /** Optional validator instance used to validate request body, query, and params schemas. */
    validator?: Validator;
}
