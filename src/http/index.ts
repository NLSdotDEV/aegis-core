/**
 * Public barrel exports for the Aegis HTTP module, including controllers,
 * guards, validators, routing primitives, and the global route registry.
 *
 * @author Samuel Luc N'dri <ndris219@gmail.com>
 * @date 2026-12-16
 */

export * from "./controller.js";
export * from "./guard.js";
export * from "./validator.js";
export * from "./routing/interface.js";
export * from "./routing/router.js";
export * from "./routing/router-option.js";
export { default as ROUTES } from "./routing/route-definitions.js";
