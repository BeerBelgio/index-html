# INDEX HTML — Development roadmap

**Status:** Active working reference · **Last reviewed:** 2026-12-10  
**Current platform build:** `0.25.0`  
**Scope:** INDEX HTML website, Playground and standalone tool ecosystem; **not** the separately versioned INDEX-HTML Bridge.

This roadmap records approved directions and open technical questions. It is **not** a release promise, schedule, frozen feature specification or change to the [INDEX Tool Contract](INDEX-TOOL-CONTRACT.md). Priorities may change after experimentation and maintainer review.

## Current baseline — published

- 20 standalone, INDEX-native HTML generators, with canonical `INDEX_TOOL` and derived Sketch-compatible adapters.
- Frozen **generator** Tool Contract v1.0; manifest identity, creative defaults and per-tool versions remain authoritative.
- Public catalogue, tool pages, multi-layer Playground and Download All; site releases follow [Release Policy](RELEASE_POLICY.md).
- The Playground has a WebGL2 compositing path with local HTML FX import, multipass and per-instance GPU history. The generator contract remains v1.0; the FX API and direct audio-input interfaces are **not frozen**.

- Playground imports now preflight compatibility, preserve active layers on rejection and expose concise diagnostics; ImageBitmap orientation corrected. 38 OpenMosh effects are integrated under MIT, with separate catalogue and preserved upstream provenance.
- INDEX Benchmark 0.4.0 provides local-only acquisitions and a graphical reference dataset (2,308 accepted records across Intel and M5). Historical acquisition kernels and dataset remain pinned; no community collection infrastructure.

- **Editorial Completion:** owner-approved v12 text is integrated for 58 tools; independent presentation overlay, frozen technical catalogues unchanged (PR #22).
- **INDEX-BG-001:** optional solid BG below L1–L5, outside the five-slot budget, OFF by default. Hosted gates passed and owner accepted all LIVE functional checks on Intel (PR #21). M5 BG check not run; paired native cost pilot deferred. See [implementation and acceptance](labs/INDEX-BG-001.md). Bridge remains independently governed.

- **INDEX-DUAL-FX-001 / FIX01:** native serial A/B FX per FX layer, separate Wet and history, full-width rack; PRs #23/#24 merged and LIVE owner accepted. Dynamic Bridge allocation approved as a direction, not implemented or qualified in Bridge. See [study and acceptance](labs/INDEX-DUAL-FX-001.md).

## Next work — candidates, scope not yet frozen

- **Code Optimization:** first trusted local A/B experiments Lava Lamp and Cassini Flow; FX priorities Relief, Blur and Fiber Displace. Compare exact revisions and artistic behavior on Intel/M5 before promotion; preserve historical evidence. See [comparative reference](../performance/COMPARISON.md).

- **INDEX-native FX:** continue targeted tests and optimization of the integrated OpenMosh exports before considering broader compatibility or an FX contract freeze. Use trusted local A/B to investigate individual revisions; preserve reference evidence. This does not certify Bridge or OpenMosh parity.
- **Tool development:** continue generator/FX experiments under the existing [development and FREEZE guidelines](INDEX-TOOL-CONTRACT.md), preserving quality and host-independent creative controls.
- **Host compatibility:** validate new capabilities per host without inheriting Sketch/Bridge parameter-bank limits as native INDEX architecture.

## Subsequent research — requires separate decisions

- **Two-input compositor (A/B):** design and validate source input handling, state, execution and host behaviour before proposing a stable API; distinct from ordinary multi-layer blending.
- **Audio-driven native tools (after optimization):** research direct audio/waveform/FFT input and its transport/ownership; distinct from the existing `audio[]` control-modulation eligibility.
- **Catalogue evolution:** maintain tool metadata, creative lineage, documentation and packaging as new roles become sufficiently tested.

## Maintenance and quality

- **[CF-001](KNOWN_ISSUES.md):** Cellular Field standalone WebGL rendering discontinuities on Intel remain open. Diagnose and verify a targeted fix separately; do not assume the current suspected shader defect proves root cause.
- Continue browser and hardware checks for new features, and keep documentation and download assets consistent with the actual released catalogue.
- Search discovery can be evaluated using Search Console after publication of `sitemap.xml`; discovery and indexing are not guaranteed by the sitemap.

## How this roadmap is maintained

- Update this file when a development priority is approved, blocked or completed, not for every experiment or brainstorming session.
- Track confirmed defects in [Known Issues](KNOWN_ISSUES.md), technical runtime requirements in the [Tool Contract](INDEX-TOOL-CONTRACT.md), and published changes in [CHANGELOG](../CHANGELOG.md).
- The **next version number and its feature scope** are set only during the normal release process. INDEX-HTML Bridge maintains its own independent development and release decisions.
