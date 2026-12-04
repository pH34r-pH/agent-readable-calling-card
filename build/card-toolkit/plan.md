---
artifact: implementation-plan
revision: 3
acceptance: candidate-review
---

# Card toolkit implementation plan

This plan owns the technical choices for the card toolkit. Behavior and acceptance live in the feature specification; requirements are referenced by ID. `SPEC.md`, `docs/design.md`, `toolkit/README.md` and `docs/standards-alignment.md` stay the authority for the ARCC pattern, the card design and the recipe format.

## Implementation targets and direct path

**Component and consumers.** Four dependency-free universal modules: `toolkit/arcc.js` (configuration, validation, contrast, fit, microprint carrier and SVG assembly), `toolkit/templates.js` (layouts and palettes), `toolkit/art.js` (seeded motifs) and `toolkit/metrics.js` (advance widths). Each is a CommonJS module under Node and a global (`ARCCMetrics`, `ARCCArt`, `ARCCTemplates`, `ARCC`) in a browser. Consumers are `scripts/render-card.js`, the release scripts, `scripts/probe.js`, the studio page and the tests.

**Current and target implementation.** Plain JavaScript (ECMAScript 2022) with `URL` and `JSON`; Node 18 or newer. This is the accepted implementation decision.

**Direct path and state.** `validateConfig` picks the template's preset as the base, merges the input into it, checks each section in a fixed order and then the cross-field contrast and fit rules. `renderSvg` validates, asks the template for its background, art, text and carrier geometry, and assembles the document with the microprint last, so no layout can draw over it. Layouts never emit the microprint themselves; they only describe where its carrier goes (a horizontal rule or a cubic curve). Motifs draw from a seeded generator and round every coordinate. Nothing is read, written or cached.

**Carrier geometry.** The bar of a curved carrier is the exact sub-curve found by splitting the cubic at the arc lengths of its ends. The text follows the same curve moved down by 0.27 of the size, which centers the glyphs on the bar.

**Layer dispositions.**

| Layer | Disposition | Duty |
| --- | --- | --- |
| Presets and merge | Replace | CT-FR-001 to CT-FR-003. |
| Section validation | Extend | CT-FR-004 to CT-FR-009, CT-FR-014. |
| Contrast and fit | Create | CT-FR-013, CT-FR-015. |
| Bootstrap text | Retain | CT-FR-010. |
| SVG assembly and carrier | Replace | CT-FR-011, CT-FR-012, CT-FR-016. |
| Templates, motifs and metrics | Create | CT-FR-017, CT-FR-018. |
| Emblem and full-art panels | Create | CT-FR-004, CT-FR-019. The swallow mark is original path data in `toolkit/art.js`. |
| Rasterization, release, lint, probe and the studio page | External boundary | Owned by `scripts/` and `toolkit/studio/`. |

**Objective and preserved acceptance.** A configuration that could embed script, truncate or fade the instruction, show another address than the one configured, or point at a non-HTTPS address must never render, and the same configuration must always give the same bytes; any doubt fails closed.

**Compatibility.** Version 1 replaces the version 0 configuration, which allowed faint, truncated and unlabeled cards. No signed release used version 0. Version 0 files are refused with `version must be 1`.

**Unresolved decisions and local discretion.** Layout coordinates, motif drawing and palette values are local discretion within the requirements. The 8 px per 2100 px size floor and the 4.5:1 contrast floor come from a single-reader probe and are expected to be revised by the cross-model study. `MAX_CONFIG_BYTES` is exported for callers and applied where a caller reads the file.

## Public interface

- **Exports of `arcc.js`.** `DEFAULT_CONFIG`, `FONT_FAMILIES`, `MAX_CONFIG_BYTES`, `MOTIFS`, `TEMPLATES`, `bootstrapText`, `clone`, `contrastRatio`, `deliveredSize`, `isHttpsUrl`, `mergeDeep`, `microprintFit`, `preset`, `renderSvg`, `validateConfig`.
- **Configuration format.** The version 1 JSON object, as in `toolkit/card.example.json`.
- **Output.** The SVG text, the input of the canonical rasterization.
- **Error text.** The messages quoted in the feature specification.
- **Change gate.** The `toolkit` workflow runs `npm test` and checks the specification layout and onboarding record.

## Prior-art decisions

Validating a bounded configuration before drawing, keeping the renderer a pure function of it, escaping every interpolated value and using WCAG contrast arithmetic are standard practice. The seeded generator is the public-domain mulberry32 construction. No other code is copied.
