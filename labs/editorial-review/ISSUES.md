# Editorial audit — findings and non-changes
10 December 2026 · First-candidate technical audit (historical)

**Final dispositions:** see [owner-final.json](owner-final.json). All identified inventory mismatches are corrected in the approved v12 workbook; Drift BPM mapping cleared; Glitch, Relief, Slices and RGB Strobe short descriptions revised; RGB Burst figurative short copy retained explicitly. Duotone's empty implementation and blank parameter notes remain intentional. No historical technical observation is erased. The first owner-review.json remains historical.

All issues below concern documentation, interpretation or potential follow-up. No shader, algorithm, manifest or identity correction is made. Original personal wording involved in generator technical corrections is retained in generator-corrections.json.

| Tool / area | Source-grounded finding | Candidate disposition |
|---|---|---|
| Cellular Field (IDX-004) | The numeric Membrane control is `membrane`; `edge` is a colour. The old numeric editorial row used the colour key. No independent BG control in the exported generator; core and membrane are composed over transparency. `drift_bpm` is absent from audio[]. | Correct editorial key only; add actual colour rows, qualify alpha description; remove unsupported modulation suggestion (original wording in ledger). CF-001 remains open. Colour mapping suggestions are conditional on a colour-capable host. |
| Cassini Flow / Topographic | Original implementation text mentions independent BG controls, not present in the frozen manifest. | Correct prose to actual primary/accent colours and transparent output. |
| FX project metadata | Frozen project.status is integration-candidate; old development limitations say individual QA is pending. Accepted INDEX 0.4.0 reference evidence now exists for all 38. | Preserve project metadata; update candidate public limitations without certifying other hardware or hosts. |
| Pixel Sort | Luminance-based coordinate displacement, not sorting a row of pixels; values above upper threshold reach maximum displacement. Equal bounds collapse displacement to zero. | Explain actual implementation and thresholds; keep identity. |
| Optical Flow | Current-frame spatial luminance gradient plus drift, not temporal optical-flow estimation; zero Amount retains a base sampling step. | Explain limitations. |
| Relief | 64-step height/parallax-style sample remap; no scene lighting or mesh. | Correct misleading relief/lighting prose. |
| Circle Warp | Remaps image through vertical chords of circular disk; outside is transparent. | Describe disk remap, not a ring. |
| Slices | Each strip receives its own hashed offset, not alternating strips. | Correct description. |
| Smear | Trail takes eight spatial samples of the current frame; no historical trail. | Explain Trail as spatial. |
| Data Bend | Export forwards Intensity 0–100 directly, and corruption zones still exist at zero. | Describe actual input; flag range/zero behaviour for separate upstream review, not a proven defect. |
| Glitch (openmosh-soft-glitch) | Some event branches are not scaled by Amount. Zero is not guaranteed dry. | Explain; preserve slug, name and ID. |
| Channel Split | Angle, Speed, Hue Shift and Falloff apply in different modes. The saturation key is labelled Hue Shift; alpha follows different rules per mode. | Document mode dependencies. |
| Fiber Displace | Strength zero may still leave sheen-related shading. | Explain rather than claim bypass. |
| Screen Jump | Exporter explicitly translates selector values to the upstream axis convention. | Document actual vertical/horizontal behaviour; not an axis bug. |
| Wobble and time-based FX | Wobble scales host time by squared Speed; several other Speed controls scale host time directly rather than integrating a beat clock. | No tempo-sync claim or autonomous beat detection. |
| RGB Burst | Red/blue samples streak while green stays fixed; exponential decay over a time cycle. | Clarify separation; not an audio-trigger detector. |
| Mirror / Grain / Duotone | Mirror Side is a stepped numeric control; Grain toggle/choice keys and Duotone colour keys are not in audio[]. | Preserve declared types; no ineligible mappings. |
| Circle Warp / Resize / Tiles / Ring Warp | Shader-transparent output need not erase the existing lower image under the host's normal blend. | Distinguish shader result from compositor behaviour. |
| History effects | Feedback, Flow Contours, Liquid Light, Melt and Tunnel have history. Reset History is distinct from resetting host time. | Document committed-frame history. |
| RGB Strobe | Flashing output can be uncomfortable or unsafe for photosensitive viewers. | Add caution; omit suggestions that intensify flashing. |
| Tags / provenance | Original OpenMosh provenance points at pinned source revision and MIT notice; generic FX, history and multipass tags are retained. The candidate does not reclassify tools or reinterpret licences. | No tag, lineage, attribution or licence edits. |

Open limitations: static code reading cannot certify the artistic result for every parameter combination. No native visual review of all 58 effects/generators was performed in this phase; no new performance evidence. Existing 2,308 records and reference classes remain authoritative under their documented conditions.
