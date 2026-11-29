# The Unresolved Room

haX.baby 404 Hackathon — R11 LIVE LOCK build.

## Current phase

N1/N2 only: provenance-safe Vite/TypeScript repository plus an intentionally plain deployment proof for native HTTP 404 handling.

The championship interaction is **not** implemented yet. We do not polish before production 404 truth is verified.

## Run

```bash
npm ci
npm run dev
```

## Build

```bash
npm run build
```

The production build must contain both `dist/index.html` and `dist/404.html`.

## Deployment contract

Primary host: Netlify.

The repository intentionally contains **no SPA catch-all rewrite**. Netlify should use the top-level `404.html` output for unmatched paths.

After deployment, independently verify:

```text
/                              -> 200
/arbitrary-missing             -> 404
/arbitrary/missing/nested      -> 404
```

Do not proceed to visual polish if either missing route returns 200.

## AI disclosure

AI tools are being used for planning, implementation assistance, debugging, testing support, and review. Product decisions, integration, validation, and submission are actively directed and verified by the team.
