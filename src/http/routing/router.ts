import { TController } from "../controller.js";
import { RouteDefinition } from "./interface.js";
import { RouterOption } from "./router-option.js";

/**
 * Central HTTP router responsible for registering route definitions
 * into its internal route registry.
 *
 * Each HTTP method helper instantiates the target controller, creates a
 * {@link RouteDefinition}, and appends it to the routing table.
 *
 * @example
 * ```ts
 * Router.get("/users", UserController, "index").limit(60).prefix("/api");
 * Router.post("/users", UserController, "store");
 * ```
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-16
 */
export class Router {
    private static routes: RouteDefinition[] = [];

    /**
     * Creates and appends a {@link RouteDefinition} to the internal route registry.
     *
     * @param definition - The route metadata to register.
     * @param definition.method - The HTTP verb for the route (`GET`, `POST`, `PUT`, `PATCH`, or `DELETE`).
     * @param definition.path - The URL path pattern for the route.
     * @param definition.controller - The instantiated {@link Controller} handling the route.
     * @param definition.action - The method name on the controller to invoke when the route matches.
     * @returns The newly created {@link RouteDefinition} stored in {@link Router.routes}.
     */
    private static add({ method, path, controller, action }: RouteDefinition) {
        const definition: RouteDefinition = { method, path, controller, action };
        this.routes.push(definition);
        return definition;
    }

    /**
     * Returns a shallow read-only copy of all registered {@link RouteDefinition} entries.
     *
     * @returns A read-only array of registered route definitions.
     */
    static getRoutes(): readonly RouteDefinition[] {
        return [...this.routes];
    }

    /**
     * Clears all registered route definitions from the internal registry.
     */
    static clear(): void {
        this.routes = [];
    }

    /**
     * Registers an HTTP `GET` route for the given path, controller, and action.
     *
     * Instantiates the provided controller class, records the route definition,
     * and returns a {@link RouterOption} builder for chaining route-level options
     * such as path prefixing, guards, rate limiting, and naming.
     *
     * @param path - The URL path pattern (e.g. `"/users"` or `"/users/:id"`).
     * @param controller - The controller class constructor to instantiate for this route.
     * @param action - The name of the controller method to execute on incoming requests.
     * @returns A {@link RouterOption} instance bound to the newly registered route definition.
     *
     * @example
     * ```ts
     * Router.get("/health", HealthController, "check").limit(100);
     * ```
     */
    static get(path: string, controller: TController, action: string) {
        const instance = new controller;
        const route = this.add({ method: "GET", path, controller: instance, action });
        return new RouterOption(route);
    }

    /**
     * Registers an HTTP `POST` route for the given path, controller, and action.
     *
     * Instantiates the provided controller class, appends a `POST`
     * {@link RouteDefinition} to the route registry, and returns
     * a {@link RouterOption} builder for chaining route-level configuration.
     *
     * @param path - The URL path pattern (e.g. `"/users"`).
     * @param controller - The controller class constructor to instantiate for this route.
     * @param action - The name of the controller method to execute on incoming requests.
     * @returns A {@link RouterOption} instance bound to the newly registered route definition.
     *
     * @example
     * ```ts
     * Router.post("/users", UserController, "create");
     * ```
     */
    static post(path: string, controller: TController, action: string) {
        const instance = new controller;
        const route = this.add({ method: "POST", path, controller: instance, action });
        return new RouterOption(route);
    }

    /**
     * Registers an HTTP `PUT` route for the given path, controller, and action.
     *
     * Instantiates the provided controller class, appends a `PUT`
     * {@link RouteDefinition} to the route registry, and returns
     * a {@link RouterOption} builder for chaining route-level configuration.
     *
     * @param path - The URL path pattern (e.g. `"/users/:id"`).
     * @param controller - The controller class constructor to instantiate for this route.
     * @param action - The name of the controller method to execute on incoming requests.
     * @returns A {@link RouterOption} instance bound to the newly registered route definition.
     *
     * @example
     * ```ts
     * Router.put("/users/:id", UserController, "replace");
     * ```
     */
    static put(path: string, controller: TController, action: string) {
        const instance = new controller;
        const route = this.add({ method: "PUT", path, controller: instance, action });
        return new RouterOption(route);
    }

    /**
     * Registers an HTTP `PATCH` route for the given path, controller, and action.
     *
     * Instantiates the provided controller class, appends a `PATCH`
     * {@link RouteDefinition} to the route registry, and returns
     * a {@link RouterOption} builder for chaining route-level configuration.
     *
     * @param path - The URL path pattern (e.g. `"/users/:id"`).
     * @param controller - The controller class constructor to instantiate for this route.
     * @param action - The name of the controller method to execute on incoming requests.
     * @returns A {@link RouterOption} instance bound to the newly registered route definition.
     *
     * @example
     * ```ts
     * Router.patch("/users/:id", UserController, "update");
     * ```
     */
    static patch(path: string, controller: TController, action: string) {
        const instance = new controller;
        const route = this.add({ method: "PATCH", path, controller: instance, action });
        return new RouterOption(route);
    }

    /**
     * Registers an HTTP `DELETE` route for the given path, controller, and action.
     *
     * Instantiates the provided controller class, appends a `DELETE`
     * {@link RouteDefinition} to the route registry, and returns
     * a {@link RouterOption} builder for chaining route-level configuration.
     *
     * @param path - The URL path pattern (e.g. `"/users/:id"`).
     * @param controller - The controller class constructor to instantiate for this route.
     * @param action - The name of the controller method to execute on incoming requests.
     * @returns A {@link RouterOption} instance bound to the newly registered route definition.
     *
     * @example
     * ```ts
     * Router.delete("/users/:id", UserController, "destroy");
     * ```
     */
    static delete(path: string, controller: TController, action: string) {
        const instance = new controller;
        const route = this.add({ method: "DELETE", path, controller: instance, action });
        return new RouterOption(route);
    }
}
