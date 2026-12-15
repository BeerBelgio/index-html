# INDEX HTML

**CREATIVE CODE FOR VISUAL SYSTEMS**  
An independently developed, source-available visual tool ecosystem by BeerBelgio: 20 original HTML generators and 42 OpenMosh-derived effects, a five-layer Playground and a browser-local Benchmark.

- **Website:** https://beerbelgio.github.io/index-html/
- **Playground:** https://beerbelgio.github.io/index-html/playground.html
- **Repository:** https://github.com/BeerBelgio/index-html
- **Current platform build:** `0.27.0` (Advanced FX Engine; INDEX Benchmark 0.4.2 remains unchanged). The generator contract v1.0 remains unchanged.
- **Benchmark:** https://beerbelgio.github.io/index-html/labs/benchmark/

## What INDEX is

INDEX is the canonical platform for its tools. Every tool is a self-contained HTML file, designed to run directly in a modern browser and offline without mandatory remote runtime dependencies. The collection originated in an audio/MIDI-reactive workflow and supports host integrations, including Sketch and INDEX-HTML Bridge, without making either host the defining architecture.

INDEX Playground is a five-layer browser environment for loading catalog or local HTML tools, adjusting controls, and experimenting with blend modes and FX. The optional BACKGROUND toggle adds an opaque solid base beneath all five creative layers, outside the layer count. It is off by default, can feed an FX in L1 and is not reset when a tool is cleared. Reload starts a fresh session; native BG performance overhead is not yet measured. On supported browsers, a shared WebGL2 compositor initializes when a compatible tool is loaded; existing generators keep their own isolated renderer. Local standalone HTML FX can use the provisional WebGL2 multipass/history path. WebGL2 FX layers can contain two serial effects (A then B), with independent controls, Dry/Wet and history. The five-layer rack stays unchanged; native INDEX imposes no Bridge parameter-bank limit. See [Dual FX](docs/labs/INDEX-DUAL-FX-001.md). The classic Canvas2D fallback remains available via `?renderer=canvas2d`. Layer selection uses a larger transparent target on each layer card without changing visibility, CLEAR or opacity controls. Local files stay in the browser; they are not uploaded to INDEX's servers. Only load HTML you trust.

## Editorial catalogue

The public homepage and tool pages use the owner-reviewed editorial layer in `data/editorial.json`, with stable tool IDs and exact creative revision bindings in `data/editorial-bindings.json`. The creative catalogue uses `data/tools.json` and `data/fx-afe-i2.json` (20 GEN + 42 FX); the original `data/tools.json` and `data/fx.json` are byte-pinned for Benchmark 0.4.2 (20 GEN + 38 FX). The editorial inventory v13 covers 62 tools and 424 controls. Intentional blank notes are not displayed. See [editorial maintenance and validation](labs/editorial-review/INTEGRATION.md). Changes to wording do not create a new creative tool version.

## Advanced FX Engine

Original-input access, bounded clocks, explicit HDR multipass targets, independent history chains and fixed Tracking analysis extend the provisional FX API. The five-layer BG and Dual FX model and generator contract v1.0 remain unchanged. See [engine contract and qualification boundary](docs/ADVANCED-FX-ENGINE.md) and [0.27.0 candidate notes](docs/releases/0.27.0.md). Motion Mask I2 retains its documented M5 reference-parity reservation. Native integration smoke passed 12/12 on Intel and M5; owner final UI and hosted candidate checks are separate gates.

## Tool contract

The canonical manifest is `window.INDEX_TOOL`, with `indexDraw(state, hostContext)` and `indexResize(width, height)` for generator tools. Each manifest declares `role`, `toolId`, `capabilities`, controls and defaults. See [INDEX Tool Contract](docs/INDEX-TOOL-CONTRACT.md).

All 20 generators also expose a Sketch-compatible *derived mirror* (`SKETCH_TOOL`, `sketchDraw`, `sketchResize`) inside the same HTML. INDEX provides backwards compatibility for legacy Sketch manifests; new development uses INDEX as the source of truth. The current 20 generators require either Canvas2D or WebGL1; host capabilities determine support. The Playground includes an experimental `fragment-webgl2` FX API for local multipass and per-instance GPU history ([provisional FX documentation](docs/labs/FX-WEBGL2-PROVISIONAL-API.md)); this FX contract is **not frozen**, is not proven numerically equivalent to Bridge, and supports the 38 original OpenMosh exports and four additional INDEX adaptations; compatibility with other OpenMosh versions, arbitrary FX or Bridge is not certified. Two-input compositors and direct audio-driven engines remain future work.

The tool's color `hostContext.colorOpacity` values range from 0 to 1 without consuming numeric parameter slots. The INDEX schema itself is not limited by the present 12-parameter/4-color Bridge UI.

## Get started

- Browse the site, open a tool page, or download an individual HTML from its catalog entry.
- Run HTML directly in a browser, or import generator files into Sketch.
- Load tools into [INDEX Playground](https://beerbelgio.github.io/index-html/playground.html) to test controls and combine up to five layers.
- Developers integrating a host should use the [INDEX Tool Contract](docs/INDEX-TOOL-CONTRACT.md) for manifests and rendering. Host communication transports remain integration-specific; no cross-host wire protocol is frozen yet.
- Tool paths, identifiers, categories and lineage are recorded in the frozen [`data/tools.json`](data/tools.json) and [`data/fx.json`](data/fx.json). Current public wording lives in [`data/editorial.json`](data/editorial.json). Parameters and defaults must be read from the HTML manifest.

## OpenMosh FX

38 standalone effects adapted and exported by [zivavu](https://github.com/zivavu) from [OpenMosh](https://github.com/zivavu/OpenMosh), plus four INDEX adaptations (Ink Fade, Motion Mask, Datamosh and Tracking), preserved under MIT with upstream notices. They have their own catalogue and can be previewed, downloaded individually and loaded into the Playground. Download All remains a generator-only bundle.

## INDEX Benchmark — 0.4.2 / Current Revision Only & Partial Import

<img src="labs/benchmark/wordmark.svg" alt="INDEX Benchmark" width="640">

The [benchmark](labs/benchmark/) consolidates the earlier local Global and Serial FX laboratories into a static browser-local interface. Single, Paired FX, Standard, Global and Serial FX modes require no account or result submission service. Experimental A/B requires a separate trusted local installation. The public website has no automatic contribution or dataset write path.

[Performance evidence and maintainer workflow](performance/README.md): 4,046 compact reference observations across seven reviewed runs from Intel and Apple M5, covering the 58 revisions in the frozen Benchmark reference scope. The 2,088 retained records are unchanged; the new live Global 8 s matrices contribute 978 Intel PASS observations (two failed generator loads excluded through explicit partial admission) and 980 M5 PASS observations. The default import remains strict. Original full diagnostics stay private; no automatic contribution or dataset write path. Cadence anomalies remain under investigation. Benchmark versioning is independent of the platform build.

## Project structure

- `<tool-slug>/`: canonical current HTML, optional older version files, and tool-specific `README.md`.
- `data/tools.json`: editorial catalog, file paths and stable tool identity metadata.
- `assets/`: site UI, scripts, styles, artwork and bundled fonts.
- `docs/THIRD_PARTY_NOTICES.md`: creative lineage and third-party credits.
- `data/fx.json`: independent editorial FX catalogue; technical parameters and shaders remain in the HTML exports.
- `openmosh-fx/`: effects exported from OpenMosh for the WebGL2 FX path (MIT, generated; see its `README.md`).
- `LICENSE.md`: repository-level licensing summary (kept at root for discoverability).
- `index.html`, `tool.html`, `about.html`, `playground.html`: public site pages.
- `docs/INDEX-TOOL-CONTRACT.md`: frozen generator runtime contract, creative development guidelines and FREEZE checklist.
- `CHANGELOG.md`: chronological release history.
- [`docs/ROADMAP.md`](docs/ROADMAP.md): current development priorities, research areas and open questions.
- `sitemap.xml`: public sitemap of the main INDEX pages and catalogue tools.
- `docs/RELEASE_POLICY.md`: versions, tags and promotion gates.
- `docs/KNOWN_ISSUES.md`: current reproducible limitations and workarounds.

## Development and compatibility

Version `0.21.0` aligned the browser catalog and tool pages with the INDEX-native manifest; the legacy adapter remains available for Sketch and existing host clients. Version `0.21.1` only consolidates documentation; no generator, Playground or site runtime code changed. The 20 generator algorithms and their creative parameter ranges have not been redesigned. Orbital Geometry's approved `Scale` default changes from 150 to 100.

The INDEX-native migration was based on successful user testing of 20 generators in Chrome, Sketch, Playground and Bridge on M5 and Intel machines. Those tests do not prove all hardware configurations or every standalone WebGL edge case. See [Known issues](docs/KNOWN_ISSUES.md) before relying on uniform GPU output. Do not confuse tests of Bridge 0.23.6 with approval of a future Bridge release; its Set recall defect remains tracked separately.

## Testing and compatibility limits

The WebGL2 compositor, local FX loader and history passed automated Chromium software-WebGL regression tests. The maintainer also confirmed five functional/visual checks on a native M5 on 2026-11-21 (desktop Tool header, layer selection, ON/OFF/CLEAR, opacity and generator/FX import). This targeted smoke test does not establish exhaustive native M5/Intel GPU parity, Safari/Firefox support or Bridge/OpenMosh FX compatibility. Known standalone issue [CF-001](docs/KNOWN_ISSUES.md) remains open. The twenty generator algorithms, manifests and creative defaults are unchanged in 0.22.0.

For 0.22.1, the final feature baseline passed 188/188 automated Chromium regression checks (PR #14, final head). On 2026-11-25 the maintainer confirmed live orientation and import feedback/UI testing after the relevant merges. The generator algorithms, manifests and creative defaults remain unchanged. Broad native GPU/browser parity and Bridge/OpenMosh FX compatibility are not certified.

For 0.25.0, the maintainer accepted the complete editorial inventory and reported all LIVE Background functional checks passed on Intel on 2026-12-10. M5 Background acceptance was not run and native BG overhead remains unmeasured; the prior M5 reference matrix is separate evidence. See [0.25.0 qualification and release notes](docs/releases/0.25.0.md). PRs #23/#24 added Dual FX and corrected its full-width rack and independent Wet controls; owner confirmed the targeted LIVE recheck on 2026-12-10. No new native performance or Bridge compatibility claim. No tool or contract version change.

For 0.23.0, PRs #16–19 preserve original OpenMosh ancestry and the 20 generator modules. The consolidated Benchmark passed 92/92 CI checks (72 Node contract/data/UI checks and 20 real Chromium checks); the accepted Intel/M5 acquisitions are separate evidence. No new native matrix or A/B performance claim. Broad browser/GPU parity and Bridge FX compatibility remain unverified; CF-001 remains open. See [integration gate](https://github.com/BeerBelgio/index-html/actions/runs/46639400224).

Platform build metadata is carried by the public page `index-html-build` meta tag and used by Download All. The pinned generator catalogue retains `project.releaseBuild` 0.26.0 for historical acquisition identity; Download All uses the current page build 0.27.0. Historical acquisition provenance remains immutable; current catalogue and module hashes are bound by the separate acquisition manifest.

## License and provenance

All tool source and third-party lineage notices are in [LICENSE.md](LICENSE.md) and [THIRD_PARTY_NOTICES.md](docs/THIRD_PARTY_NOTICES.md). The project's original code is shared under PolyForm Noncommercial 1.0.0 as described in the license file. Source-available does not mean unrestricted commercial reuse.

BeerBelgio © 2026 · **Fun is a serious thing.**
