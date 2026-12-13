---
artifact: implementation-plan
revision: 1
acceptance: candidate-review
---

# Card toolkit implementation plan

This plan owns the technical choices for the card toolkit. Behavior and acceptance live in the feature specification; requirements are referenced by ID. `SPEC.md`, `docs/design.md`, `toolkit/README.md` and `docs/standards-alignment.md` stay the authority for the ARCC pattern, the card design and the recipe format.

## Implementation targets and direct path

**Component and consumers.** `toolkit/arcc.js` implements CT-FR-001 through CT-FR-012 as one dependency-free JavaScript module in a universal wrapper: it is a CommonJS module under Node and the global `ARCC` in a browser. Its consumers are `scripts/render-card.js`, which validates a configuration file and rasterizes the SVG with pinned fonts, the studio page `toolkit/studio/index.html`, which edits a configuration in the browser, and the toolkit and render tests.

**Current and target implementation.** The implementation is plain JavaScript (ECMAScript 2022: `Object.hasOwn` and optional catch binding) with `URL` and `JSON`; the package requires Node 18 or newer. This is the accepted implementation decision; no port is planned.

**Reuse.** The platform `URL` parser decides what a host is, and `JSON` is used only to copy plain data. The renderer and the pinned fonts are outside the module.

**Direct path and state.** `validateConfig` merges the input into the defaults, collecting structural errors, then checks each section in a fixed order and returns the merged configuration with the errors. `renderSvg` calls it, throws on any error and otherwise builds the document from a fixed list of lines. Nothing is read, written or cached, and the exported default record is frozen.

**Layer dispositions.**

| Layer | Disposition | Duty |
| --- | --- | --- |
| Defaults and merge | Retain | CT-FR-001 to CT-FR-003. |
| Section validation | Retain | CT-FR-004 to CT-FR-009. |
| Bootstrap text | Retain | CT-FR-010. |
| SVG rendering | Retain | CT-FR-011, CT-FR-012. |
| Rasterization, release, verification and the studio page | Preserve as an external boundary | Owned by `scripts/` and `toolkit/studio/`. |

**Objective and preserved acceptance.** Preserve every requirement. A configuration that could embed script, escape the canvas, name another font or point at a non-HTTPS address must never render, and the same configuration must always give the same bytes; any doubt fails closed.

**Unresolved decisions and local discretion.** Local discretion covers helper names and the order of independent checks inside one section, which only changes the order of the reported messages. Four observations are left to the owner and are recorded rather than changed. First, `MAX_CONFIG_BYTES` is exported for callers but the module never applies it, so the size limit is enforced only where a caller reads the file. Second, the regular expression and the `URL` parser both require HTTPS, so each of the two checks is redundant with the other for the scheme and the host. Third, the merge recurses by path, but the defaults have only one level of nested sections, so the dotted path of a deeper section cannot occur. Fourth, an identity name or label may contain any non-control character, including bidirectional controls and characters that look alike, because only control characters are refused.

## Public interface

Other code relies on these names and formats.

- **Exports.** `DEFAULT_CONFIG`, `FONT_FAMILIES`, `MAX_CONFIG_BYTES`, `clone`, `mergeDeep`, `isHttpsUrl`, `validateConfig`, `bootstrapText` and `renderSvg`, as listed in CT-FR-001.
- **Configuration format.** The version 0 JSON object of CT-FR-001 to CT-FR-008, as in `toolkit/card.example.json`.
- **Output.** The SVG text of CT-FR-011, the input of the canonical rasterization.
- **Error text.** The messages quoted in the feature specification, which the render script, the studio page and tests match by substring.
- **Change gate.** The `toolkit` workflow runs `npm test`, which includes the specification cases, and a step in the same job checks the specification layout and onboarding record.

## Prior-art decisions

Validating a bounded configuration before drawing and keeping the renderer a pure function of it is the usual way to make a generated artifact reproducible, and escaping every interpolated value is the standard defense for generated markup. No code is copied. The microprint arc and the bootstrap sentence are this pattern's own.
