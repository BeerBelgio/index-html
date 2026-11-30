# INDEX Benchmark 0.4.0 CANDIDATE

Public, browser-local performance testing. No result submission endpoint, backend, tracking or public write path. Single, Paired FX, Standard (196 jobs), Global (980 jobs), Serial FX (172 jobs) and trusted local Experimental A/B. The last mode requires a separate loopback installation; never run untrusted HTML on the public origin. No automatic benchmarks. Use a visible, unchanged tab and export results before clearing local browser data.

`dataset.json` is the authoritative compact JSON: 1,156 records from three accepted Owner Verified runs (980 Global, 172 Serial, 4 Grain paired). Raw diagnostics remain with the maintainer; smoke, pilot and Experimental A/B are excluded. Results are not collected or uploaded by INDEX. Compact export removes full browser identifiers, label, fingerprint and previews. Full diagnostics can contain these fields; do not share without reviewing them. Counts are accepted observations, not unique devices. The schema retains legacy `communityPinSha256`/`communityVersion` and zero community-count fields for historical digest compatibility; no Community Submitted evidence is accepted.

`summary.json` and `details/` are derived using `node tools/benchmark/build-summary.cjs`. Each tool is matched to its exact version and SHA-256. Full HD / 60 FPS headline: mean of paired maxima of compositor GPU p95 for FX, thresholds 35/65/100% of budget; generator metric is mean end-to-end JS pipeline p95, class unset. Same revision, runtime, default preset, source state and 8-second/8-warmup protocol only; different cohorts not pooled. GPU unknown never means zero; pipeline FPS is not presented FPS; no source GPU timing or native 4K. Serial metrics do not determine individual FX classes.

## Local maintainer workflow

Clone/checkout the reviewed candidate branch and serve it with `python3 -m http.server 8779 --bind 127.0.0.1`. Open `/labs/benchmark/` on that origin. Experimental A/B: `python3 tools/benchmark/stage-experiment.py --source . --dest /path/to/new-experiment --tool openmosh-grain --identity-probe --serve --port 8781`. Replace `--identity-probe` with `--variant /path/to/trusted.html` for a real candidate. The original checkout is preserved. Separate origin is not a security sandbox.

To update official evidence, review the full report and manifest first; use `node tools/benchmark/import-owner.cjs RAW.json RAW.SHA256SUMS.txt NEW-DATASET.json` to produce a separate candidate file (explicit maintainer action). After review, replace `performance/dataset.json`, regenerate summaries and repin with `python3 tools/benchmark/repin.py` in a dedicated branch/PR. Import supports complete compatible Single, Paired, Standard, Global and Serial Matrix. It does not certify authenticity; owner reviews native evidence. Never publish raw diagnostics or experimental HTML. No automatic commit, merge or deploy. A different tool revision requires a separately reviewed runtime/reference pin update.

## Gates

Candidate only. Intel historical native measurements accepted; browser UI on actual Pages HTTPS and final M5 validation pending. Historical global and serial acquisition engines preserved byte-for-byte, including original base commit/tree pins. Site presentation may change without rewriting that historical pin. No Bridge or creative code changes.
