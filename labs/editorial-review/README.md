# INDEX — Editorial Completion / Full Catalogue
**10 December 2026 · OWNER EDITORIAL APPROVED · PHASE B INTEGRATION CANDIDATE**

Baseline: INDEX HTML 0.23.0, INDEX Benchmark 0.4.0 FINAL; commit `84a4f98e7d17ece7f05633d69984bac21523f828`. This directory preserves the review evidence. Phase B adds a presentation-only overlay to the candidate site pages; the released main/tag, the two operational catalogues, all standalone HTMLs and benchmark evidence remain unchanged.

## Deliverables and review

- tools.candidate.json — full 20-generator catalogue
- fx.candidate.json — full 38-effect catalogue
- coverage-tools.csv — 58 tool-level rows
- coverage-controls.csv — 393 individual controls with manifest key, type, range/default, eligibility and editorial notes
- source-receipt.json — 58 HTML Git blob IDs and historical SHA-256 pins, extracted manifests, upstream source receipts for 38 FX
- generator-corrections.json — historical first-candidate correction ledger (superseded where owner declined)
- owner-review.json — historical first owner revision
- owner-final.json — final approved workbook SHA-256, corrections, exact candidate blobs and current counts
- ISSUES.md — discrepancies and scope limitations
- INTEGRATION-PROPOSAL.md — approved design, historical proposal
- INTEGRATION.md — phase B implementation, maintenance, validation and rollback
- index.html and preview-catalogues.js — isolated preview using the released tool page's runtime, styles and original HTMLs
- verify.cjs — reproducible verification; run from checkout root using Node.js

From an extracted **complete candidate checkout** (not this directory alone), run:
```bash
python3 -m http.server 8779 --bind 127.0.0.1
```
Open http://127.0.0.1:8779/labs/editorial-review/ in a browser. Use GENERATORS / FX and CHANGE TOOL. The banner identifies the candidate. The candidate homepage and normal tool pages now display the same approved editorial content via the operational overlay. The review loader rejects non-loopback origins. Stop the server with Ctrl+C. No installation or build is required for review.

## Owner-reviewed coverage

| Group | Tools | Controls reviewed | Behaviours | Explanations | Mapping text |
|---|---:|---:|---:|---:|---:|
| Generators | 20 | 250 | 232 | 105 | 33 |
| FX | 38 | 143 | 85 | 51 | 18 |
| Total | 58 | 393 | 317 | 156 | 51 |

Every control is still inventoried and bound to the exact manifest. Empty editorial notes are intentional: 64 controls have no behaviour, explanation or mapping. All short/about fields remain populated; Duotone's implementation is deliberately empty. All 51 modulation tips are on manifest audio[] keys; the owner approved clearing the Drift BPM legacy mapping. Do not invent text or change manifest eligibility to satisfy a completeness count.

Generator decisions: 18 ACCEPT, 142 KEEP ORIGINAL. FX DELTA: 22 ACCEPT, 3 KEEP ORIGINAL; direct edits and deletions in the reviewed master/controls sheets take precedence over the earlier accepted candidate text. All editorials are preserved verbatim from the reconciled workbook. The final v12 workbook corrects both Cellular Field colour eligibility cells and Nodal Morph's invalid Accent Color step; no manifest changes. The shared presentation renderer omits wholly empty notes and hides an empty Parameters section without changing actual controls. See owner-final.json for exact final workbook and candidate identities, approved corrections and current totals. The previous owner-review.json and source receipt remain historical evidence. RGB Burst's evocative short copy is expressly retained by the owner.

## Method and evidence boundary

All 58 exact standalone sources and their manifest declarations were inspected. The 38 pinned OpenMosh TS sources and relevant shared shader library were consulted at a229bdcd85f527aa80bd4f4e9cee706469185dc5. Exported shader/adapter behaviour takes precedence over upstream features that are absent from INDEX. The source receipt records Git blob IDs from the reads and the historical SHA-256 pins. Benchmark claims refer only to the 0.4.0 accepted dataset and documented reference conditions. No new acquisition, artistic approval, exhaustive visual test or Bridge qualification is claimed. Development text and tags were reviewed; all identity, licence, source attribution and tags are unchanged. Historical project metadata is deliberately preserved, even when its status is old.

**Do not install these two full candidate JSONs in data/.** Their bytes differ from the frozen files. They are review artifacts, not a replacement for the acquisition inputs. Phase B is implemented on this candidate branch, subject to acceptance and owner merge. Wording is owner-approved; see INTEGRATION.md for the implementation and verification boundary. No release or production publication has occurred.
