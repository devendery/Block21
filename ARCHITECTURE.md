# Architecture (Hard Rules)

This repository stays maintainable through enforced boundaries, not folder names.

## Modules (Source of Truth)

- **client**: browser-only runtime, rendering, input, networking
  - `app/play/**`, `components/game/**`, `lib/game/client/**`, `game-client/**`
- **server**: authoritative multiplayer server (Colyseus)
  - `server/src/**`
- **shared**: cross-runtime contract + pure types/helpers
  - `shared/**`
- **schema**: synchronized state schemas (no runtime logic)
  - `shared/schemas/**`
- **core**: deterministic game logic + state storage (no rendering)
  - `lib/game/core/**`
- **ecs**: simulation framework and systems (no rendering)
  - `lib/ecs/**`

## Import Boundaries (Non-Negotiable)

- **client** MUST NOT import **server**
- **server** MUST NOT import **client**
- **shared** MAY be imported by **client**, **server**, **core**, **ecs**
- **ecs** and **core** MUST NOT import **client** (React/Next/Phaser/rendering)
- **schema** MUST NOT import **client**, **server**, **ecs**, or **core**
  - **schema** MAY import `shared/types/**` and external libraries only

## ECS Rules (Execution Discipline)

- **Systems cannot call other systems directly**
  - Systems are leaf modules; only the orchestrator decides order.
- **Systems mutate components/storage only**
  - Systems write to ECS storage (World/FoodWorld arrays) and do not perform I/O.
- **Orchestrator controls execution order**
  - The orchestrator is the only module allowed to import and invoke systems.

## Enforcement

- Architecture boundaries are enforced by ESLint (see `eslint.config.mjs`).
- Violations are treated as build-breaking lint errors.

## Related Docs

- `docs/ARCHITECTURE.md` (extended notes, rationale, and history)
