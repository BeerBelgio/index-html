# Intel / Apple M5 comparative reference — 2026-11-30

Owner-reviewed reference on baseline `1bf0ad598471b7158ef76e836e0aa4dca0464b26`, benchmark 0.4.0 candidate. All 58 exact creative revisions preserved. No new performance or functional claims for other browsers/hardware.

## Evidence inventory

| Hardware | Mode | Records | Raw report SHA-256 |
|---|---|---:|---|
| Intel UHD 630 | global | 980 | `d97ab08da5c9bdfd199ae0fc4d8e1bdfcc552060f619d19d971c092e28019a62` |
| Intel UHD 630 | matrix | 172 | `33e1fc34b2568bbb7e5262390960068f9c35a52ef3fe4454dbe7fd6b8e05dcaf` |
| Intel UHD 630 | paired | 4 | `366d5bdec41e536b9bbff49b02dff360ff09ae8f0ee74e732c765463dfb5fd10` |
| Apple M5 | global | 980 | `70cadd894dbe00d3ef7e1432644458b825ea6413f91293107edf8ffef56cca07` |
| Apple M5 | matrix | 172 | `bab49dd4753d2b1a948bb2f2f73147824970447d2fad32a409a84c019db33403` |

All 2,308 records are PASS. Global: 980 matched job identities per hardware, including 200 generator, 380 FX+generator, 380 FX+image and 20 dry jobs. Serial: 172 per hardware, including 11 functional, 1 isolation and 160 measured jobs. The four additional Intel Grain observations are retained. Pilots, smoke and A/B excluded. Full diagnostics and manifests are retained offline.

## Cadence attainment

At least 95% of requested pipeline FPS; across all planned resolutions. Global and serial are distinct protocols.

| Family | Target | Intel | Apple M5 |
|---|---:|---:|---:|
| generator | 30 | 81/100 | 97/100 |
| generator | 60 | 61/100 | 78/100 |
| fx-generator | 30 | 188/190 | 190/190 |
| fx-generator | 60 | 159/190 | 187/190 |
| fx-image | 30 | 188/190 | 190/190 |
| fx-image | 60 | 158/190 | 183/190 |
| serial-benchmark | 30 | 74/80 | 80/80 |
| serial-benchmark | 60 | 53/80 | 76/80 |

## Official classification method

Full HD / 60 FPS, eight warmups, eight measured seconds, default parameters, exact revision and compatible reference cohort. Generator: mean of observed JS pipeline p95 (including source and compositor CPU completion). FX: mean of the larger compositor GPU p95 of each paired generator/image observation. Both use 35%, 65%, 100% of the frame budget; Light <= 35%, Moderate > 35% and <= 65%, Heavy > 65% and <= 100%, Intensive > 100%. No hardware reweighting; Grain has two Intel pairs and one M5 pair. No serial rows contribute to individual classes.

| Family | Light | Moderate | Heavy | Intensive |
|---|---:|---:|---:|---:|
| generator | 8 | 2 | 4 | 6 |
| effect | 26 | 9 | 2 | 1 |

## Optimization priorities (not implementation authorization)

1. Lava Lamp and Cassini Flow: source/pipeline cost dominates. Compare trusted local revisions with Experimental A/B on both machines; preserve artistic behavior, interface, parameters and manifests.
2. Relief, Blur and Fiber Displace: largest combined FX costs; investigate GPU shader work and multipass behavior without changing history semantics.
3. Remaining generator costs: Topographic Mask, Syn Division, Topographic, Electrostatic Field. Prioritize after the first two generator experiments.

| Tool / FHD60 | Intel pipeline p95 / FPS | M5 pipeline p95 / FPS |
|---|---:|---:|
| Lava Lamp | 241.20 ms / 4.125 | 57.30 ms / 17.625 |
| Cassini Flow | 148.40 ms / 6.750 | 29.20 ms / 34.625 |
| Topographic Mask | 44.10 ms / 24.125 | 10.10 ms / 60.000 |
| Syn Division | 43.20 ms / 23.125 | 5.50 ms / 60.000 |
| Topographic | 35.30 ms / 28.500 | 6.60 ms / 60.000 |
| Electrostatic Field | 30.30 ms / 39.625 | 5.90 ms / 60.000 |

Serial: FHD60 compositor GPU p95 within 16.67 ms for 30/40 Intel and 40/40 M5 measured jobs (dry, single and chains). Relief → Grain with Linking Nodes: 46.80 ms / 19 FPS Intel, 12.65 ms / 60 FPS M5. This supports a future two-FX-per-layer study, not implementation or acceptance of that architecture, ten concurrent FX, or Bridge integration.

## Limitations

Two hardware/software environments, not a population-wide ranking. Browser versions, viewport, DPR and OS differ; temperature and system load were not observed. GPU timing covers compositor, not generator source GPU work; JS completion is not actual presentation cadence. Requested 4K is capped at 2048 × 1152 actual. Default parameters only, not a stress or artistic-parity certification. Native UI visual approval and HTTPS Pages validation remain pending.
