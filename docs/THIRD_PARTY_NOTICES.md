# INDEX HTML — Third-Party Notices and Inspirations

INDEX HTML contains original HTML visual tools by BeerBelgio / Matteo Belgiovine. **Sketch is a current compatibility target, not the identity or owner of the project.**

The 20 original generator tools have been audited against the sources listed below. No distributed generator is currently identified as retaining meaningful third-party implementation code or structure. OpenMosh FX are separately licensed third-party implementation code. The relationships below are therefore creative/conceptual references unless explicitly described as internal derivation or same-owner lineage.


## Sketch

Compatibility target: [Sketch](https://tools.sketchdesign.club/)

INDEX HTML tools are designed to work as Custom HTML tools inside Sketch while remaining standalone browser files and compatible with the optional INDEX Browser Host context. Sketch is a third-party platform and is not bundled with this repository. INDEX HTML is an independent project; references to Sketch describe compatibility only and do not imply affiliation, sponsorship or endorsement.


## Interface fonts

- **M PLUS Rounded 1c** — used for body text and interface copy; distributed under the SIL Open Font License 1.1.
- **Barlow Condensed** — used for display headings and claims; designed by Jeremy Tribby and distributed under the SIL Open Font License 1.1.

The font licence texts are kept alongside the self-hosted font files under `assets/fonts/`.


## Fluid — enonforetsam/fluid

Source: https://github.com/enonforetsam/fluid  
Source licence: MIT

Conceptual / visual reference for:

- Cassini Flow — Cassini / lemniscate field concept
- Caustic Stitch — Stitch caustic concept
- Cellular Field — Cellular / Worley–Voronoi field language
- Nodal Morph — Chladni / nodal field concept
- Topographic — procedural topo / contour-field concept

Topographic Mask is derived internally from INDEX HTML's Topographic tool and inherits the Fluid conceptual lineage indirectly.


## Canvas UI — DavidHDev/canvas-ui

Source: https://github.com/DavidHDev/canvas-ui  
Source licence: MIT + Commons Clause, as published by the source project

Conceptual / visual reference for:

- Linking Nodes — Canvas UI Bubble / droplet language
- Scatter Front — Canvas UI ParticleReveal concept

The distributed INDEX HTML tools are standalone implementations and do not load Canvas UI as a runtime dependency.


## Typoman — markdo27/typoman

Source: https://github.com/markdo27/typoman  
Source licence: MIT, as recorded during the source audit

Visual / interaction reference for:

- FormShift — kinetic Flash-style transition grammar
- FormCutter — Flash-family kinetic visual grammar

The distributed INDEX HTML tools generate their own shapes and implement their own host-facing behavior rather than bundling Typoman as a dependency.


## PLAYGRND / PlayLab

Source: https://www.playgrnd.tools/

Creative / visual reference for:

- Kinda Flower — Dahlia radial generator
- Syn Division — Zig interlocking-line generator
- DNA Filament — Filament bundled-line generator
- Sticky Plants — Coral branching generator

These relationships are documented as **reference-only visual research**. The distributed INDEX HTML implementations were built independently and do not redistribute PLAYGRND code or assets.


## Glitch Scanner / Scanner Simulator — stihilus

Source: https://github.com/stihilus/glitch-scanner  
Source licence: no licence file identified during the reference review

Conceptual reference for:

- Scan Accumulator — progressive scanner-acquisition principle

Scan Accumulator is an independent implementation built around internally generated procedural sources, temporal accumulation, age-based hold, smear and multi-axis scanning. No Glitch Scanner code or assets are redistributed.


## Brand Assets Generator — Yordan Stoyanov

Source: https://brand-generator.stoyanov.works/  
Author: https://stoyanov.works/  
Source licence: no public repository / licence identified during the reference review

Creative / geometric reference for:

- Orbital Geometry — circle mapping, intersections and geometric systems
- Homer's Hair — tracery lines, curve repetition and geometric displacement

Both distributed tools are independent Canvas2D implementations. The Brand Assets Generator is used as visual research only; no source code or assets from it are redistributed.


## Book of Shapes — Nikolaj Sokolowski

Source: https://bookofshapes.com/  
Source terms: the source site's terms restrict redistribution of its patterns, node graphs and generators

Creative / systems reference for:

- Electrostatic Field — Flow Poles, Wavy Lines Converging and Resonance Field studies

Electrostatic Field is an independent Canvas2D implementation. INDEX HTML does not redistribute Book of Shapes pattern definitions, node graphs or generators.


## BeerBelgio Lava Engine / beerbelgio.github.io

Source: https://github.com/BeerBelgio/beerbelgio.github.io  
Same-owner lineage: BeerBelgio / Matteo Belgiovine

Internal creative reference for:

- Lava Lamp — the interactive BeerBelgio Lava Engine

This is same-owner project lineage rather than a third-party dependency or licence obligation.


## OpenMosh — zivavu/OpenMosh

Source: https://github.com/zivavu/OpenMosh  
Source licence: MIT

Included code, not only a reference: the original 38 effects in `openmosh-fx/` are OpenMosh's shaders, exported unchanged apart from a header that adapts them to the INDEX FX host. The four additional INDEX adaptations are described in the Advanced FX Engine section below. They stay under OpenMosh's MIT licence (`openmosh-fx/LICENSE.md`), not this repository's PolyForm Noncommercial licence, and each file carries the notice in its first comment and `effect.provenance`.

Some of those effects were ported to OpenMosh from X-PostProcessing-Library (MIT) and Vidvox ISF-Files (MIT); their files carry those notices too. The original 38 OpenMosh effects are listed in the pinned `data/fx.json` Benchmark catalogue; the creative catalogue is `data/fx-afe-i2.json`; the generator audit statement above does not cover these FX.


## Internal lineage

- Topographic Mask is an internal derivative of Topographic.
- Fractured Mask and FormCutter grew from the same internal masking / cutting exploration, but Fractured Mask is not treated as a code derivative of FormCutter.


## Trademarks and project names

Project names, repository names, product names and cultural references are used for identification, compatibility, attribution or descriptive context only. No affiliation with or endorsement by the referenced authors, repositories, products, artists or Sketch is implied.


## Advanced FX Engine — four INDEX adaptations

Ink Fade, Motion Mask, Datamosh and Tracking are INDEX adaptations of OpenMosh, pinned to commit `7117aff5683bc74c870cc6c34b1f9cd7e2c80780`. They are not unchanged shader exports. Their original HTML notices and manifest provenance are retained; MIT licence: `openmosh-fx/LICENSE.md` and `assets/tracking/upstream/LICENSE`. The original TypeScript source closure and the locally bundled TypeScript 5.8.3 compiler are included for the qualified Tracking runtime; compiler licence and notices: `assets/tracking/vendor/LICENSE.txt` and `assets/tracking/vendor/ThirdPartyNoticeText.txt` (Apache-2.0). No remote package resolution.
