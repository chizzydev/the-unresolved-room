# Final Build State

**Project:** The Unresolved Room
**Competition:** haX.baby 404 Hackathon
**World:** Haunted
**Status:** final submission build — deployed and feature-frozen

**Product release commit:** `4223618d38d4ccf0c5d8effeecacc042aaa130cd`

**Production:** [the-unresolved-room.netlify.app](https://the-unresolved-room.netlify.app/)

**Walkthrough:** [56-second final demo](https://youtu.be/E-OyjvQioZY)

> **Nothing unresolved disappears.**

This file records the deployed product and its verification boundary. Documentation-only commits may follow the product release without changing application, test, configuration or asset bytes.

## Submission-critical behavior

- `/` is the successful Home document.
- unmatched paths use the custom `404.html`.
- there is no SPA catch-all rewrite.
- missing documents must remain genuine HTTP `404` responses.
- a fresh missing URL becomes a registered failed request.
- request identity persists across genuine retry navigations.
- Attempt count increments only when a matching one-shot SEND AGAIN intent reaches the custom 404 document; ordinary reloads/restores do not increment it.
- **DISCARD / PULL** records a physical refusal without inventing an attempt.
- refusal state persists on the request.
- Attempt 02 or two distinct unresolved addresses authorize retained aftercare.
- Typing three and five distinct unresolved addresses escalates the facility response without changing per-request attempts.
- the visitor can take or return the cup.
- Attempt 03+ displays unfinished refreshment regardless of prior taking; current cup custody determines personal effects on Home.
- selecting **HOME /** performs a real successful navigation.
- successful delivery clears the request and can release actual carried personal effects.
- older unresolved requests remain restorable without fabricating attempts.
- Back uses history only with a known same-origin referrer; otherwise it falls back to Home.
- routing remains functional without the optional animation module.
- reduced motion preserves the same product consequence without unnecessary travel.

## State boundary

Persistent request memory is browser-local. The product does not claim to be a cross-device or server-side archive.

Stored request records are validated defensively and remain compatible with legacy records that do not contain the newer optional refusal/refreshment fields.

## Visual boundary

The final build uses custom HTML/CSS-drawn interface art and system fonts.

No external application image, audio or web-font assets are required.

The design is intentionally procedural rather than decorative: the Haunted world is expressed through the room's rules and consequences.

## Final local engineering closure

Recorded product-release acceptance on 30 November 2026:

| Gate | Result |
| --- | --- |
| Unit tests | **21/21 PASS** |
| Production build | **PASS** |
| Chromium production-build suite | **69/69 PASS** |
| WebKit core acceptance | **28/28 PASS** |
| Git whitespace check | **PASS** |

The fresh production-build browser fixture uses `playwright.build.config.ts` and `scripts/serve-build.mjs`.

## Production verification performed / future regression checklist

The product release `4223618d38d4ccf0c5d8effeecacc042aaa130cd` was deployed to Netlify and independently rechecked on 30 November 2026. Root returned **200**; fresh shallow and nested missing documents both returned **404** with the custom page. The README's two example missing links also returned **404**.

The recorded live demo followed **404 → 404 → 404 → 200**, with no application runtime errors observed during capture. The production lifecycle, direct typed-address discovery, mobile/keyboard recovery and deployed asset fingerprints were verified for this product release.

The following checks were completed for the deployed product and remain the future regression checklist:

1. root document `200`;
2. fresh shallow missing document `404`;
3. fresh nested missing document `404`;
4. custom 404 document actually rendered for both misses;
5. fresh-tab Home/Back recovery;
6. Attempt 01 disposal refusal without fake attempt;
7. genuine Attempt 01 → 02 → 03 identity continuity;
8. aftercare/cup custody and unfinished return;
9. successful Home delivery and unresolved-register clearing;
10. keyboard/reduced-motion/mobile behavior;
11. no serious/critical accessibility regression;
12. deployed asset/document fingerprint matching the committed build.

## Repository documentation

- [README.md](README.md) — judge-facing product story and reproducibility.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — implementation/state model.
- [docs/VALIDATION.md](docs/VALIDATION.md) — test evidence, performance notes and limitations.
- [docs/DISCLOSURE.md](docs/DISCLOSURE.md) — AI disclosure and third-party credits.

## Freeze rule

Do not add another mechanic simply to chase a theoretical score.

Reopen product engineering only for:

- a real correctness defect;
- a competition-rule conflict;
- a serious accessibility/responsive regression;
- a production-only deployment failure;
- a confirmed defect that can be fixed surgically without adding a mechanic or redesign.

Otherwise, preserve the current interaction loop and improve only submission presentation.
