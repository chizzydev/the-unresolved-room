# Validation

This document records the deployed final product at `4223618d38d4ccf0c5d8effeecacc042aaa130cd` and the limits of its evidence. Documentation-only follow-up commits preserve the product bytes.

## Recorded product-release verification

| Gate | Result |
| --- | --- |
| Unit tests | **21/21 PASS** |
| Production build | **PASS** |
| Chromium production-build browser suite | **69/69 PASS** |
| WebKit core acceptance | **28/28 PASS** |
| Git whitespace hygiene | **PASS** |

The browser suites ran against a fresh local production build, not the Vite development server. Chromium/WebKit counts above are the recorded acceptance results for the unchanged product release. The final documentation pass rechecks protected-file hashes and reruns unit/build gates.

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

The live host was independently rechecked on 30 November 2026: root returned 200, and fresh shallow/nested misses returned 404 with custom content. The example links below also returned 404. Repeat these requests for future regression checks:

```bash
curl -I https://the-unresolved-room.netlify.app/
curl -I https://the-unresolved-room.netlify.app/this-request-does-not-exist
curl -I https://the-unresolved-room.netlify.app/archive/door/that/is/not/here
```

Observed production responses and expected contract:

```text
/                                      → 200
/this-request-does-not-exist           → 404
/archive/door/that/is/not/here         → 404
```

The recorded live demo completed this lifecycle with document responses **404 → 404 → 404 → 200** and no application runtime errors observed during capture. Keep this path for future regression checks:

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

Product-release local lab sample:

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

## Production verification performed / future regression checklist

Production HTTP and lifecycle observations are recorded above. The product release passed hosted closure, including six deployed JS/CSS asset fingerprints matching the tested build, direct typed-URL exploration at desktop/mobile widths, keyboard recovery and reduced motion. Preserve the following checklist for future regression verification:

- deployed product matches the verified product release;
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
