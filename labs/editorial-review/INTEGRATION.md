# INDEX — Editorial integration / Phase B

**Status:** implementation candidate; owner merge required.
**Approved content:** v12 owner-approved workbook, phase A exact commit `5adcc2c1be4db40e1ba49e6e33c295c0b0f07f32`; see owner-final.json for workbook digest and approved catalogue blob identities.
**Baseline:** INDEX HTML 0.23.0 / INDEX Benchmark 0.4.0 FINAL.

## Separation

- `data/editorial.json`: presentation text only, schema index-editorial/1. Each entry has toolId, creative version and fileSha256, copy, ordered parameter notes keyed by canonical manifest key, and reviewed development text. Null is intentional. No range, default, step, type, options, audio[], shader, renderer, file path, lineage, licence, tag or identity override.
- `data/editorial-bindings.json`: independent technical revision/label/eligibility registry generated from exact source receipts, not from editable text. CI verifies all 58 actual HTML SHA-256 values against the frozen historical pins and the registry against the extracted manifest receipts. Runtime compares overlay revision to this registry and technical catalogue file/version, checks key coverage and audio eligibility; it does not fetch/hash all 58 HTML files merely to display homepage text. Out-of-band changes to deployed HTML outside a qualified build are not covered by this runtime check.
- `assets/js/index-editorial.js`: explicit presentation adapter. Does not mutate IndexCatalogues.load or base objects. Duplicate/unknown IDs or malformed roots reject the overlay; missing/stale/invalid individual entries fall back for the affected tool. Missing file, malformed JSON or binding failure yields a console diagnostic and a visible status message; base catalogue remains usable. Required short/about must be nonempty; optional notes may be null. No implicit text filling.
- Homepage uses only the approved short copy; hero, thumbnails, filters, source loading and identity remain on the base objects. Tool page uses a separate editorial view for metadata, text, parameters and development; live controls, manifests, download, FX and performance lookup use original technical objects. Completely blank note rows and empty Parameters sections are hidden, including the Slices case; Duotone's empty implementation remains hidden.

## Protected benchmark

The original 58 HTMLs, both technical catalogues, shared loader, compositor, acquisition code, pin manifests, dataset and summary remain byte-identical. The global historical map includes home-page.js, which has exactly three presentation-only edits. stage-experiment.py reverses those three uniquely matched edits and verifies the result against the **unchanged historical SHA-256**. No broadened exclusion or repin. Any unrecognised homepage change is rejected by staging. tool.html, index.html and tool-page.js were already excluded as presentation in the historical staging policy. Benchmark normal pages, trusted local experiment, Playground and Download All do not load the editorial adapter.

## Maintenance

Keep the approved Excel as editorial working source. Edit only allowed text in data/editorial.json; review against the stable ID and revision. Update the independent binding registry only for an explicitly qualified creative revision; do not make editorial changes by editing either frozen catalogue. The original owner-final receipt and candidate JSON files remain historical evidence. This gate intentionally asserts byte-for-byte equivalence of the first production overlay to the approved v12 candidates; future editorial revisions must carry a new approval receipt and adapt that gate, not rewrite historical evidence.

## Qualification

The branch workflow runs exact owner candidate checks, strict all-tool overlay equality, schema/fallback/eligibility negatives, software Chromium on isolated review and normal pages, then the existing Benchmark offline regression suite and trusted separate-origin A/B staging/initialization. No native GPU acquisition or new performance classification. The source receipt is an audit of code, not certification of every visual configuration.

For local review of the **normal** candidate site, extract the full checkout and serve from its root:
```sh
python3 -m http.server 8779 --bind 127.0.0.1
```
Open http://127.0.0.1:8779/ and navigate to tool pages. The isolated review remains at /labs/editorial-review/. No additional installs. Verify visual presentation before owner merge. On merge, GitHub Pages publishes the candidate site; no automatic tag/release or creative version change. Platform build remains 0.23.0 pending separate release decision; changelog records Unreleased.

Rollback: revert the phase B presentation/staging commit(s) on a new branch, retaining the phase A approved receipts and original frozen files; run the same gate before merge. No destructive reset, historical pin rewrite or dataset regeneration.

## Closure — 2026-12-10

Phase A/B OWNER ACCEPTED; PR #22 merged at `be55f4e6d94c6408a299ea68fde5a63a67075fb3`, tree `501accd201ef0012bdabc2dfa1996a93fbce78ef`, [Pages deployment](https://github.com/BeerBelgio/index-html/actions/runs/48591537488) SUCCESS. The implementation and approved receipts are preserved; the preceding candidate-specific instructions describe the historical review stage. Subsequent BG integration is independent. The original unpublished 0.24.0 consolidation was superseded by [0.25.0 release consolidation](../../docs/releases/0.25.0.md).
