# INDEX-BG-001 — Optional solid background

**Date:** 2026-12-02  
**State:** OWNER APPROVED DIRECTION / B0 EXPLORATION  
**Baseline:** INDEX HTML 0.23.0 FINAL, tag and main `84a4f98e7d17ece7f05633d69984bac21523f828`  
**Candidate platform target:** 0.25.0 (subject to normal promotion).  
**Benchmark:** 0.4.0 FINAL, historical reference dataset unchanged.

## 1. Scope and authority

The owner approves a compositor-owned, opaque solid BG below all five creative layers, controlled by an independent toggle and a colour picker shown when enabled. OFF is the backward-compatible default. BG is not a sixth user slot, tool, manifest, generator, FX, parameter bank or catalogue entry. Shared semantic intent with BRIDGE-BG-001; separate implementation, no Bridge changes here.

Proposed initial colour #000000 (owner review at UI gate); preserve last selected colour when OFF. No alpha slider, gradients, images, randomization, direct audio/MIDI, network, automatic persistence, or export feature expansion. Use accessible native colour picker consistent with existing controls; above the five-card rack, not in it. Keep keyboard focus, mobile layouts and tool selection unchanged.

The BG belongs to actual composite pixels, not CSS. Normal/add/multiply/screen and FX must see it. BG-only preview visible immediately, even when no tools are loaded; no clock/animation needed for a static BG alone. CLEAR/RESET L1, all layers empty, tool replacement, visibility, parameter reset and RESET HISTORY must not change BG. Preserve colour on toggle; no automatic history reset or extra committed frame on colour change while paused. Existing first valid input seeding remains allowed. If BG is removed and no lower source exists, existing FX suspend; re-enable resumes with delta zero and retains history unless existing explicit reset/resize/context-loss semantics apply. Wet=0 keeps history advancement during PLAY with valid lower input. Discrete and generator controls unchanged.

## 2. B0 — code reconnaissance (confirmed by read-only review)

- `playground.js`: five entries in layers; independent editor and renderLayerRack; paint clears Canvas2D then draws layers. visibleReady/placeholder currently inspect only loaded layers; first import starts clock; last CLEAR stops it. Need distinguish renderable BG-only from creative animation readiness. PAUSE edits need repaint without incrementing gpuFrameId. BG must survive fallback and resize.
- `playground-webgl2-lab.js`: render clears pair[0] transparent, uses wrote=false, uploads generator source into one reusable texture, blends via ping-pong, requires wrote for FX, advances history only on distinct running frameId. A constant first input sets wrote=true without extra texture allocation. Native GLSL still sees the lower composite, same UV and alpha contract.
- Direct clear: initialize FBO colour and wrote from enabled BG. Lowest extra rendering cost, but changes exact renderer bytes, invalidates the historical runtime verify and future owner import runtime identity unless deliberately isolated. Do not edit historical pin.
- Conservative alternative: internal 1×1 opaque ImageBitmap (or tested TexImageSource), prepend a transient descriptor to the render input only. Same existing upload texture, one extra full-screen composition pass. No alteration to five slot state, FX instance IDs, host controls or pinned renderer. Colour uniform so bitmap vertical orientation immaterial. Cache the source, replace only on colour change; close old bitmaps, guard async stale results, dispose on unload. If OFF, pass original layers directly. Canvas2D uses fillRect with explicit source-over/alpha=1, not a synthetic tool.
- B0 isolated fixture qualifies semantics using the actual unchanged engine. It does not qualify UI, native speed, final implementation or Bridge.

## 3. Benchmark boundary and implementation options

Historical renderer `assets/js/playground-webgl2-lab.js`: Git blob `3edcc93f78e53837e5ce70d62fd47ffd24b666f6`, SHA-256 `b76950573e1261f9f4e49d169eb47a2a30b6c737b7e14cc2f095155509786258`. Global/Serial/Classic+/A/B pages load this same path. `runtime.verify()` checks exact hash; owner importer compares compositor/scheduler/source-adapter/fixture/serial-core runtime identity. Do not repin old measurements.

Historical A/B staging also pins `playground.html`, `assets/js/playground.js`, `assets/css/playground.css`, old tests and workflow. Release 0.23.0 already uses narrowly verified inverse presentation deltas. Prefer additive isolated BG module and CSS with minimal explicit reversible host integration, or versioned live host entrypoints with separately identified hashes. Choose explicit allowlist with exact reviewed hashes or exact reversible edits; no broad exclude or arbitrary bypass. Verify clean checkout, staging, trusted variant, unchanged dataset and current reference/serial/global pins. Keep history and release branch references; no replacing baseline files with generated approximations.

If conservative source is correct and acceptable on both machines, keep renderer byte-for-byte; no fork of acquisition kernel. If expensive or unreliable, propose a versioned live renderer with a minimal clear/wrote change, preserve old file at original path for acquisition, use independent live version and a deliberate provenance separation. Any new benchmark cohort or protocol is separate authorization; no rewrite or pooling of historical evidence.

Dataset SHA-256 `f405f79715586f901cc4904ffbffae080c69a00859a8ae5b8f9ab07082c4dfb1`, 2308 accepted records. No new acquisition campaign. Reference classifications remain labelled against the historical runtime, never assumed for new BG-on cases.

## 4. Gate sequence

| Gate | Objective | Evidence / stop |
|---|---|---|
| B0 | Read-only architecture + isolated real Chromium software oracle | BG OFF/ON, true pixels, alpha, blends, all five slots, FX L1, history wet=0, pause/repaint, toggle and no-input suspension; no production changes. STOP review. |
| B1 | Targeted native feasibility & choose architecture | Intel UHD630 and M5, 720p/FHD 30/60, dry and one lightweight FX, fixed frame/source/viewport, paired OFF/ON with identical scene except BG, record actual GPU/JS pipeline timings and texture estimate; optional direct-clear prototype only if needed. Agree budget from observed data, not invented threshold. No full matrices. |
| B2 | Implement product candidate (separate GO) | Independent BG state, accessible UI, fallback, correct placeholders, L1 FX, preservation of old layer selection/import/clear/reset/history; rollback instructions. |
| B3 | Regression & staging acceptance | Existing relevant WebGL2/Canvas2D regression, pixel oracle, BG ON/OFF, alpha/blends, 5 slots, loss/restore, repeated changes and resize, stopped edits, non-destructive import, responsive layout; run short existing Benchmark CI and isolated staging against candidate. Dataset/renderer and old pins verified. Native visual review Intel/M5. |
| B4 | Owner review and release promotion | Release policy, docs, version, deployment HTTPS, owner-controlled merge/tag; DES/Bridge handoff only after acceptance. |

B0 is deliberately isolated from product. Existing baseline tests and reference evidence remain valid only within their documented scope. No new release or freeze of provisional FX API.

## 5. B0 fixture invocation

From a clean checkout of the study branch, serve locally using `python3 -m http.server 8779 --bind 127.0.0.1`, open `/tests/index-bg-exploration.html` in Chromium; or run existing Node 22+ CDP runner:

```sh
node tests/run-browser-smoke.mjs http://127.0.0.1:8779/tests/index-bg-exploration.html /tmp/index-bg-result.html chromium
```

The test owns only synthetic in-memory sources/FX and does not import owner measurements. Use CI logs as evidence; software renderer is not native GPU performance evidence.

## 6. Explicit exclusions

No production Playground, catalogue, acquisition kernels, pin files, data, Bridge, DES relay, licence, release tag or main writes during B0. No automatic merge. The study PR stays draft at review. Historical documents remain historical; report actual evidence and uncertainty.


## 7. B0 receipt and B1 native pilot — 2026-12-02

B0 exact head `fa8f77e21f6f3a6b9e58eaa15c5b00765b8bf107`: [25/25 PASS](https://github.com/BeerBelgio/index-html/actions/runs/46850515007). Frozen renderer and dataset SHA checks passed. Constant 1×1 source is functionally viable with unchanged compositor; no native overhead conclusion yet. Owner GO to continue with B1.

B1 pilot: `labs/bg-study/`, loopback only. No production UI or full acquisition. Static semitransparent deterministic source, exact Mirror v1.0 shader (SHA-256 `9a9b81f53cdc3bdf9f598f2e09ecd5386b2a91fafa72ae851bcd55bc444391de`), dry and Mirror scenes. 1280×720 and 1920×1080 at 30/60 target slots, OFF/ON/ON/OFF per scene, 8 warmups and 3 measured seconds per window, 32 windows per machine. Same renderer/fixture state across adjacent pairs, one unchanged upload texture; no generated source work timed. CPU submission wall time and asynchronous GPU composite p95 are distinct, not source/full pipeline or display FPS. Check actual renderer (software backends rejected), query coverage/disjoint, cadence, consistency across order, cleanup and texture estimate. GPU timing unavailable is unknown, never zero. Stop on hidden tab, partial export retained. CI smoke is deliberately a separate mode (4 windows, 320×180, 400ms), not native evidence. No automatic selection of architecture. Review both native JSON exports and SHA-256 manifests before B2; if cost inconclusive, repeat only affected configuration or propose direct-clear study.

## 8. B2/B3 product candidate — 2026-12-10

Owner chose the simplified path: defer the paired native B1 performance pilot, proceed with conservative BG, qualify software functionality and historical Benchmark integrity before manual merge, and perform one live owner acceptance on Intel/M5. Native overhead remains UNMEASURED; the B1 lab remains local-only for later targeted investigation if needed. No performance threshold or new classification is implied.

Implementation: BACKGROUND toggle above five creative slots, OFF and black on reload, collapsible native colour selector with hex readout. Independent session-only state; tool clear/reset/replacement/visibility/history reset never mutate it. BG-only paints real Canvas2D pixels without starting the animation clock or initializing GPU. When GPU already exists, prepend a transient internal descriptor with one cached opaque 1×1 canvas to the compositor input (not a user slot or manifest). Opaque constant colour makes bitmap orientation immaterial. Same existing texture object, one extra full-screen composition pass when enabled; Canvas2D fallback also fills the real lower composite. No new GPU renderer or acquisition changes. OFF returns original layer array. Native colour edits reuse the tiny source synchronously, avoiding asynchronous bitmap races. Paused edits do not increment the creative frame ID; BG-only and hidden-layer edits paint immediately; running edits update on the next creative paint. The existing FX suspension, history and context loss policies continue to apply; paused BG repaints on context restoration.

Historical staging validates exact inverse substitutions in playground.html and playground.js against the unchanged pins (the former also reverses prior navigation and build metadata). Additive JS/CSS modules, no modified pinned renderer, no repinning or rewritten dataset. Keep editorial overlay and creative HTMLs unchanged.

B3 hosted qualification: B0 pixel oracle, B1 software smoke, actual product UI/pixel tests (including fallback and context restoration), existing import, FX/history and orientation regressions, and the 102-check Benchmark gate with trusted A/B staging. The owner will test the published Playground in one pass after manual merge; check BG-only/default, colour recall, five layers, transparent generator/blend, L1 FX and history, pause/play, clear/reset, fallback and rough FPS/CPU behaviour. This is functional live acceptance, not a paired native GPU performance qualification. No automatic release; platform build 0.23.0 with Unreleased changelog until cumulative release approval (original 0.24.0 candidate, superseded by 0.25.0).

Rollback: revert B2/B3 production commit(s) via a reviewed PR; retain phase A/B editorial merge and the prior tag. No destructive reset or dataset regeneration.

## 9. LIVE acceptance and release consolidation — 2026-12-10

**B2/B3 CLOSED / OWNER ACCEPTED — Intel functional scope.** PR #21 merged at `cb22ad32f9013825901767d5aabe55b443d57834`, exact candidate tree `f0129e7eb7bb9b6781bc522732ea15d6a8e50cea`; [Pages deployment](https://github.com/BeerBelgio/index-html/actions/runs/48595989366) SUCCESS. Owner reports all nine requested LIVE functional checks passed on Intel. This is a maintainer attestation, not a new instrumented trace. M5 expected compatible by owner, not tested for BG; no M5 BG PASS is claimed. Native paired B1 is deferred, cost unmeasured. Historical reference classifications remain scoped to the pinned runtime and existing evidence. Earlier spontaneous software WebGL context losses during FX import remain unexplained; the final hosted gate qualified independent L1 history and explicit loss/restore, and the owner reports no failures in the Intel LIVE checklist. See [0.25.0 release record](../releases/0.25.0.md) for promotion boundary. No automatic release or tag.
