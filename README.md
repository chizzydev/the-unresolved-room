# The Unresolved Room

> **Nothing unresolved disappears.**

**A haunted 404 where your broken URL becomes room property.**

Built for the **haX.baby 404 Hackathon** · World: **Haunted**

**[Live site](https://the-unresolved-room.netlify.app/)** ·
**[56-second walkthrough](https://youtu.be/E-OyjvQioZY)** ·
**[Break it on purpose](https://the-unresolved-room.netlify.app/this-request-does-not-exist)** ·
**[Try a nested miss](https://the-unresolved-room.netlify.app/archive/door/that/is/not/here)**

<p align="center">
  <img src="docs/images/hero-desktop.png" alt="The Unresolved Room showing a registered failed request on the custom 404 page" width="100%">
</p>

Most 404 pages tell you something is gone.

**The Unresolved Room refuses to let it disappear.**

A missing URL becomes a registered physical request with an identity, an attempt count and a place in the room. Try to discard it and the machinery resists. Retry the same broken address and the same request comes back. Stay lost long enough and the facility begins taking care of you. Finally route the request somewhere valid and the room releases what it was holding.

The page is strange because its rules are real: the retries are real navigations, the missing documents are real HTTP `404`s, and successful recovery is a real `200`.

---

## Judge it in 30 seconds

| Step | Do this | What the room proves |
| --- | --- | --- |
| **1 · Get lost** | Open any URL on the live host that does not exist. | The custom experience is the actual `404` document and displays the failed address (very long addresses are abbreviated). |
| **2 · Try to throw it away** | Pull **DISCARD / PULL →**. | The carrier resists, returns to its cradle and records **DISPOSAL DENIED**. No fake network attempt is created. |
| **3 · Send the same failure again** | Leave **THIS ADDRESS** selected and press **SEND AGAIN**. | The browser performs another real navigation to the same missing URL. The same request returns as **Attempt 02**. |
| **4 · Accept the room's hospitality** | Take the authorized refreshment, then send the same address again. | The same request returns as **Attempt 03** with **UNFINISHED REFRESHMENT RETURNED**. Take the cup again if you want to carry it Home. |
| **5 · Resolve it** | Select **HOME /** and press **SEND AGAIN**. | A real successful navigation reaches `/`, clears the request from the unresolved register and produces a delivery receipt. |

If you carried the unfinished cup out with you, the successful receipt records:

> **PERSONAL EFFECTS RELEASED / ONE UNFINISHED CUP**

That is the whole product theorem:

```text
real 404
   ↓
registered failed request
   ↓
DISCARD / PULL
   ↓
DISPOSAL DENIED — no invented attempt
   ↓
SEND AGAIN to the same missing URL
   ↓
real 404 · same identity · Attempt 02
   ↓
REFRESHMENT AUTHORIZED
   ↓
take cup + retry
   ↓
real 404 · same identity · Attempt 03
   ↓
UNFINISHED REFRESHMENT RETURNED
   ↓
route HOME /
   ↓
real 200 · REQUEST DELIVERED
```

---

## Prefer typing different wrong URLs? The room notices.

The room also reacts when you explore by typing unrelated missing addresses. You can discover aftercare without pressing **SEND AGAIN** first.

| Distinct addresses still unresolved in this browser | The room's response |
| --- | --- |
| **2** | **Different address. Same room.** Refreshment is authorized. |
| **3–4** | **Changing the address did not release the others.** Refreshment is still waiting. |
| **5+** | **Extended stay recorded.** The room has found a guest. |

The response appears in the request receipt above the recovery controls, with the aftercare shelf below. Every new address still has its own identity and **Attempt 01**. Reloading or restoring it adds no invented request or attempt; successful delivery removes that request from the register.

<p align="center">
  <img src="docs/images/typed-discovery.png" alt="Five distinct missing addresses retained at Attempt 01, with the facility register and extended-stay aftercare response" width="100%">
</p>

---

## The first surprise happens before the second request

The room does not make you wait for an Easter egg.

On Attempt 01, the failed request already exposes a physical disposal release. Pulling it moves the **actual request carrier** against a retaining strap. The room refuses the disposal, springs the carrier back into place, and keeps a persistent refusal receipt.

<p align="center">
  <img src="docs/images/discard-resistance.png" alt="The failed request being physically pulled against the room's retention mechanism" width="100%">
</p>

The important detail is what **doesn't** happen: the attempt counter does not change. A physical refusal is not passed off as a network event.

---

## The room remembers more than the URL

Explicit retries retain the same request identity in validated browser-local state. Ordinary reloads and historical restores preserve the existing attempt; only a matching one-shot SEND AGAIN replay advances it.

The room can remember:

- the unresolved request identity;
- the failed navigation target;
- the genuine failed-attempt count;
- whether disposal was refused;
- older unresolved requests that can be restored;
- whether a refreshment is on the shelf, held by the visitor, or returned unfinished.

On Attempt 02—or once two distinct addresses remain unresolved—the room authorizes refreshment without covering the recovery controls.

<p align="center">
  <img src="docs/images/aftercare-authorized.png" alt="Attempt 02 with the retained aftercare shelf and refreshment controls" width="100%">
</p>

At Attempt 03 and later, the shelf always displays the returned-refreshment state, even if you skipped taking the cup. Taking it is optional and affects custody and the Home receipt:

> **UNFINISHED REFRESHMENT RETURNED.**

<table>
  <tr>
    <td width="56%">
      <img src="docs/images/mobile-aftercare.png" alt="Mobile view showing the unresolved request and returned refreshment" width="100%">
    </td>
    <td valign="top">
      <strong>Same product on mobile.</strong><br><br>
      The operative request remains usable at narrow widths. Aftercare and retained history may extend the page vertically, but they do not replace the recovery controls or widen the viewport.
    </td>
  </tr>
</table>

---

## Resolution is a real navigation, not a fake success screen

Choose **HOME /** and send the request again.

The browser navigates to the real root document, the unresolved request is cleared, and the Home page confirms delivery from the actual resolved state.

<p align="center">
  <img src="docs/images/delivery-receipt.png" alt="Successful Home delivery receipt after resolving a failed request" width="100%">
</p>

The delivery receipt cannot invent an untaken cup. Personal effects appear only when the visitor actually carried one out.

---

## Why this is not a themed error page

The Haunted world is implemented as **product behavior**, not Halloween decoration.

| Fictional rule | Real implementation consequence |
| --- | --- |
| Nothing unresolved disappears. | Valid failed requests persist locally until resolved, subject to browser storage availability and clearing. |
| The room will not discard unresolved property. | The disposal interaction records a refusal without incrementing the HTTP attempt count. |
| The same item can return. | Replaying the same missing URL performs a real navigation and preserves request identity. |
| The room has procedures for people who stay lost. | Attempt 02 or two retained addresses authorize aftercare; continued address exploration changes its response. |
| Unfinished things come back too. | Attempt 03+ displays unfinished refreshment; taking the cup controls its actual custody. |
| The room eventually releases resolved property. | Successful navigation clears the request and can release actual carried personal effects. |

No ghosts. No graveyard. No jump scare. No fake glitch layer.

The haunting is procedural: **an abandoned facility is still obeying its rules perfectly.**

---

## Real `404` containment

The repository intentionally has **no SPA catch-all rewrite**.

Netlify serves the built `404.html` as the native unmatched-route document.

Expected production behavior:

```text
/                                      → HTTP 200
/this-request-does-not-exist           → HTTP 404
/archive/door/that/is/not/here         → HTTP 404
```

Verify it yourself:

```bash
curl -I https://the-unresolved-room.netlify.app/
curl -I https://the-unresolved-room.netlify.app/this-request-does-not-exist
curl -I https://the-unresolved-room.netlify.app/archive/door/that/is/not/here
```

The first document must return `200`. Both missing documents must return `404`.

The URL shown on the request carrier comes from the browser location that failed. Display text is abbreviated above 1,200 characters; historical restore targets above 4,096 characters are not saved. The original target still determines request identity.

---

## Architecture

```text
                 arbitrary missing URL
                         │
                         ▼
                  native 404.html
                         │
              validate / restore state
                         │
                         ▼
               REGISTERED REQUEST
                 id + target + attempt
                         │
        ┌────────────────┼───────────────────────┐
        │                │                       │
        ▼                ▼                       ▼
  DISCARD / PULL    SEND AGAIN              RESTORE OLD
        │           same address               request
        │                │
        │                ▼
        │          real navigation
        │                │
        │           HTTP 404 again
        │                │
        │                ▼
        │        same id · attempt + 1
        │                │
        │       Attempt 02 / Attempt 03
        │                │
        │         aftercare / cup state
        │                │
        └──────────────┬─┘
                       │
                 choose HOME /
                       │
                       ▼
                 real navigation
                       │
                    HTTP 200
                       │
                       ▼
                REQUEST DELIVERED
```

Core state lives in small TypeScript domain modules. Motion is progressive enhancement rather than the source of truth.

For the deeper implementation map, see **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**.

---

## Accessibility and resilience

The deployed submission build keeps the same recovery model across pointer, keyboard and reduced-motion use.

Implemented and tested behavior includes:

- native labeled destination controls;
- visible keyboard focus;
- keyboard-only completion of the recovery flow;
- keyboard-equivalent disposal/refusal interaction;
- useful fresh-tab **Back** fallback instead of `about:blank`;
- focus handling for the scrollable failed URL;
- live/status messaging for important state transitions;
- improved supporting-text contrast and sizing;
- `prefers-reduced-motion` handling;
- recovery when the optional motion module is unavailable;
- mobile containment at **390px** and **360px**;
- automated axe checks for serious/critical issues.

Automated semantics and keyboard checks are not presented as a physical screen-reader certification. See **[docs/VALIDATION.md](docs/VALIDATION.md)** for the evidence and remaining boundaries.

---

## Performance profile

The product deliberately avoids heavy media:

- no external image assets in the application;
- no audio assets;
- no web-font download;
- no remote content dependency in application code (hosting-provider additions are outside that claim);
- CSS-drawn physical objects;
- system font stacks.

In the product-release local production-build lab, the application payload was approximately **32.9 KB gzip** for the custom 404 HTML plus its compiled JS/CSS assets (about **29.7 KB** for JS/CSS alone). A throttled 390px mobile sample at 1.6 Mbps / 150 ms latency / 4× CPU slowdown observed FCP/LCP around one second. Those are local lab samples, not production field metrics.

---

## Run locally

### Requirements

- Node.js **24.13.0** and npm were used for release verification.
- Vite requires Node `^20.19.0 || >=22.12.0`; use the tested Node 24 release for reproducibility.

### Install

```bash
npm ci
```

### Development

```bash
npm run dev
```

Open `/404.html` for visual development. Vite development fallback is not proof of missing-route status. Use the production-build fixture below for local HTTP acceptance, then verify Netlify separately.

### Production build

```bash
npm run build
```

The build verifier requires both production documents and their compiled assets. It rejects an empty/incomplete custom 404.

---

## Verification

### Unit suite

```bash
npm test
```

Product-release verification: **21/21 passed**.

### Chromium against a fresh production build

```bash
npx playwright install chromium
npx playwright test --config=playwright.build.config.ts
```

Product-release verification: **69/69 passed**.

### Core WebKit acceptance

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

Product-release verification: **28/28 passed**.

The test suite covers request continuity, real recovery, disposal resistance, retained refusal, cup custody, unfinished return, historical restoration, keyboard flow, reduced motion, mobile containment, animation failure, fresh-tab recovery and accessibility checks.

Full verification notes and limitations: **[docs/VALIDATION.md](docs/VALIDATION.md)**.

---

## Repository map

```text
404.html
index.html

src/
  404.ts
  main.ts
  domain/
    document-lifecycle.ts
    request-model.ts
    request-store.ts
    room-exposure.ts
  motion/
    motion-system.ts
    retention-control.ts
    routing-control.ts
  styles/
    404.css
    aftercare.css
    home.css
    motion.css
    retention.css

scripts/
  serve-build.mjs
  verify-build.mjs

tests/
  unit/
  e2e/

docs/
  ARCHITECTURE.md
  VALIDATION.md
  DISCLOSURE.md
  images/
```

---

## Walkthrough

The [final YouTube walkthrough](https://youtu.be/E-OyjvQioZY) is approximately **56 seconds**, within the hackathon's [optional 60-second screen-recording length](https://www.hax.baby/hack404). It uses real footage of the deployed product, with captions and framing for readability.

**ElevenLabs** narration and word-level caption timing are editorial/demo-only. The submitted application remains intentionally silent, with no ElevenLabs runtime integration or audio asset. See [disclosure and demo-production credits](docs/DISCLOSURE.md).

---

## AI disclosure and credits

This project was built with disclosed AI assistance.

**OpenAI ChatGPT** assisted with competition-brief analysis, concept and interaction design, architecture/implementation work, debugging/test design, deployment verification, adversarial review, and final documentation/submission preparation.

**OpenAI Codex** first audited the frozen baseline, then implemented and reviewed the final refinement, documentation and release. The later review is a self-review of assisted work, not a blinded independent jury assessment.

The builder directed the work, chose which changes to accept, reviewed the evidence and authorized publication. Codex executed the final automated checks and release commands under that direction.

Runtime and verification tooling includes **Anime.js, Vite, TypeScript, Vitest, Playwright, axe-core and Netlify**.

The application uses custom HTML/CSS-drawn visual elements, system fonts, no external image assets, and no audio assets.

Full disclosure and credits: **[docs/DISCLOSURE.md](docs/DISCLOSURE.md)**.

---

## Build scope

The experience was built during the haX.baby 404 Hackathon sprint.

The repository intentionally keeps the product small: one failed-request model, one strange institutional rule, real browser navigation, and enough persistence for the rule to have consequences.

The final design boundary is deliberate:

> **I tried to throw away my broken URL. The room physically refused, gave me a drink, returned the unfinished cup, and finally released both when I sent the request somewhere valid.**

That is the page.
