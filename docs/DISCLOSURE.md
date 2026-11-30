# AI Disclosure and Credits

The Unresolved Room was built with disclosed AI assistance during the haX.baby 404 Hackathon.

This document separates **what the tools assisted with** from **who controlled the final product decisions**.

## AI tools used

### OpenAI ChatGPT

ChatGPT assisted with:

- interpreting and checking the competition brief;
- concept generation and adversarial concept selection;
- interaction and state-model design;
- architecture and implementation assistance;
- test design;
- debugging;
- accessibility/responsive review;
- production verification planning;
- independent-review preparation;
- final repository documentation and submission preparation.

### OpenAI Codex

Codex assisted with:

- an independent rubric-based audit of the frozen production build;
- adversarial engineering review;
- implementation and refinement of the submitted product;
- regression-test development;
- production-build browser-fixture development;
- Chromium and WebKit validation;
- final repository review and release verification.

### ElevenLabs

ElevenLabs was used only to produce the optional [submission walkthrough](https://youtu.be/E-OyjvQioZY):

- **Sam — crisp British narration** voice;
- **`eleven_v4`** for narration generation;
- **ElevenLabs Scribe** for word-level timing used to prepare captions.

The generated narration is editorial material for the demo video. **The submitted application itself remains intentionally silent** and contains no ElevenLabs runtime integration or audio asset.

## Demo production

Codex captured the real deployed application through **Playwright/Chromium**. **FFmpeg** assembled the walkthrough, captions and framing. All product imagery in the walkthrough is captured from the real deployed application. No AI-generated product footage, stock video or stock music is used.

The walkthrough is an edited live recording: cuts, close-ups, native-frame holds and recorded-pointer annotations support readability. The demo's narration is separate from the application runtime.

## Human direction and review

The builder:

- selected the final concept and world;
- directed the work and supplied the constraints;
- directed and reviewed verification, with Codex executing the final checks and release commands;
- reviewed screenshots and interaction behavior;
- accepted or rejected proposed changes;
- controlled final integration, repository publication and submission.

AI output was not treated as evidence merely because an AI produced it. Product claims were checked against source, browser behavior, tests or deployed HTTP behavior as appropriate.

## Runtime and build credits

| Tool | Role |
| --- | --- |
| **Anime.js 4.5.0** | Progressive physical motion and interaction enhancement. |
| **Vite 8.4.0** | Development/build tooling. |
| **TypeScript 7.0.2** | Application language/tooling. |
| **Vitest 5.1.2** | Unit testing. |
| **Playwright 1.65.1** | Browser acceptance and cross-browser testing. |
| **@axe-core/playwright 4.14.1** | Automated accessibility checks inside browser tests. |
| **Netlify** | Public hosting and native unmatched-route 404 serving. |

Exact dependency declarations live in `package.json` / `package-lock.json`.

## Visual, font and audio provenance

The submitted application uses:

- custom HTML/CSS layout and CSS-drawn physical elements created for this hackathon;
- system font stacks;
- no external application image assets;
- no stock illustration package;
- no external audio assets;
- no web-font package.

The application is intentionally silent.

## Screenshot provenance

Images under `docs/images/` are captures of local production builds showing the deployed final interface.

They are documentation evidence, not runtime application assets.

Regenerate these captures only if a future product change materially alters the pictured states.

## Disclosure boundary

The initial frozen-baseline audit preceded Codex implementation. Later review and release verification are self-review of AI-assisted work, not a blinded independent jury assessment. Tool output alone is not proof; the release evidence consists of source inspection, test results and observed HTTP/browser behavior.

The ChatGPT role list records the supplied project history; it is not a claim that every earlier conversation was independently reconstructed.

Update both this repository disclosure and the final submission disclosure if any additional AI tool or third-party asset is introduced, including in a future walkthrough revision. The two disclosures must agree.
