---
artifact: independent-test-contract
revision: 3
acceptance: candidate-review
---

# Card toolkit independent test contract

Cases state spec-level behavior with invented names and example.invalid addresses. `tests/toolkit-spec.test.js` holds the specification cases; `tests/toolkit.test.js` holds earlier regression cases and `tests/render-card.test.js` checks the rasterized pixels. A case passes when every listed test passes.

| Case | Requirements | Stimulus | Expected observable result | Executable tests |
| --- | --- | --- | --- | --- |
| CT-001 | CT-FR-001, CT-SC-001 | Read the defaults and constants and validate the empty, absent and default configurations. | The defaults are the frozen specified record and valid. | `tests/toolkit-spec.test.js::ct_001 the default configuration is a deeply frozen slate preset and the empty configuration is valid` |
| CT-002 | CT-FR-002, CT-SC-001 | Supply partial configurations for several templates. | The template preset is the base, nothing is mutated. | `tests/toolkit-spec.test.js::ct_002 supplied fields replace the template defaults, sections merge and arrays are replaced whole` |
| CT-003 | CT-FR-003, CT-SC-001 | Add unsupported fields and replace sections with other values. | Each defect is reported with the section name. | `tests/toolkit-spec.test.js::ct_003 unsupported fields and non-object sections are reported with their path` |
| CT-004 | CT-FR-004, CT-SC-001 | Vary version, template and every identity field. | Only bounded single-line text and a disclosing label pass. | `tests/toolkit-spec.test.js::ct_004 version, template and identity text are checked and the label must disclose` |
| CT-005 | CT-FR-005, CT-SC-001 | Test accepted and refused addresses, including invisible and look-alike characters. | Only canonical printable HTTPS addresses pass. | `tests/toolkit-spec.test.js::ct_005 the recipe URL is a canonical printable-ASCII HTTPS URL`; `tests/toolkit.test.js::unsafe or ambiguous recipe URL is rejected` |
| CT-006 | CT-FR-006, CT-SC-001 | Vary font roles and every color. | Transparent or non-hexadecimal colors are refused. | `tests/toolkit-spec.test.js::ct_006 fonts are named roles and colors are opaque hexadecimal` |
| CT-007 | CT-FR-007, CT-SC-001 | Vary canvas sizes and radius. | Each bound is enforced. | `tests/toolkit-spec.test.js::ct_007 the canvas is an integer size up to 4096 with a bounded corner radius` |
| CT-008 | CT-FR-008, CT-SC-001 | Vary arc points and art settings. | Each bound is enforced. | `tests/toolkit-spec.test.js::ct_008 arc points and art settings are bounded` |
| CT-009 | CT-FR-009, CT-SC-001 | Validate configurations with several defects. | All defects are reported in order. | `tests/toolkit-spec.test.js::ct_009 validation never throws and reports every problem in order` |
| CT-010 | CT-FR-010, CT-SC-001 | Build the bootstrap text. | The text is exactly the specified sentence. | `tests/toolkit-spec.test.js::ct_010 the bootstrap text names the recipe URL and the read-only rule`; `tests/toolkit.test.js::rendered SVG carries the recipe URL in visible text` |
| CT-011 | CT-FR-011, CT-SC-001 | Render special characters in every template. | The output is deterministic, escaped and free of active content. | `tests/toolkit-spec.test.js::ct_011 the rendered card is a deterministic escaped SVG carrying the identity text` |
| CT-012 | CT-FR-012, CT-SC-001 | Render invalid and absent configurations. | Invalid throws with every reason. | `tests/toolkit-spec.test.js::ct_012 an invalid configuration is refused with every reason` |
| CT-013 | CT-FR-013, CT-SC-001 | Compute known ratios and try faint pairs. | Faint pairs are refused with the ratio. | `tests/toolkit-spec.test.js::ct_013 microprint and identity colors need a contrast of 4.5` |
| CT-014 | CT-FR-014, CT-SC-001 | Vary size, tracking, copies and canvas width. | The floor scales with the canvas. | `tests/toolkit-spec.test.js::ct_014 the microprint has a size floor relative to the canvas and bounded tracking and copies` |
| CT-015 | CT-FR-015, CT-SC-001 | Use long addresses and large sizes on straight and curved carriers. | Overflow is refused; the fit report agrees. | `tests/toolkit-spec.test.js::ct_015 a bootstrap that would not fit its carrier is refused` |
| CT-016 | CT-FR-016, CT-SC-001 | Inspect the rendered microprint for every template and copy count. | One opaque bar and text per copy, drawn last. | `tests/toolkit-spec.test.js::ct_016 each copy sits whole on a solid bar drawn after all art`; `tests/render-card.test.js::every template renders its whole bootstrap into the pixels` |
| CT-017 | CT-FR-017, CT-SC-001 | Render every combination. | All are valid, bounded and deterministic. | `tests/toolkit-spec.test.js::ct_017 every template, palette and motif renders a valid deterministic card` |
| CT-018 | CT-FR-018, CT-SC-001 | Render long identity text. | Long text shrinks; the label keeps its size. | `tests/toolkit-spec.test.js::ct_018 long identity text is set smaller to fit and the label is not` |
| CT-019 | CT-FR-019, CT-SC-001 | Render the full-art templates with long and short identity text. | Art spans the canvas and every identity text is anchored in an opaque panel. | `tests/toolkit-spec.test.js::ct_019 full-art templates cover the card and keep identity text on opaque panels` |
