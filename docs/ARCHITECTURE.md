# Architecture

The Unresolved Room is intentionally small. The fiction works because its state model is literal.

## Product invariant

> **Nothing unresolved disappears.**

A missing URL becomes a browser-local request record. That record remains unresolved until a real successful navigation resolves it.

The interface never increments an attempt merely because an animation played or a control was touched.

## Document model

```text
index.html  → successful Home/delivery document
404.html    → native custom missing-document experience
```

Netlify has no SPA catch-all rewrite in `netlify.toml`.

The host is expected to serve:

```text
/                       → 200
/arbitrary-missing      → 404
/a/deeper/missing/path  → 404
```

## State flow

```text
MISSING URL
   │
   ▼
HTTP 404
   │
   ▼
load/validate unresolved register
   │
   ├─ existing target → restore same identity and attempt
   │
   └─ new target      → create stable identity at Attempt 01
   │
   ▼
CURRENT REQUEST
   │
   ├─────────────── DISCARD / PULL
   │                       │
   │                       ▼
   │                resistance / refusal
   │                       │
   │              persist refusal state
   │                       │
   │              attempt count unchanged
   │
   └─────────────── SEND AGAIN / THIS ADDRESS
                           │
                           ▼
                     replay intent
                           │
                    real navigation
                           │
                        HTTP 404
                           │
                   same request identity
                           │
                       attempt + 1
                           │
                ┌──────────┴───────────┐
                │                      │
          Attempt 02             Attempt 03+
                │                      │
       authorize aftercare       unfinished-return
                │                 display regardless
         optional cup custody      of prior taking
                │                      │
                └──────────┬───────────┘
                           │
                    choose HOME /
                           │
                    resolution intent
                           │
                    real navigation
                           │
                        HTTP 200
                           │
                    resolve request
                           │
                 render delivery receipt
```

## Domain layer

### `src/domain/request-model.ts`

Owns request validation and state transitions. Optional retention/refreshment fields remain bounded and backward-compatible with older stored records.

### `src/domain/request-store.ts`

Owns the browser-local unresolved register.

Important properties:

- invalid records fail safe;
- unsafe navigation targets are rejected;
- unresolved history is retained instead of silently disappearing at the old four-record ceiling;
- the visible rack can remain compact while older valid records stay restorable.

### `src/domain/document-lifecycle.ts`

Keeps navigation/document state safe across normal reloads and browser history/BFCache behavior.

Consumed delivery/replay intents are not allowed to revive completed actions.

### `src/domain/room-exposure.ts`

Separates room occupancy from an individual request's retry count. The number of distinct retained target keys (including the active request) drives the typed-address discovery path. Two authorize aftercare, three change the waiting response, and five trigger the extended-stay acknowledgment. Counts reflect currently unresolved records, not lifetime visits. Reloads and historical restores do not create additional exposure.

The facility receipt and heading acknowledge occupancy immediately, above the recovery controls. Actual disposal refusals take precedence in the receipt. This does not relabel a fresh request as a retry or pretend that a cup traveled between unrelated requests.

## Navigation truth

Two one-shot navigation concepts distinguish real browser events from UI state:

- **replay intent** — the same unresolved target is being sent again;
- **resolution intent** — the request is being sent to a valid destination.

Both intents are versioned, freshness-checked and consumed once from session storage. Replay is matched to the target key and carries the request ID and prior attempt. Home consumes a resolution ID and removes the corresponding record if present; cup release additionally requires that stored record to show current custody. These are local continuity signals, not server-authorized receipts.

The UI does not locally pretend a retry succeeded or failed.

## Routing control

The destination inputs are native controls.

`src/motion/routing-control.ts` enhances them with the physical carriage, but input binding is synchronous and functional without the optional motion layer.

That means animation import failure does not strand the visitor.

## Retention control

`src/motion/retention-control.ts` owns the direct-manipulation discard mechanism.

Pointer pull moves the physical carrier, exposes resistance, and returns it to the cradle.

Keyboard activation exposes the same semantic refusal without requiring physical drag.

The refusal updates request state but never increments the HTTP attempt count.

## Aftercare and cup custody

Aftercare lives below the operating controls rather than covering them. It becomes available at request Attempt 02 or after two distinct addresses remain unresolved in this browser. A held cup also keeps the shelf available if other requests have since been resolved.

Refreshment custody is optional request state:

- room/shelf;
- held by visitor;
- waiting again on a later explicit retry; Attempt 03+ always uses the unfinished-return presentation.

`refreshmentTakenAtAttempt` records custody for the current attempt. Reloading preserves it; a retry advances the attempt and makes the cup available to take again.

Home delivery can only release a cup that was actually carried.

The delivery receipt does not invent personal effects.

## Motion boundary

Anime.js is progressive enhancement.

It is used for causal physical behavior such as:

- returned-request seal and attempt stamping;
- destination carriage springs;
- departure motion.

Disposal uses pointer-driven CSS transforms and the browser Web Animations API for settling. Cup movement is CSS animation. Domain state does not depend on any animation finishing.

`prefers-reduced-motion` keeps state and consequences while removing unnecessary travel.

## Storage boundary

Persistence is browser-local.

It is intentionally not represented as:

- a global archive;
- cross-device synchronization;
- a backend account;
- authoritative server history.

The register retains all valid records rather than imposing a four-record cap; the visible rack initially shows three previous items and reveals more on demand. Browser quota, blocked storage or clearing site data can lose persistence. Errors fail safe for the current document, without guaranteeing cross-navigation continuity.

Display targets are bounded to 1,200 characters, restore paths to 4,096, attempts to 1,000,000 and refusal counts to 99. Optional refusal/custody fields preserve compatibility with older records.

## Build verification

`scripts/verify-build.mjs` verifies the production shape, including:

- both root and custom 404 documents;
- meaningful custom 404 content;
- referenced built assets;
- absence of the SPA-catch-all shape.

`scripts/serve-build.mjs` serves the built artifact for browser acceptance testing through `playwright.build.config.ts`.

The fixture builds once before serving `dist`; do not rebuild it concurrently with a run. This keeps the browser suite attached to the same artifact that would be deployed rather than silently exercising the Vite development server.
