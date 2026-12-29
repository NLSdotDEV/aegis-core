<div align="center">

# 🛡️ @nlsdotdev-aegis/core

**Type-safe HTTP routing, controllers, guards, validation, Redis caching, and background job primitives for the Aegis framework.**  
_Built on [Fastify](https://fastify.dev/), [TypeBox](https://github.com/sinclairzx81/typebox), [ioredis](https://github.com/redis/ioredis), and [BullMQ](https://bullmq.io/) with zero-boilerplate object-oriented abstractions._

[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Fastify](https://img.shields.io/badge/Powered%20By-Fastify-000000?logo=fastify&logoColor=white)](https://fastify.dev/)
[![BullMQ](https://img.shields.io/badge/Queues-BullMQ-E31B23?logo=redis&logoColor=white)](https://bullmq.io/)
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
  - [5. Route Registry (`Router.getRoutes()`)](#5-route-registry-routergetroutes)
  - [6. Background Jobs (`Job`)](#6-background-jobs-job)
  - [7. Queue Registry & Workers (`Queue`)](#7-queue-registry--workers-queue)
  - [8. Redis Cache & Locks (`Cache`)](#8-redis-cache--locks-cache)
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
5. Extend `Job<T>` to define typed background jobs (`handle` & `failed`) and dispatch payloads with `MyJob.dispatch()`.
6. Register job listeners with `Queue.listen()` and spin up BullMQ workers via `Queue.registerWorker()`.

---

## ✨ Key Features

- 🛡️ **TypeScript-First & ESM Native:** Strict TypeScript support with NodeNext ESM module resolution and bundled `.d.ts` declarations.
- 🧱 **Object-Oriented Primitives:** Abstract `Controller`, `Guard`, and `Validator` base classes keep HTTP concerns modular and testable.
- 🔗 **Fluent Route Builder:** Chain `.prefix()`, `.guard()`, `.validate()`, `.limit()`, and `.name()` in any order via `RouterOption`.
- ✅ **TypeBox Schema Validation:** First-class `IValidator` contract (`body`, `querystring`, `params`) powered by `typebox`.
- 🚦 **Encapsulated Route Registry:** All routes registered via `Router` are stored internally and exposed as a read-only `readonly RouteDefinition[]` via `Router.getRoutes()` for the Aegis framework runtime to mount onto Fastify.
- ⚙️ **Background Jobs & BullMQ Workers:** Typed `Job<T>` base class (passing the full `BullmqJob<T>` context to `handle`), automatic failure hooks (`failed`), producer caching, and `Queue` worker orchestration via `@nlsdotdev-aegis/core/job`.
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
        J["SendEmailJob (extends Job&lt;T&gt;)"] --> QL["Queue.listen / Job.dispatch"]
    end

    subgraph Core["@nlsdotdev-aegis/core"]
        RO -->|stores RouteDefinition| REG["Router (getRoutes / clear)"]
        QL -->|registers TJob & dispatches| QREG["Queue (getJobsArray / registerWorker)"]
    end

    subgraph Runtime["Aegis Launcher / Fastify Runtime"]
        REG -->|mounts routes, hooks & schemas| F["Fastify Server"]
        QREG -->|spawns BullMQ Workers| BMQ["Redis / BullMQ Workers"]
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
> Requires **Node.js 18+**. In a standard Aegis project, the framework launcher installs the required peer dependencies (`fastify`, `typebox`, `bullmq`, `@fastify/cors`, `@fastify/jwt`, `@fastify/rate-limit`, `@fastify/type-provider-typebox`, `amqplib`, `argon2`, `dotenv`, `ioredis`, and `node-cron`) automatically.

---

## 🚀 Quick Start

### 1. Define a Controller (`user.controller.ts`)

```typescript
import type { FastifyReply, FastifyRequest } from 'fastify';
import { Controller } from '@nlsdotdev-aegis/core/http';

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
import type { FastifyReply, FastifyRequest } from 'fastify';
import { Guard, Validator, type IValidator } from '@nlsdotdev-aegis/core/http';
import { Type } from 'typebox';

export class AuthGuard extends Guard {
  async call(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    if (!request.headers.authorization) {
      await reply.code(401).send({ error: 'Unauthorized' });
    }
  }
}

export class CreateUserValidator extends Validator {
  validate(): IValidator {
    return {
      body: Type.Object({
        email: Type.String({ format: 'email' }),
        name: Type.String({ minLength: 2 }),
      }),
    };
  }
}
```

### 3. Register Routes (`routes.ts`)

```typescript
import { Router } from '@nlsdotdev-aegis/core/http';
import { UserController } from './user.controller.js';
import { AuthGuard } from './auth.guard.js';
import { CreateUserValidator } from './create-user.validator.js';

Router.get('/users', UserController, 'index')
  .prefix('/api/v1')
  .guard(AuthGuard)
  .limit(60)
  .name('users.index');

Router.post('/users', UserController, 'store')
  .prefix('/api/v1')
  .guard(AuthGuard)
  .validate(CreateUserValidator)
  .limit(20)
  .name('users.store');
```

### 4. Define, Listen & Dispatch a Background Job (`send-welcome-email.job.ts`)

```typescript
import { BullmqJob, Job, Queue } from '@nlsdotdev-aegis/core/job';

interface WelcomeEmailPayload {
  userId: string;
  email: string;
}

export class SendWelcomeEmailJob extends Job<WelcomeEmailPayload> {
  static queue = 'emails';

  async handle(job: BullmqJob<WelcomeEmailPayload>): Promise<void> {
    await job.updateProgress(50);
    console.log(`Sending welcome email (${job.id}) to ${job.data.email}`);
    await job.updateProgress(100);
  }

  async failed(
    job: BullmqJob<WelcomeEmailPayload>,
    error: Error,
  ): Promise<void> {
    await job.log(error.message);
    console.error(`Job ${job.id} failed for ${job.data.email}:`, error);
  }
}

// Register job listeners and start BullMQ workers
Queue.listen([SendWelcomeEmailJob]);
await Queue.registerWorker();

// Dispatch a job from a controller or service
await SendWelcomeEmailJob.dispatch(
  { userId: 'usr_1', email: 'user@example.com' },
  { attempts: 3 },
);
```

### 5. Cache & Distributed Locks (`Cache`)

```typescript
import { Cache } from '@nlsdotdev-aegis/core/cache';

await Cache.init();

await Cache.set('user:1', { id: '1', role: 'admin' }).for(60);
const user = await Cache.get<{ id: string; role: string }>('user:1');

const profile = await Cache.remember('profile:1', async () => {
  return { bio: 'Aegis developer' };
}).forever();

const acquired = await Cache.lock().acquire('billing:1').for(10);
if (acquired) {
  try {
    // critical section
  } finally {
    await Cache.lock().release('billing:1');
  }
}

await Cache.disconnect();
```

---

## 📚 Core Concepts & API

All HTTP primitives are exported from `@nlsdotdev-aegis/core/http`, background job primitives from `@nlsdotdev-aegis/core/job`, and Redis cache primitives from `@nlsdotdev-aegis/core/cache`.

### 1. Controllers

Extend the abstract `Controller` class and define action methods matching the `ControllerAction` signature `(request: FastifyRequest, reply: FastifyReply) => Promise<unknown> | unknown`.

### 2. Routing & Fluent Options

`Router` supports five HTTP verbs:

- `Router.get(path, controller, action)`
- `Router.post(path, controller, action)`
- `Router.put(path, controller, action)`
- `Router.patch(path, controller, action)`
- `Router.delete(path, controller, action)`

Each method instantiates the controller, records a `RouteDefinition` in `Router`, and returns a `RouterOption` builder:

| Method                      | Description                                                                  |
| --------------------------- | ---------------------------------------------------------------------------- |
| `.prefix(prefix)`           | Prepends a normalized URL prefix to the route path (e.g. `"/api"`).          |
| `.guard(GuardClass)`        | Instantiates and attaches a `Guard` to run before the controller action.     |
| `.validate(ValidatorClass)` | Instantiates and attaches a `Validator` for request schema validation.       |
| `.limit(limit)`             | Sets a per-route rate-limit threshold.                                       |
| `.name(name)`               | Assigns a unique route identifier (e.g. `"users.index"`) and ends the chain. |

### 3. Guards

Extend `Guard` and implement `call(request, reply)` to run authentication, authorization, or other pre-handler logic before the controller action executes.

### 4. Validators (TypeBox)

Extend `Validator` and implement `validate(): IValidator` returning optional `body`, `querystring`, and `params` TypeBox `TObject` schemas.

### 5. Route Registry (`Router.getRoutes()`)

`Router` maintains the registered `RouteDefinition` entries as private in-memory state and exposes a read-only snapshot via `Router.getRoutes()` (plus `Router.clear()` to reset). Framework adapters and launchers call `Router.getRoutes()` to register every route, guard, validator, and rate limit with Fastify:

```typescript
import { Router } from '@nlsdotdev-aegis/core/http';

console.log(Router.getRoutes());
```

### 6. Background Jobs (`Job`)

Extend `Job<T>` to define a background job:

- `static queue: string = 'default'` — Target BullMQ queue name (inherited as `'default'` or overridable per subclass).
- `handle(job: BullmqJob<T>): Promise<void>` — Receives the full re-exported `BullmqJob<T>` instance (giving access to `job.data`, `job.id`, `job.updateProgress()`, `job.log()`, `job.attemptsMade`, etc.).
- `failed(job: BullmqJob<T>, error: Error): Promise<void>` — Invoked automatically with the full `BullmqJob<T>` instance and `error` when a worker emits a `'failed'` event for the job.

Dispatch jobs with `MyJob.dispatch(data, opts?)`, which reads `MyJob.queue` automatically, is typed against `T`, caches BullMQ `Queue` producers per queue name, and accepts standard BullMQ `JobsOptions` (`attempts`, `delay`, `backoff`, `priority`, etc.). Call `Job.closeProducers()` to close all cached producer queues.

### 7. Queue Registry & Workers (`Queue`)

`Queue` manages registered `Job` classes and their BullMQ `Worker` instances:

| Method                               | Description                                                                                                                                                           |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Queue.configure(connection)`        | Sets custom Redis `ConnectionOptions` (falls back to `REDIS_URL` or `REDIS_HOST`, `REDIS_PORT`, `REDIS_USERNAME`, `REDIS_PASSWORD`, `REDIS_DB`, or `127.0.0.1:6379`). |
| `Queue.getConnection()`              | Returns the active Redis `ConnectionOptions`.                                                                                                                         |
| `Queue.listen(jobOrJobs)`            | Registers a `Job` class or array of `Job` classes in the internal registry.                                                                                           |
| `Queue.getJobsArray()`               | Returns all registered `TJob[]` constructors for framework bootstrap loaders.                                                                                         |
| `Queue.registerWorker(jobs?, opts?)` | Spawns BullMQ `Worker` instances (grouped per queue name, routing to `handle` and invoking `failed` on worker failure events).                                        |
| `Queue.clear()`                      | Clears registered jobs and resets custom Redis connection configuration.                                                                                              |
| `Queue.close()`                      | Gracefully closes all active BullMQ workers and cached producer queues.                                                                                               |

### 8. Redis Cache & Locks (`Cache`)

`Cache` provides a static Redis-backed cache API powered by `ioredis`, with fluent TTL selection (`CacheDuration`) and distributed locks (`CacheLock`):

| Method                             | Description                                                                                                                                             |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Cache.init(options?)`             | Initializes the shared `ioredis` client using `REDIS_URL` or `REDIS_HOST`/`REDIS_PORT`/`REDIS_USERNAME`/`REDIS_PASSWORD`/`REDIS_DB` and `CACHE_PREFIX`. |
| `Cache.set(key, value)`            | Serializes `value` as JSON and returns a `CacheDuration<boolean>` builder (`.for(seconds)` or `.forever()`).                                            |
| `Cache.get<T>(key)`                | Retrieves and deserializes a cached value by key, returning `null` if absent.                                                                           |
| `Cache.has(key)`                   | Returns `true` if `key` exists in Redis.                                                                                                                |
| `Cache.del(key)`                   | Deletes `key` from Redis and returns `true` if it existed.                                                                                              |
| `Cache.remember<T>(key, callback)` | Returns the cached value if present, or computes, caches (`.for(seconds)` / `.forever()`), and returns the callback result.                             |
| `Cache.lock()`                     | Returns a `CacheLock` helper with `.acquire(key).for(seconds)` (`SET ... EX ... NX`) and `.release(key)`.                                               |
| `Cache.disconnect()`               | Gracefully closes the active `ioredis` connection.                                                                                                      |

---

## 🛠️ Development

### Project Structure

```text
core/
├── src/
│   ├── index.ts                 # Root entry point
│   ├── http/
│   │   ├── index.ts             # HTTP barrel exports (@nlsdotdev-aegis/core/http)
│   │   ├── controller.ts        # Controller base class & action types
│   │   ├── guard.ts             # Guard base class
│   │   ├── validator.ts         # Validator base class & IValidator
│   │   └── routing/
│   │       ├── interface.ts     # RouteDefinition interface
│   │       ├── router.ts        # Router class & route registry
│   │       └── router-option.ts # Fluent RouterOption builder
│   ├── cache/
│   │   ├── index.ts             # Cache barrel exports (@nlsdotdev-aegis/core/cache)
│   │   ├── cache.ts             # Static Cache manager backed by ioredis
│   │   ├── cache-duration.ts    # Fluent CacheDuration (.for / .forever)
│   │   └── cache-lock.ts        # Distributed Redis CacheLock helper
│   └── job/
│       ├── index.ts             # Job barrel exports (@nlsdotdev-aegis/core/job)
│       ├── connection.ts        # Redis connection configuration & env fallback
│       ├── job.ts             # Abstract Job base class, TJob & BullmqJob re-export
│       └── queue.ts             # Queue registry & BullMQ worker manager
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
