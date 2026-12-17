import { RouteDefinition } from "./interface.js";

/**
 * Global in-memory registry of all HTTP {@link RouteDefinition} entries
 * registered through {@link Router}.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-16
 */
const ROUTES: RouteDefinition[] = [];

export default ROUTES;
