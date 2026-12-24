# INDEX HTML

**CREATIVE CODE FOR VISUAL SYSTEMS**

A collection of browser-based tools for creating, transforming and combining visuals. Explore individual generators, experiment with effects, or build a composition in the Playground. Each tool is designed to work as a self-contained HTML file, without a mandatory remote runtime. Yes, there's a Benchmark to help you test your code, too.

[Explore INDEX](https://beerbelgio.github.io/index-html/) · [Playground](https://beerbelgio.github.io/index-html/playground.html) · [Benchmark](https://beerbelgio.github.io/index-html/labs/benchmark/)

## Start creating

1. Open a tool in the catalogue and adjust its controls.
2. Download its HTML file to use it offline in a compatible browser.
3. Open the Playground to combine up to five creative layers, with blend modes, effects and an optional solid background.

Platform build **0.27.0 — Advanced FX Engine (FINAL)** offers 20 original generators and 42 OpenMosh-derived effects: 38 original exports and four additional INDEX adaptations. INDEX Benchmark remains at **0.4.2**, with a separately frozen reference scope of 20 generators and 38 effects. Download All is a generator-only bundle; effects can be downloaded individually. Local files stay in the browser. Only load HTML you trust.

## Playground and Benchmark

The Playground lets you compose visuals from independent tools. Compatible WebGL2 layers support two effects in sequence, with independent controls, Dry/Wet and history. The optional background sits behind the five layers, not inside the layer count.

<img src="labs/benchmark/wordmark.svg" alt="INDEX Benchmark" width="640">

INDEX Benchmark measures how tools behave on a particular browser and computer. Its public modes run locally without an account or automatic dataset submission. Experimental A/B comparisons require a separate trusted local setup. [Performance evidence](performance/README.md).

## Compatibility and status

INDEX is the reference platform for its tools. Bridge is a separate host integration, not the defining architecture. Compatibility depends on the renderer and host. The catalogue and Playground are available on the website. The existing derived Sketch compatibility mirror remains present; retiring it is a separate task, not part of this documentation update.

<details>
<summary>Technical information</summary>

### Tool contracts and renderer

The canonical generator API uses window.INDEX_TOOL, indexDraw(state, hostContext) and indexResize(width, height). The manifest declares role, tool ID, capabilities, controls and defaults. Legacy Sketch compatibility is not a target for future INDEX development. The 20 generator modules use Canvas2D or WebGL1; the shared compositor uses WebGL2 for compatible tools, with ?renderer=canvas2d as a classic fallback. Each generator retains its own renderer. [Tool contract](docs/INDEX-TOOL-CONTRACT.md). Host transports are integration-specific. hostContext.colorOpacity is in the range 0–1 and does not occupy numeric slots. The INDEX schema is not limited by Bridge's present parameter bank.

The provisional fragment-webgl2 FX API supports local multipass and per-instance history. It is not a frozen contract or a certificate of Bridge numerical equivalence. Two serial effects use A then B. [FX API](docs/labs/FX-WEBGL2-PROVISIONAL-API.md) · [Dual FX](docs/labs/INDEX-DUAL-FX-001.md). Direct audio-driven engines and two-input compositors are separate development directions. Background starts off, can feed L1, survives clearing a tool, and resets on reload; its native overhead was not measured at the 0.25.0 checkpoint.

### Advanced FX Engine

Original-input access, bounded clocks, explicit HDR multipass targets, independent history chains and fixed Tracking analysis extend the provisional FX API. The five-layer BG and Dual FX model and generator contract v1.0 remain unchanged. See [engine contract and qualification boundary](docs/ADVANCED-FX-ENGINE.md) and [0.27.0 release notes](docs/releases/0.27.0.md). Motion Mask I2 retains its documented M5 reference-parity reservation. Native integration smoke passed 12/12 on Intel and M5; owner final UI and hosted candidate checks are separate gates.

### Catalogue and project layout

- The [public loader](assets/js/index-catalogues-afe-i2.js) combines 20 generators and 42 FX. It selects Cellular Field v1.6 for the site, Playground and Download All. The editorial text is unchanged. The benchmark still measures v1.5. `data/tools.json` and `data/fx.json` remain byte-pinned for Benchmark 0.4.2 (20 GEN + 38 FX). Read control defaults from the HTML manifest.
- data/editorial.json, data/editorial-bindings.json: wording bound to creative revisions (editorial inventory v13: 62 tools, 424 controls). Intentional blank notes are not displayed. Editorial changes do not create new tool versions. [Maintenance](labs/editorial-review/INTEGRATION.md).
- Tool directories and openmosh-fx/: standalone generator and adapted FX exports; see [FX credits](openmosh-fx/README.md).
- assets/, index.html, tool.html, playground.html, about.html: site assets and public interface. sitemap.xml: catalogue discovery.
- labs/benchmark/, performance/: benchmarking and evidence. A/B imports are owner-operated and offline.
- [Roadmap](docs/ROADMAP.md), [Release policy](docs/RELEASE_POLICY.md), [Known issues](docs/KNOWN_ISSUES.md).

### Evidence and versions

Platform build metadata and the historical catalogue snapshot are distinct: Download All uses the current page build 0.27.0; the pinned generator catalogue retains project.releaseBuild 0.26.0 for acquisition identity. The generator contract v1.0 is unchanged. The separate acquisition manifest binds catalogue and module hashes.

[Performance evidence and maintainer workflow](performance/README.md): 4,046 compact reference observations across seven reviewed runs from Intel and Apple M5, covering the 58 revisions in the frozen Benchmark reference scope. The 2,088 retained records are unchanged; the new live Global 8 s matrices contribute 978 Intel PASS observations (two failed generator loads excluded through explicit partial admission) and 980 M5 PASS observations. The default import remains strict. Original full diagnostics stay private; no automatic contribution or dataset write path. Cadence anomalies remain under investigation. Benchmark versioning is independent of the platform build.

The earlier qualification and native/browser limitations are retained in the [pre-cleanup README at the 0.27.0 release commit](https://github.com/BeerBelgio/index-html/blob/9fb05db74e4308515f12ff3fe457a9d3240436cf/README.md), [known issues](docs/KNOWN_ISSUES.md), [release notes](docs/releases/0.25.0.md) and [changelog](CHANGELOG.md). Historical results are not fresh certification. CF-001 and broader native GPU/browser/Bridge parity remain unverified.

</details>

## License and credits

Original source is source-available under the terms in [LICENSE.md](LICENSE.md); commercial use is not generally granted. The 38 original OpenMosh FX exports were adapted by [zivavu](https://github.com/zivavu) from [OpenMosh](https://github.com/zivavu/OpenMosh), with MIT terms and upstream attribution preserved; four additional INDEX adaptations (Ink Fade, Motion Mask, Datamosh and Tracking) retain upstream MIT notices. See [third-party notices](docs/THIRD_PARTY_NOTICES.md) for the exact scope.

BeerBelgio · Fun is a serious thing.
