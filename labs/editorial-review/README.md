# INDEX — Editorial Completion / Full Catalogue
**10 December 2026 · CANDIDATE · STOP — OWNER REVIEW**

Baseline: INDEX HTML 0.23.0, INDEX Benchmark 0.4.0 FINAL; commit `84a4f98e7d17ece7f05633d69984bac21523f828`. This directory is a review-only addition. The released site, the two operational catalogues, all standalone HTMLs and the benchmark evidence remain unchanged.

## Deliverables and review

- tools.candidate.json — full 20-generator catalogue
- fx.candidate.json — full 38-effect catalogue
- coverage-tools.csv — 58 tool-level rows
- coverage-controls.csv — 393 individual controls with manifest key, type, range/default, eligibility and editorial notes
- source-receipt.json — 58 HTML Git blob IDs and historical SHA-256 pins, extracted manifests, upstream source receipts for 38 FX
- generator-corrections.json — exact original text / correction ledger for generator issues
- ISSUES.md — discrepancies and scope limitations
- INTEGRATION-PROPOSAL.md — phase B design only
- index.html and preview-catalogues.js — isolated preview using the released tool page's runtime, styles and original HTMLs
- verify.cjs — reproducible verification; run from checkout root using Node.js

From an extracted **complete candidate checkout** (not this directory alone), run:
```bash
python3 -m http.server 8779 --bind 127.0.0.1
```
Open http://127.0.0.1:8779/labs/editorial-review/ in a browser. Use GENERATORS / FX and CHANGE TOOL. The banner identifies the candidate. The original catalogue pages remain the released version. The review loader rejects non-loopback origins. Stop the server with Ctrl+C. No installation or build is required for review.

## Coverage

| Group | Tools | Controls | Behaviours | Explanations | Modulation tips |
|---|---:|---:|---:|---:|---:|
| Generators before | 20 | 207 | 207 | 100 | 33 |
| Generators candidate | 20 | 250 | 250 | 130 | 88 |
| FX before | 38 | 143 | 18 | 0 | 0 |
| FX candidate | 38 | 143 | 143 | 79 | 111 |
| Total candidate | 58 | 393 | 393 | 209 | 199 |

All 174 short/about/implementation fields are nonempty. The 20 existing generator short texts are unchanged; original personal text is retained except documented technical corrections. Existing explanations may be kept even if similar to behaviour; the actual INDEX renderer suppresses equivalent thoughts. 43 previously missing generator colour rows and 125 missing FX behaviours were added. There are 330 numeric, 45 colour, 10 toggle and 8 choice controls, as declared by the manifest (stepped numeric values remain numeric). There are 308 audio-eligible keys. 184 optional explanations and 194 optional mappings are intentionally blank: 85 mappings are ineligible and 109 eligible controls lack a useful distinct tip. Suggestions are hypothetical creative routing, not an assertion that Bridge provides a control path. RGB Strobe intentionally has no modulation tips for its flashing parameters.

## Method and evidence boundary

All 58 exact standalone sources and their manifest declarations were inspected. The 38 pinned OpenMosh TS sources and relevant shared shader library were consulted at a229bdcd85f527aa80bd4f4e9cee706469185dc5. Exported shader/adapter behaviour takes precedence over upstream features that are absent from INDEX. The source receipt records Git blob IDs from the reads and the historical SHA-256 pins. Benchmark claims refer only to the 0.4.0 accepted dataset and documented reference conditions. No new acquisition, artistic approval, exhaustive visual test or Bridge qualification is claimed. Development text and tags were reviewed; all identity, licence, source attribution and tags are unchanged. Historical project metadata is deliberately preserved, even when its status is old.

**Do not install these two full candidate JSONs in data/.** Their bytes differ from the frozen files. They are review artifacts, not a replacement for the acquisition inputs. Phase B is a design proposal only, not a deployed overlay. Approve/correct wording and the integration architecture separately. No merge, release or production publication.
