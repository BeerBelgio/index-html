# Current reference comparison

The active source is [dataset.json](dataset.json), with derived [summary.json](summary.json) and hardware-specific details. At the 0.26.0 transition 2,088 observations of current revisions were retained and 220 obsolete observations removed. The 14 December 2026 LIVE Global 8 s matrices add 978 Intel and 980 M5 PASS observations, yielding 4,046 observations and 58 classified current revisions. The two Intel load failures are excluded with recorded lineage; there is no imputation. Repeat acquisitions on the same hosts are separate observations, not additional machines. Class distribution: generators 16 Light / 3 Moderate / 1 Heavy / 0 Intensive; FX 25 / 10 / 2 / 1. Experimental A/B qualification is not reference evidence.

The previous comparative study is available in [the 0.25.0 Git history](https://github.com/BeerBelgio/index-html/blob/81cf40aa1195c562eef03cb6e01339b526c81cdc/performance/COMPARISON.md). It is not the active dataset.

Cadence and cost are distinct: several M5 FHD60 acquisitions miss slots despite low pipeline p95. Sticky Plants records 383/480 completions, 47.875 pipeline FPS, 2.0 ms p95. Preserve observations; investigate scheduler/rAF separately, with no established cause.
