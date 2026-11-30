# Validation

This document records what the final pre-promotion candidate has actually demonstrated and what remains outside the evidence.

## Latest reproduced local closure

| Gate | Result |
| --- | --- |
| Unit tests | **21/21 PASS** |
| Production build | **PASS** |
| Chromium production-build browser suite | **69/69 PASS** |
| WebKit core acceptance | **28/28 PASS** |
| Git whitespace hygiene | **PASS** |

The browser suites run against an fresh local production build, not the Vite development server.

## Browser acceptance coverage

The final test set covers:

- native custom 404 rendering;
- five directly typed distinct missing URLs, with no SEND AGAIN interaction, at 1440/390/360px in full and reduced motion;
- occupancy-driven second/third/fifth-address discovery without fabricated per-request attempts;
- custody-aware discovery copy and cup persistence across an ordinary reload;
- same request identity across real retry navigation;
- Attempt 01 → 02 → 03 continuity;
- Home delivery;
- pointer and keyboard routing;
- disposal resistance;
- disposal refusal without a fabricated HTTP attempt;
- persistent refusal state;
- cup taking/return;
- unfinished cup return after another real failure;
- personal-effects release only when warranted;
- retained/restorable unresolved history;
- malformed/stale browser storage;
- unsafe historical targets;
- animation-module failure;
- reduced motion;
- BFCache/history return behavior;
- fresh-tab Back fallback;
- 1440px desktop;
- 390px and 360px mobile widths;
- long-target wrapping/containment;
- serious/critical axe checks;
- unexpected cross-origin product requests.

## Production-build fixture

The repeatable production-build browser path uses:

```text
playwright.build.config.ts
scripts/serve-build.mjs
```

Typical flow:

```bash
npm ci
npm test
npm run build

npx playwright install chromium
npx playwright test --config=playwright.build.config.ts
```

Core WebKit acceptance:

```bash
npx playwright install webkit

npx playwright test \
  tests/e2e/motion-surface.spec.ts \
  tests/e2e/refinement.spec.ts \
  tests/e2e/refreshment.spec.ts \
  tests/e2e/retained-history.spec.ts \
  tests/e2e/retention.spec.ts \
  tests/e2e/routing-fallback.spec.ts \
  tests/e2e/semantic-interaction.spec.ts \
  tests/e2e/typed-discovery.spec.ts \
  --config=playwright.build.config.ts \
  --browser=webkit
```

Run browser engines sequentially or give them separate output directories. The build configuration excludes screenshot-export cases named `writes`; all 69 functional Chromium cases are included. WebKit runs the explicit 28-case subset above, including all seven typed-discovery cases.

## Real HTTP acceptance

Local build tests do **not** certify Netlify's deployed document status.

After the final push, verify the public host independently:

```bash
curl -I https://the-unresolved-room.netlify.app/
curl -I https://the-unresolved-room.netlify.app/this-request-does-not-exist
curl -I https://the-unresolved-room.netlify.app/archive/door/that/is/not/here
```

Required:

```text
/                                      → 200
/this-request-does-not-exist           → 404
/archive/door/that/is/not/here         → 404
```

Then exercise the hosted lifecycle:

```text
fresh missing URL
→ Attempt 01
→ DISCARD / PULL
→ DISPOSAL DENIED, attempt still 01
→ SEND AGAIN unchanged
→ real 404 / same identity / Attempt 02
→ take refreshment
→ SEND AGAIN unchanged
→ real 404 / same identity / Attempt 03
→ unfinished refreshment returned
→ HOME /
→ real 200 / request delivered
```

## Accessibility evidence

Automated and behavioral evidence includes:

- keyboard-only recovery;
- keyboard-equivalent retention action;
- native form semantics;
- focus treatment;
- live/status messaging;
- reduced-motion behavior;
- animation-failure fallback;
- serious/critical axe checks;
- mobile containment.

### Boundary

No actual NVDA, VoiceOver or other physical screen-reader session is claimed.

Automated tooling and semantic inspection reduce risk but are not presented as certification.

## Performance evidence

Final-candidate local lab sample:

- viewport: 390px mobile;
- download: 1.6 Mbps;
- latency: 150 ms;
- CPU slowdown: 4×;
- full-motion FCP/LCP: ~940 ms;
- reduced-motion FCP: ~924 ms;
- max observed CLS: ~0.011;
- custom 404 HTML plus compiled application JS/CSS: ~32.9 KB gzip;
- compiled JS/CSS alone: ~29.7 KB gzip.

### Boundary

These are single local production-build samples.

They are **not** production field metrics and do not include CDN variability or host-injected UI.

## Cross-browser boundary

Chromium received the full final production-build suite.

WebKit received the selected 28-case core acceptance suite.

No claim is made that every test was executed in every browser engine, and no physical Safari/iPhone/Firefox matrix is claimed.

## Source integrity and repository cleanup

The release is identified by its Git commit and lockfile. The stale hand-maintained `MANIFEST.sha256` was removed: it predated integration and would duplicate Git while becoming false on the next documentation change. No replacement static manifest is claimed as current.

Unused bootstrap/publish helpers, one-shot source mutators and obsolete substring assertions were removed. Functional unit/browser coverage and the production-build/HTTP verifiers remain. Generated builds, browser results and traces are ignored rather than committed.

## Hosted release verification protocol

Run these checks after publishing the commit; local results do not certify the current host. The release report records observed HTTP statuses, deployment fingerprints and browser closure separately so this document does not claim proof of a future deployment.

- committed build matches reviewed candidate;
- `main` / `origin/main` point to the intended final commit;
- working tree is clean;
- Netlify serves the new build;
- root document returns 200;
- shallow missing document returns 404;
- nested missing document returns 404;
- custom 404 content appears for both missing routes;
- fresh-tab Back has a valid recovery destination;
- disposal refusal preserves Attempt 01;
- same identity returns on genuine retry;
- Attempt 02 aftercare works;
- Attempt 03 unfinished return works;
- Home delivery clears the request;
- carried cup is released only when actually carried;
- keyboard path remains usable;
- 390px mobile remains contained;
- reduced motion preserves the complete consequence;
- no serious/critical accessibility regression;
- README screenshot links render on GitHub;
- AI and asset disclosure remains complete and truthful.
