# INDEX Advanced FX Engine — 0.27.0 candidate

15 December 2026 · Integration candidate · historical test evidence NO_CREDIT · official release publication separately governed.

## Creative catalogue
20 unchanged generators + 42 FX (38 previous FX, plus Ink Fade, Motion Mask, Datamosh and Tracking). The actual HOME, TOOL and PLAYGROUND use `data/fx-afe-i2.json` and the qualified AFE-07F engine and gate. The original FX catalogue and measurement kernel remain available exclusively for the historical Benchmark. The four added FX retain their exact laboratory revision identifiers and HTML hashes; the public platform build is 0.27.0; the Benchmark catalogue remains pinned to the historical acquisition scope. The four new editorial entries are approved in inventory v13. Presentation versions are v1.0 (Ink Fade, Motion Mask, Datamosh) and v1.3 (Tracking). The catalogue keeps the internal manifest versions and byte-identical qualified paths; the display and download filename use the public version. The active Dual FX UI controller differs from RC1.1 only in the dropdown label expression; rendering, preflight and lifecycle code are unchanged.

## Host contract and lifecycle
The generator contract remains v1.0; AFE extends the existing provisional FX API v2, not a new general CPU plugin interface. Only the fixed pinned Tracking descriptor and controls are accepted. Opt-in flags are explicitly enabled in the AFE creative host and preview adapter. The original provisional API document remains historical; the following additions apply in this standalone.

- `originalInput: true` supplies the input of the individual FX instance, not the immediately preceding generator. `uInput` is the lower composite for pass 1 and previous pass output thereafter.
- `advancedPasses: true`: explicit `target: {scale: 0.5|1, format: RGBA8|RGBA16F}` on each pass; final full-resolution RGBA8. HDR support is required; no silent substitute.
- `composition: 'replace'` uses NORMAL premultiplied replacement with dry/wet. BG sits outside the five layers; Dual FX runs A then B. History and clocks are private per instance. Replacement FX A uses NORMAL; B is NORMAL.
- `clockBindings`: bounded rate and affine numeric bindings, not arbitrary code. Ink Fade uses a private clock (Flow 0 resets phase at active frame). Datamosh uses free-running keyframes/sec, not OpenMosh beat Sync/Division.
- `passHistory: 'first-rgba8'`: Motion Mask, seven passes, first full RGBA8 private pair, five half HDR passes, final RGBA8. Commit first-pass state only after successful chain; seed on first valid input/reset/resize.
- `chainHistory: 'three-rgba8-one-hdr'`: Datamosh, four independent full-resolution history pairs and RGBA8 resolve; atomic commit after successful sequence. No mixed legacy history.
- `tracking: 'openmosh-tracking-v2'`: fixed host analysis and rendering. At most 48 valid targets. Sensitivity decreases the relative detection threshold (40%, 24%, 8%, 4% at 0, .5, 1, 2). Boxes held at acquisition size until retirement. Motion rejects static fallback; target count is a ceiling. No generic CPU module selected by imported HTML. No color opacity control.

RESET restores default controls; RESET HISTORY resets selected FX state (parameters retained). PAUSE/duplicate frame does not commit temporal history; hidden instances suspend; Dry=0 still advances when running. Resize reseeds history; CLEAR frees resources. Datamosh paused/duplicate output can be prospective without commit. Keep the existing 128 MiB estimated texture budget; large chains and resize may exceed it, so do not treat all combinations as supported at every resolution. No increase to the cap, no new fallback. Context-loss recovery is not fully qualified for the new native path.

## Qualification boundary
Frozen candidate Motion Mask I2 retained by owner on 15 Dec 2026, following DIAG02/03 and Q01. Intel native reference parity exact; M5 reference parity remains REVIEW (21 comparisons, 12,100 pixels over one RGBA8 level). Same 21 comparisons appear again in Datamosh cumulative evidence. Integer alternative not adopted: 58/86 cross-machine hashes vs gate 86/86, more pixels over one vs the original reference on M5. This is not a GPU bug attribution. Do not reopen artistic decisions or change the frozen shader to erase the reservation.

AFE-MQ-01: no functional failures in 408 checks; 524 comparisons, 482 PASS and 42 REVIEW (21 duplicated). Tracking 07F and final regression (82/82 exact) PASS; synthetic FHD load PASS. These tests are not Benchmark results. AFE01–04 and Ink Fade earlier M5 qualifications preserved. RC1 HOME, four TOOL previews and Benchmark passed on Intel and M5. RC1 Playground timeout was a checker predicate error. Corrected RC1.1 Playground: 6/6 PASS on M5, Intel pending. RC2 native integration smoke passed 12/12 on both Intel (Chrome 158, UHD 630) and M5 (Chrome 159). Final owner UI acceptance and hosted exact-head checks remain separate.

## Tracking delivery and notices
OpenMosh commit `7117aff5683bc74c870cc6c34b1f9cd7e2c80780`; MIT licence in `assets/tracking/upstream/LICENSE` and `openmosh-fx/LICENSE.md`. Keep the original 07F runtime loader and local TypeScript 5.8.3 (Apache-2.0 plus notices) in the candidate. A static precompiled closure may remove the approximately 8.65 MiB compiler and runtime compilation, but would require its own equivalence and native integration qualification; not adopted in the candidate. No dependency fetch or npm installation is required. No recorder or candidate AFE lab UI in normal site routes.

## Benchmark separation
The original Benchmark 0.4.2 files and acquisition pins are unchanged, covering 20 GEN + 38 FX. No new AFE FX can be added to that acquisition without a distinct revision and qualification. AFE synthetic FHD measurements are not imported, credited or displayed as benchmark data. Generator Download All remains the established 20-GEN collection; individual FX downloads retain MIT notices and require a compatible host.

## Deferred work
Scheduler CF-001, Relief, Blur, Fiber Displace, Scan Accumulator experimental line, Lineage Review, audio, production deployment, release publication, Benchmark revision and static Tracking bundle remain separate. Historical qualification evidence is NO_CREDIT; no MC02 enrollment. Official release publication is separately coordinated with DES/DataBrag.
