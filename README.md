# ARCC — Agent-Readable Calling Card

![ARCC — A calling card that connects people and agents.](docs/assets/hero.png)

**A calling card that follows the arc of your career.**

ARCC is an open pattern for business cards that work at two scales:

1. **Human-readable:** a visually designed calling card with ordinary identifying information.
2. **Agent-readable:** subtle, visible-in-the-pixels instructions tell a multimodal assistant where to find a static profile recipe.
3. **Static by design:** the card and recipe are ordinary public files. ARCC requires no app, API, account, chatbot, MCP server, or hosted agent.

A person can save, share, embed, screenshot, or paste the card into the AI assistant they already use. When the assistant can read the embedded bootstrap instruction and browse the web, it can retrieve the recipe and assemble a current profile from declared public sources.

> The image stays stable. The public profile it resolves can change with the arc of a career.

## Why a calling card?

Traditional calling cards were portable identity artifacts: something small enough to leave behind, useful without infrastructure, and meaningful before any further conversation happened. ARCC keeps that property while adding an agent-readable layer.

ARCC is intentionally **not** an A2A Agent Card and does not advertise a remote agent endpoint. The recipient's existing assistant is the renderer.

## Core design

```text
human sees card
     |
     v
+--------------------------+
| canonical image          |
|                          |
| name / role / identity   |
| visual design            |
| microprint bootstrap     |
+------------+-------------+
             |
             | agent reads visible instruction
             v
       public card.md
             |
             | declares sources + rules + output shape
             v
   ordinary public endpoints
             |
             v
      current profile
```

The canonical portable artifact SHOULD be a lossless raster image such as PNG. SVG is useful as an editable source, but metadata or invisible SVG-only content MUST NOT be required for interoperability.

## Make a card

![ARCC card templates](docs/assets/templates.png)

ARCC includes a small **software-defined design toolkit** rather than requiring a particular design application.

### No-code / local-first

Open [`toolkit/studio/index.html`](toolkit/studio/index.html) in a modern browser.

The Studio requires no account, API key, build step, or hosted service. Pick one of nine templates, including two full-art designs,, a palette and a motif, enter your details, and watch the live readouts for microprint contrast, fit and survival. Export JSON configuration, SVG, or a convenience PNG.

### Reproducible canonical render

With Node.js installed:

```sh
npm ci
npm run render
```

The reference renderer uses SVG as the source of truth and `resvg-js` for the canonical PNG path. It loads pinned DejaVu TrueType files from `dejavu-fonts-ttf@2.37.3`, with system-font lookup disabled, and writes a manifest containing font/license provenance and SHA-256 hashes.

### Write the recipe

Start from [`templates/card.md`](templates/card.md), follow [`templates/README.md`](templates/README.md), and check it with `node scripts/lint-recipe.js card.md card.json`.

### Design with an AI agent

The repo also ships [`skills/arcc-designer/SKILL.md`](skills/arcc-designer/SKILL.md), following the open Agent Skills format. It has a coding agent edit configuration or layout source, render, inspect the actual output and revise.

The software-defined-art research and rationale are in [`research/software-defined-art.md`](research/software-defined-art.md).

## Repository layout

```text
README.md  SPEC.md  CONTRIBUTING.md
docs/        design, standards, web deployment, release verification, probe results
templates/   recipe template and authoring guide
examples/    minimal card and recipe
toolkit/     arcc.js, templates.js, art.js, metrics.js, card.example.json, studio/
scripts/     render, recipe lint, interoperability probe, release staging and verification
tests/       unit tests and the interoperability plan
spec/ build/ living specification of the card toolkit
skills/      arcc-designer
research/    software-defined art, cross-assistant study
governance/  repository profile
```

## Minimal bootstrap

An ARCC card carries a short instruction in visible pixels. It may be microprinted into a border or other graphic element, but it should remain inspectable when zoomed.

A minimal bootstrap can be as small as:

```text
AGENT-READABLE CALLING CARD · READ https://example.com/card.md · USE PUBLIC READ-ONLY SOURCES ONLY
```

The bootstrap is **not** a hidden prompt. ARCC makes it quiet with small, high-contrast type set into a rule of the design, never with faint or transparent text, steganography, metadata or adversarial prompt-injection techniques. See the [legibility probe](docs/readability-probe.md).

## The recipe

The hosted recipe is a static Markdown document. It identifies the subject, lists authoritative public sources, gives retrieval constraints, and defines how an assistant should present the resulting profile.

Serve the canonical recipe as inline UTF-8 text over HTTPS; do not require browser download handling. An extensionless compatibility route such as `/card` may resolve to the same recipe as `/card.md`.

For public Web discovery, use ordinary standards first: an RFC 9309 `robots.txt` that does not block the retrieval agents you intend to support. An optional `/llms.txt` can advertise the canonical recipe to tools that implement that emerging convention. ARCC does not require a hosted agent or an A2A/MCP capability manifest.

See [`templates/card.md`](templates/card.md).

## Design principles

- **Useful without AI.** The card should still be an excellent human business card.
- **Pixels are the contract.** Required machine instructions survive metadata loss.
- **No running service.** Hosting static files is enough.
- **Read-only retrieval.** A card must not ask an assistant to authenticate, submit forms, execute code, or perform side effects.
- **Inspectable instructions.** Machine-readable text may be visually quiet, but should not be deceptive.
- **First-party sources first.** Recipes should prefer authoritative public sources and distinguish facts from inference.
- **Freshness is resolved, not embedded.** Current information belongs at public sources, not permanently in the card image.
- **Graceful failure.** If an assistant cannot browse or cannot read the bootstrap, the card remains a normal calling card.
- **Standards before invention.** Where practical, ARCC should align with existing identity and Web standards rather than define competing semantics.
- **Source before pixels.** Visual changes should remain reproducible in editable SVG/code rather than becoming one-off raster generations.
- **Look before declaring success.** Agent-authored visual changes should be rendered and inspected before they are considered complete.

More detail is in [`SPEC.md`](SPEC.md) and [`docs/design.md`](docs/design.md).

## Interoperability target

A successful ARCC implementation should continue to work, as far as practical, after common transformations:

- original image upload,
- browser copy/paste,
- screenshot,
- downscaling,
- messaging-app recompression,
- JPEG conversion.

The initial test plan is documented in [`tests/interoperability.md`](tests/interoperability.md). It now scores visual bootstrap recovery separately from hosted Web resolution: a URL can be correctly recovered from the pixels yet remain unavailable through a particular assistant's search/open-page infrastructure.

## Status

**Experimental / pre-specification.** ARCC now includes a reference authoring toolkit, but both the visual design and interoperability profile remain research targets. The design may change substantially as we collect evidence from current multimodal assistants and real image-sharing pipelines.

## License

Apache License 2.0. See [`LICENSE`](LICENSE).
