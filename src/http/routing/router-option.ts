import { TGuard } from "../guard.js";
import { TValidator } from "../validator.js";
import { RouteDefinition } from "./interface.js";

/**
 * Fluent configuration builder for a registered {@link RouteDefinition}.
 *
 * Allows attaching route-level options (path prefix, guard, rate limit,
 * request validator, and route name) in any order. Calling {@link name}
 * terminates the chain.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-16
 */
export class RouterOption {
    /**
     * Creates a {@link RouterOption} bound to a specific route definition.
     *
     * @param route - The {@link RouteDefinition} instance to configure.
     */
    constructor(private route: RouteDefinition) {}

    /**
     * Prepends a URL prefix to the route's current path, normalizing slashes.
     *
     * @param prefix - The path prefix to prepend (e.g. `"/api"` or `"v1"`).
     * @returns A new {@link RouterOption} bound to the same route for further chaining.
     */
    prefix(prefix: string): RouterOption {
        const cleanPrefix = prefix.replace(/\/+$/, "");
        const cleanPath = this.route.path.replace(/^\/+/, "");
        this.route.path = `${cleanPrefix}/${cleanPath}`;
        return new RouterOption(this.route);
    }

    /**
     * Attaches a {@link Guard} to run before the route's controller action.
     *
     * @param Guard - The guard class constructor to instantiate and assign to the route.
     * @returns A new {@link RouterOption} bound to the same route for further chaining.
     */
    guard(Guard: TGuard): RouterOption {
        this.route.guard = new Guard();
        return new RouterOption(this.route);
    }

    /**
     * Sets a per-route rate-limit threshold.
     *
     * @param limit - Maximum number of requests allowed within the configured rate-limit window.
     * @returns A new {@link RouterOption} bound to the same route for further chaining.
     */
    limit(limit: number): RouterOption {
        this.route.limit = limit;
        return new RouterOption(this.route);
    }

    /**
     * Attaches a {@link Validator} to validate incoming request payloads for this route.
     *
     * @param Validator - The validator class constructor to instantiate and assign to the route.
     * @returns A new {@link RouterOption} bound to the same route for further chaining.
     */
    validate(Validator: TValidator): RouterOption {
        this.route.validator = new Validator();
        return new RouterOption(this.route);
    }

    /**
     * Assigns a unique name to the route and ends the configuration chain.
     *
     * @param name - The unique route identifier (e.g. `"users.index"`).
     */
    name(name: string): void {
        this.route.name = name;
    }
}
