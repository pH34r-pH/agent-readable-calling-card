---
schema_version: 1
document_id: agent-readable-calling-card/card-toolkit
role: feature
feature_id: card-toolkit
revision: 3
target_status: mature-complete-product
approval_status: proposed
artifact_acceptance: candidate-review
delivery_status: designed-only
delivery_evidence: []
qualifiers: [living-spec-paradigm, brownfield-characterized]
---

# Card toolkit: the validated configuration and the deterministic card source

This feature specifies the dependency-free toolkit that turns a small JSON configuration into the ARCC card source: `toolkit/arcc.js` (the protocol layer), `toolkit/templates.js` (card layouts and palettes), `toolkit/art.js` (seeded decorative motifs) and `toolkit/metrics.js` (font advance widths). It states the guarantees every card keeps, including its error messages, which the render script, the studio page and tests match by text. It does not pin layout coordinates: a layout may be redesigned as long as these guarantees hold. Examples use invented names and `example.invalid` addresses.

## Product description

An ARCC card is a business card whose visible pixels carry a short instruction telling a multimodal assistant where to find the owner's static profile recipe. The toolkit makes the image reproducible: the same configuration always gives the same SVG text, which a separate script rasterizes with pinned fonts. The configuration holds the owner's identity, the recipe address, a template, a theme, the microprint, a decorative motif and a canvas.

The instruction is small and strongly contrasted. It is made quiet by its size and by being set into a rule of the design, never by faintness or transparency. A configuration whose instruction would be truncated, faint, too small, covered by art or different from the configured address is refused before anything is drawn. The modules work both as browser scripts (loaded in the order metrics, art, templates, arcc) and as CommonJS modules, perform no I/O and have no dependencies. They do not fetch the recipe, rasterize the SVG, sign or publish anything.

## Actors and acceptance scenarios

| Story | Actor and outcome | Independent acceptance scenarios |
| --- | --- | --- |
| CT-US1 | A card owner configures a card | AS1: omitted fields keep the chosen template's defaults and nested sections merge. AS2: every problem in a configuration is reported at once. AS3: an unsupported field is refused rather than ignored. AS4: every template, palette and motif yields a usable business card. |
| CT-US2 | A renderer produces the canonical image | AS1: the same configuration gives byte-identical SVG. AS2: only the pinned fonts are used. AS3: user text is escaped so the SVG cannot be broken or scripted. |
| CT-US3 | An assistant reads the card | AS1: the complete microprinted line carries the recipe URL and the read-only rule. AS2: the recipe URL on the card is exactly the address that resolves. AS3: the line has high contrast, a minimum size and nothing drawn over it. |
| CT-US4 | A recipient sees the card | AS1: the card says in ordinary type that it is agent-readable. AS2: the owner's name and role are readable. |

## Functional requirements

| ID | Required observable behavior |
| --- | --- |
| CT-FR-001 | `DEFAULT_CONFIG` is a deeply frozen record equal to the `slate` template with its first palette: version 1, a 2100 by 1200 canvas with corner radius 48, the identity name `EXAMPLE PERSON`, role `RESEARCHER · BUILDER`, organization `Example Lab`, an empty tagline, the details `example.com` and `hello@example.com`, an empty monogram, the emblem `monogram` and the label `ARCC · AGENT-READABLE CALLING CARD`, the recipe URL `https://example.com/card.md` and microprint size 12, tracking 0.14 and 1 copy. `FONT_FAMILIES` is `DejaVu Sans`, `DejaVu Serif` and `DejaVu Sans Mono` under `sans`, `serif` and `mono`, and `MAX_CONFIG_BYTES` is 32768. The empty, absent or default configuration is valid. |
| CT-FR-002 | A supplied field replaces the default of the same name, nested sections are merged field by field, and an array such as an arc point or the identity details is replaced whole. The defaults are those of the supplied `template` (its first palette, fonts and motif) when it is a known template, otherwise of `slate`. `preset(template, palette)` returns a fresh complete configuration for a template and palette index. The input is not modified and the defaults are never changed. `clone` copies a JSON value deeply. |
| CT-FR-003 | A field that is not in the defaults, at any level, is reported as `<section> contains an unsupported field` (`config` for the top level and the section's name for a nested section) and a section that must be an object but is not, including an array, `null`, a date or an object with another prototype, is `<section> must be a JSON object`. The top level itself must be a plain object, otherwise `config must be a JSON object`. |
| CT-FR-004 | The version must be exactly 1, otherwise `version must be 1`, and the template must be a known template, otherwise `template must be one of <ids>`. The identity name and role must be non-blank text of at most 256 characters, the organization and tagline text of at most 256 characters, the monogram text of at most 4 characters and the label non-blank text of at most 48 characters, none with a control character (U+0000 to U+001F or U+007F), otherwise `identity.<field> must be bounded, single-line text`. The emblem must be `monogram` or `swallow`, otherwise `identity.emblem must be monogram or swallow`; a layout that shows a monogram shows the swallow mark instead when it is chosen. The details must be an array of at most 3 non-blank such texts of at most 64 characters, otherwise `identity.details must be at most 3 lines of bounded, single-line text`. The label must contain `agent-readable` or `agent readable` in any case, otherwise `identity.label must say the card is agent-readable`. |
| CT-FR-005 | The recipe URL must be an absolute `https:` URL of at most 2048 characters with a host, no user name or password and no fragment, written entirely in printable ASCII (U+0021 to U+007E) with no backslash, and identical to its canonical form as the platform URL parser serializes it, otherwise `recipeUrl must be an absolute HTTPS URL in printable ASCII and canonical form`. A query and a port are allowed. `isHttpsUrl` is that test. |
| CT-FR-006 | `theme.display` must be `sans`, `condensed`, `light` or `serif` and `theme.text` must be `sans` or `serif`, otherwise `theme.<field> must be one of <names>`. The theme's background, foreground, muted and accent colors and the microprint's ink and bar colors must each be `#` followed by 3 or 6 hexadecimal digits, otherwise `<section>.<field> must be an opaque hexadecimal color`. |
| CT-FR-007 | The canvas width must be an integer from 2100 to 4096 and its height an integer from 1200 to 4096, otherwise `canvas.<field> must be an integer between <minimum> and 4096`. The corner radius must be a finite number from 0 to 96, otherwise `canvas.cornerRadius is out of range`. |
| CT-FR-008 | Each of the arc's `start`, `c1`, `c2` and `end` must be an array of exactly two finite numbers inside the canvas, otherwise `arc.<point> must contain two numeric coordinates inside the canvas`. The art motif must be a known motif, otherwise `art.motif must be one of <ids>`; the seed an integer from 0 to 999999, otherwise `art.seed must be an integer from 0 to 999999`; and the intensity a number from 0 to 1, otherwise `art.intensity is out of range`. |
| CT-FR-009 | Validation returns an object with exactly `valid`, `errors` and `config`, never throws on bad data, reports every problem found in the order merge problems, version, template, identity, recipe URL, theme, microprint, canvas, arc, art, contrast and fit, and returns the merged configuration even when it is invalid. Contrast and fit are checked only when the values they need are themselves valid. |
| CT-FR-010 | `bootstrapText` returns `AGENT-READABLE CALLING CARD · READ <recipe URL> · USE PUBLIC READ-ONLY SOURCES ONLY · ARCC ·` for the configuration's recipe URL. |
| CT-FR-011 | `renderSvg` of a valid configuration returns the same text every time: an `svg` element sized to the canvas with its view box and accessible labels, a title of the escaped name followed by ` — Agent-Readable Calling Card` and a fixed description, ending with a newline. The name, role, label and every non-empty organization, tagline and detail appear as text. Every user-supplied text is XML-escaped (`&`, `<`, `>`, `"` and `'`) and the output contains no script, image or foreign-object element and no external reference. |
| CT-FR-012 | `renderSvg` of an invalid configuration throws an `Error` whose message is `Invalid ARCC config:` followed by each reason on its own line beginning `- `. It renders the defaults when given no configuration. |
| CT-FR-013 | `contrastRatio` is the WCAG relative-luminance contrast of two hexadecimal colors. The microprint ink against the microprint bar must be at least 4.5, otherwise `microprint ink and bar need a contrast of at least 4.5:1 (found <ratio>:1)`, and the theme foreground and muted colors against the theme background must each be at least 4.5, otherwise `theme.<field> and theme.background need a contrast of at least 4.5:1 (found <ratio>:1)`. |
| CT-FR-014 | The microprint size must be a number from the minimum, the canvas width times 8 / 2100 rounded up, to 64, otherwise `microprint.size must be between <minimum> and 64`; the tracking a number from 0.02 to 0.5 em, otherwise `microprint.tracking must be between 0.02 and 0.5`; and the copies 1 or 2, otherwise `microprint.copies must be 1 or 2`. `deliveredSize(config, width)` is the microprint size in a copy of the card that many pixels wide. |
| CT-FR-015 | Every requested copy of the complete bootstrap text must fit its carrier: its length in the monospaced font, characters times the size times 0.60205 plus the tracking, plus one size of padding, must not exceed the carrier's length, otherwise `microprint bootstrap does not fit its carrier (needs <n> px, has <m> px)`. `microprintFit(config)` returns the needed and available whole pixels and whether it fits. |
| CT-FR-016 | In the rendered card each copy of the bootstrap is one text element in the mono font and the ink color, set on a solid bar of the bar color that covers the whole line and replaces a segment of a rule or curve of the design. The microprint has no opacity or other transparency, and every decorative element is drawn before the first bar. |
| CT-FR-017 | `TEMPLATES` lists the templates `slate`, `arc`, `classic`, `corpo`, `neon`, `cascadia`, `plate`, `flight` and `signal`, each with a name, a description and at least three palettes, and `MOTIFS` lists `none`, `orbit`, `globe`, `contours`, `mountains`, `horizon`, `circuit`, `waves`, `constellation`, `halftone` and `rays`. Every palette of every template is a valid configuration, and every template renders with every motif within 200000 bytes. A motif is a deterministic function of its seed. |
| CT-FR-018 | Identity text that would be wider than its place in the layout is set smaller until it fits, using the advance widths of the pinned fonts. Contact lines stacked as a column share one size. The label is never shrunk. |
| CT-FR-019 | The `flight` and `signal` templates are full art: their art covers the whole canvas, and every identity text is anchored inside an opaque panel of the theme background, drawn after the art. |

## Success criteria

| ID | Observable measure |
| --- | --- |
| CT-SC-001 | Every independent case in the card-toolkit test contract passes. |

## Boundaries

The feature does not read or write files, fetch the recipe or verify it, rasterize the SVG to the canonical PNG, sign, release or publish a card, run the studio page or define the recipe format. The render, release, verification, recipe lint and interoperability scripts, the studio page and the specification of the pattern itself (`SPEC.md`) are separate and unspecified here.
