<div align="center">

# 🛡️ @nlsdotdev-aegis/core

**Type-safe HTTP routing, controllers, guards, and validation primitives for the Aegis framework.**  
_Built on [Fastify](https://fastify.dev/) and [TypeBox](https://github.com/sinclairzx81/typebox) with zero-boilerplate object-oriented abstractions._

[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Fastify](https://img.shields.io/badge/Powered%20By-Fastify-000000?logo=fastify&logoColor=white)](https://fastify.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

</div>

---

## 📖 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Architecture](#-architecture)
- [Installation](#-installation)
- [Quick Start](#-quick-start)
- [Core Concepts & API](#-core-concepts--api)
  - [1. Controllers](#1-controllers)
  - [2. Routing & Fluent Options](#2-routing--fluent-options)
  - [3. Guards](#3-guards)
  - [4. Validators (TypeBox)](#4-validators-typebox)
  - [5. Global Route Registry (`ROUTES`)](#5-global-route-registry-routes)
- [Development](#-development)
- [License](#-license)

---

## 🌟 Overview

**`@nlsdotdev-aegis/core`** provides the foundational building blocks for the Aegis backend framework.

Instead of wiring raw Fastify route objects, validation schemas, rate limits, and auth hooks manually across files, Aegis Core gives you clean, extensible **Abstract Classes** and a fluent **`Router`** API:

1. Extend `Controller` to organize your endpoint handlers.
2. Extend `Guard` for reusable pre-handler checks (authentication, roles, API keys).
3. Extend `Validator` to declare TypeBox schemas for `body`, `querystring`, and `params`.
4. Register routes with `Router.get()`, `Router.post()`, `Router.put()`, `Router.patch()`, or `Router.delete()` and chain `.prefix()`, `.guard()`, `.validate()`, `.limit()`, and `.name()`.

---

## ✨ Key Features

- 🛡️ **TypeScript-First & ESM Native:** Strict TypeScript support with NodeNext ESM module resolution and bundled `.d.ts` declarations.
- 🧱 **Object-Oriented Primitives:** Abstract `Controller`, `Guard`, and `Validator` base classes keep HTTP concerns modular and testable.
- 🔗 **Fluent Route Builder:** Chain `.prefix()`, `.guard()`, `.validate()`, `.limit()`, and `.name()` in any order via `RouterOption`.
- ✅ **TypeBox Schema Validation:** First-class `IValidator` contract (`body`, `querystring`, `params`) powered by `typebox`.
- 🚦 **Global Route Registry:** All routes registered via `Router` are collected in `ROUTES` (`RouteDefinition[]`) for the Aegis framework runtime to mount onto Fastify.
- ⚡ **Zero Duplicate Dependencies:** Framework runtime packages (`fastify`, `typebox`, etc.) are declared as `peerDependencies`, allowing the Aegis launcher to provide a single shared dependency tree.

---

## 🏗️ Architecture

```mermaid
flowchart TD
    subgraph App["Aegis Application"]
        R["Router.get / post / put / patch / delete"] -->|builds| RO["RouterOption (prefix, guard, validate, limit, name)"]
        C["UserController (extends Controller)"] --> R
        G["AuthGuard (extends Guard)"] --> RO
        V["CreateUserValidator (extends Validator)"] --> RO
    end

    subgraph Core["@nlsdotdev-aegis/core"]
        RO -->|pushes RouteDefinition| REG["ROUTES Registry"]
    end

    subgraph Runtime["Aegis Launcher / Fastify Runtime"]
        REG -->|mounts routes, hooks & schemas| F["Fastify Server"]
    end
```

---

## 📦 Installation

```bash
# npm
npm install @nlsdotdev-aegis/core

# pnpm
pnpm add @nlsdotdev-aegis/core

# yarn
yarn add @nlsdotdev-aegis/core
```

> [!NOTE]
> Requires **Node.js 18+**. In a standard Aegis project, the framework launcher installs the required peer dependencies (`fastify`, `typebox`, `@fastify/cors`, `@fastify/jwt`, `@fastify/rate-limit`, `@fastify/type-provider-typebox`, `amqplib`, `argon2`, `dotenv`, `ioredis`, and `node-cron`) automatically.

---

## 🚀 Quick Start

### 1. Define a Controller (`user.controller.ts`)

```typescript
import type { FastifyReply, FastifyRequest } from "fastify";
import { Controller } from "@nlsdotdev-aegis/core/http";

export class UserController extends Controller {
  async index(request: FastifyRequest, reply: FastifyReply) {
    return reply.send({ users: [] });
  }

  async store(request: FastifyRequest, reply: FastifyReply) {
    return reply.code(201).send({ created: true, body: request.body });
  }
}
```

### 2. Define a Guard & Validator (`auth.guard.ts`, `create-user.validator.ts`)

```typescript
import type { FastifyReply, FastifyRequest } from "fastify";
import { Guard, Validator, type IValidator } from "@nlsdotdev-aegis/core/http";
import { Type } from "typebox";

export class AuthGuard extends Guard {
  async call(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    if (!request.headers.authorization) {
      await reply.code(401).send({ error: "Unauthorized" });
    }
  }
}

export class CreateUserValidator extends Validator {
  validate(): IValidator {
    return {
      body: Type.Object({
        email: Type.String({ format: "email" }),
        name: Type.String({ minLength: 2 }),
      }),
    };
  }
}
```

### 3. Register Routes (`routes.ts`)

```typescript
import { Router } from "@nlsdotdev-aegis/core/http";
import { UserController } from "./user.controller.js";
import { AuthGuard } from "./auth.guard.js";
import { CreateUserValidator } from "./create-user.validator.js";

Router.get("/users", UserController, "index")
  .prefix("/api/v1")
  .guard(AuthGuard)
  .limit(60)
  .name("users.index");

Router.post("/users", UserController, "store")
  .prefix("/api/v1")
  .guard(AuthGuard)
  .validate(CreateUserValidator)
  .limit(20)
  .name("users.store");
```

---

## 📚 Core Concepts & API

All HTTP primitives are exported from `@nlsdotdev-aegis/core/http`.

### 1. Controllers

Extend the abstract `Controller` class and define action methods matching the `ControllerAction` signature `(request: FastifyRequest, reply: FastifyReply) => Promise<unknown> | unknown`.

### 2. Routing & Fluent Options

`Router` supports five HTTP verbs:
- `Router.get(path, controller, action)`
- `Router.post(path, controller, action)`
- `Router.put(path, controller, action)`
- `Router.patch(path, controller, action)`
- `Router.delete(path, controller, action)`

Each method instantiates the controller, appends a `RouteDefinition` to `ROUTES`, and returns a `RouterOption` builder:

| Method | Description |
| --- | --- |
| `.prefix(prefix)` | Prepends a normalized URL prefix to the route path (e.g. `"/api"`). |
| `.guard(GuardClass)` | Instantiates and attaches a `Guard` to run before the controller action. |
| `.validate(ValidatorClass)` | Instantiates and attaches a `Validator` for request schema validation. |
| `.limit(limit)` | Sets a per-route rate-limit threshold. |
| `.name(name)` | Assigns a unique route identifier (e.g. `"users.index"`) and ends the chain. |

### 3. Guards

Extend `Guard` and implement `call(request, reply)` to run authentication, authorization, or other pre-handler logic before the controller action executes.

### 4. Validators (TypeBox)

Extend `Validator` and implement `validate(): IValidator` returning optional `body`, `querystring`, and `params` TypeBox `TObject` schemas.

### 5. Global Route Registry (`ROUTES`)

`ROUTES` is the in-memory `RouteDefinition[]` array populated by `Router`. Framework adapters and launchers import `ROUTES` to register every route, guard, validator, and rate limit with Fastify:

```typescript
import { ROUTES } from "@nlsdotdev-aegis/core/http";

console.log(ROUTES);
```

---

## 🛠️ Development

### Project Structure

```text
core/
├── src/
│   ├── index.ts                 # Root entry point
│   └── http/
│       ├── index.ts             # HTTP barrel exports (@nlsdotdev-aegis/core/http)
│       ├── controller.ts        # Controller base class & action types
│       ├── guard.ts             # Guard base class
│       ├── validator.ts         # Validator base class & IValidator
│       └── routing/
│           ├── interface.ts     # RouteDefinition interface
│           ├── route-definitions.ts # Global ROUTES registry
│           ├── router.ts        # Router class
│           └── router-option.ts # Fluent RouterOption builder
├── dist/                        # Compiled output (generated)
├── tsconfig.json                # TypeScript configuration
├── package.json                 # Package manifest & dependencies
├── eslint.config.js             # ESLint flat config
└── .prettierrc                  # Prettier config
```

### Scripts

- `npm run build` — Compiles TypeScript files to JavaScript and `.d.ts` declarations in `dist/`
- `npm run lint` — Checks code quality with ESLint
- `npm run format` — Formats all files with Prettier
- `npm start` — Runs `node dist/index.js`

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
