---
schema_version: 1
document_id: agent-readable-calling-card/card-toolkit
role: feature
feature_id: card-toolkit
revision: 1
target_status: mature-complete-product
approval_status: proposed
artifact_acceptance: candidate-review
delivery_status: designed-only
delivery_evidence: []
qualifiers: [living-spec-paradigm, brownfield-characterized]
---

# Card toolkit: the validated configuration and the deterministic SVG source

This feature characterizes the dependency-free toolkit that turns a small JSON configuration into the canonical ARCC card source. It describes `toolkit/arcc.js` as it behaves today, including its error messages, which the render script, the studio page and tests match by text. Examples use invented names and `example.invalid` addresses.

## Product description

An ARCC card is an image whose visible pixels carry a short instruction telling a multimodal assistant where to find the owner's static profile recipe. The toolkit makes the image reproducible: the same configuration always gives the same SVG text, which a separate script rasterizes with pinned fonts. The configuration holds the owner's name, role and label, the recipe address, a theme, a canvas and the curve along which the instruction is microprinted.

Everything the toolkit accepts is bounded and checked before anything is drawn, so a card cannot embed script, an unbounded canvas, an address that is not a plain HTTPS URL or a font the renderer does not ship. The module works both as a browser script (`window.ARCC`) and as a CommonJS module, performs no I/O and has no dependencies. It does not fetch the recipe, rasterize the SVG, sign or publish anything; those belong to the render and release scripts.

## Actors and acceptance scenarios

| Story | Actor and outcome | Independent acceptance scenarios |
| --- | --- | --- |
| CT-US1 | A card owner configures a card | AS1: omitted fields keep their defaults and nested sections merge. AS2: every problem in a configuration is reported at once. AS3: an unsupported field is refused rather than ignored. |
| CT-US2 | A renderer produces the canonical image | AS1: the same configuration gives byte-identical SVG. AS2: only the pinned fonts are accepted. AS3: user text is escaped so the SVG cannot be broken or scripted. |
| CT-US3 | An assistant reads the card | AS1: the microprinted line carries the recipe URL and the read-only rule. AS2: the recipe URL is an absolute HTTPS address without credentials or a fragment. |

## Functional requirements

| ID | Required observable behavior |
| --- | --- |
| CT-FR-001 | `DEFAULT_CONFIG` is a frozen record with version 0, a 2100 by 1200 canvas with corner radius 72, the identity `EXAMPLE PERSON`, `RESEARCHER · BUILDER` and `ARCC · AGENT-READABLE CALLING CARD`, the recipe URL `https://example.com/card.md`, the theme colors `#101319`, `#f4f5f7`, `#bfc7d5` and `#d6dbe3` with the fonts `DejaVu Sans` and `DejaVu Sans Mono`, and the arc from `[170, 905]` through `[560, 640]` and `[1450, 640]` to `[1930, 290]` with stroke 2, microprint size 17, letter spacing 2.4 and opacities 0.35 and 0.82. `FONT_FAMILIES` holds the two font names and `MAX_CONFIG_BYTES` is 32768. The empty, absent or default configuration is valid. The module exports exactly `DEFAULT_CONFIG`, `FONT_FAMILIES`, `MAX_CONFIG_BYTES`, `bootstrapText`, `clone`, `isHttpsUrl`, `mergeDeep`, `renderSvg` and `validateConfig`. |
| CT-FR-002 | A supplied field replaces the default of the same name, nested sections are merged field by field, and an array such as an arc point is replaced whole. The input is not modified and the defaults are never changed. `clone` copies a JSON value deeply. |
| CT-FR-003 | A field that is not in the defaults, at any level, is reported as `<section> contains an unsupported field` (`config` for the top level and the section's name for a nested section) and a section that must be an object but is not, including an array, `null`, a date or an object with another prototype, is `<section> must be a JSON object`. The top level itself must be a plain object, otherwise `config must be a JSON object`. |
| CT-FR-004 | The version must be exactly 0, otherwise `version must be 0`. Each of the identity name, role and label must be text of at most 256 characters with no control character (U+0000 to U+001F or U+007F), and the name and role must not be blank, otherwise `identity.<field> must be bounded, single-line text`; an empty label is allowed. |
| CT-FR-005 | The recipe URL must be an absolute `https:` URL of at most 2048 characters with a host, no whitespace, backslash or control character, no user name or password and no fragment, otherwise `recipeUrl must be an absolute HTTPS URL`. A query and a port are allowed. `isHttpsUrl` is that test. |
| CT-FR-006 | The theme's font family must be exactly `DejaVu Sans` and its mono family exactly `DejaVu Sans Mono`, otherwise `theme.fontFamily must be "DejaVu Sans" for canonical rendering` or `theme.monoFamily must be "DejaVu Sans Mono" for canonical rendering`. Each of the background, foreground, muted and microprint colors must be text of the form `#` followed by 3, 4, 6 or 8 hexadecimal digits in either case, otherwise `theme.<field> must be a hexadecimal color`. |
| CT-FR-007 | The canvas width must be an integer from 2100 to 4096 and its height an integer from 1200 to 4096, otherwise `canvas.<field> must be an integer between <minimum> and 4096`. The corner radius must be a finite number from 0 to half the smaller canvas side (the default side when a dimension is itself invalid), otherwise `canvas.cornerRadius is out of range`. |
| CT-FR-008 | Each of the arc's `start`, `c1`, `c2` and `end` must be an array of exactly two finite numbers, the first from 0 to the canvas width and the second from 0 to the canvas height, otherwise `arc.<point> must contain two numeric coordinates inside the canvas`. The microprint size must be from 1 to 256, the stroke width from 0 to 256, the letter spacing from -64 to 256 and the two opacities from 0 to 1, all finite numbers, otherwise `arc.<field> is out of range`. |
| CT-FR-009 | Validation returns an object with exactly `valid`, `errors` and `config`, never throws on bad data, reports every problem found in the order the sections are checked (merge problems first, then version, identity, recipe URL, fonts, colors, canvas, arc points and arc values) and returns the merged configuration even when it is invalid. |
| CT-FR-010 | `bootstrapText` returns `AGENT-READABLE CALLING CARD · READ <recipe URL> · USE PUBLIC READ-ONLY SOURCES ONLY · ARCC ·` for the configuration's recipe URL. |
| CT-FR-011 | `renderSvg` of a valid configuration returns the same text every time: an `svg` element sized to the canvas with its view box and the accessible labels, a title of the escaped name followed by ` — Agent-Readable Calling Card`, a fixed description, the background rectangle with the corner radius, the arc path (`M x y C x y, x y, x y`), the same path stroked at the muted color, the name at (170, 410) in size 104, the role at (176, 505) in size 38, the label at (176, 1040) in size 24, the microprinted bootstrap text along the arc in the mono font and a circle of radius 7 at the arc's end, ending with a newline. Every user-supplied text and color is XML-escaped (`&`, `<`, `>`, `"` and `'`), and the output contains no script or image element. |
| CT-FR-012 | `renderSvg` of an invalid configuration throws an `Error` whose message is `Invalid ARCC config:` followed by each reason on its own line beginning `- `. It renders the defaults when given no configuration. |

## Success criteria

| ID | Observable measure |
| --- | --- |
| CT-SC-001 | Every independent case in the card-toolkit test contract passes. |

## Boundaries

The feature does not read or write files, fetch the recipe or verify it, rasterize the SVG to the canonical PNG, sign, release or publish a card, run the studio page or define the recipe format. The render and release scripts, the verification tools and the specification of the pattern itself (`SPEC.md`) are separate and unspecified here.
