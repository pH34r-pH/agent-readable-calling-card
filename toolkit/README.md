# ARCC toolkit

The toolkit turns ARCC into a small software-defined design environment.

It has two entry points:

- **Studio:** a zero-build browser editor for people who do not want to write code.
- **Agent Skill:** a portable workflow that teaches a coding agent how to design and refine ARCC graphics through rendered evidence.

Both work on the same underlying representation: structured configuration plus ordinary SVG.

## Open the studio

Open `toolkit/studio/index.html` in a modern browser. No install, account, API key or local server is required.

The studio lets you:

- pick a template from a live gallery, then a palette and a decorative motif;
- shuffle the motif seed and set its strength;
- edit name, role, organization, tagline, contact lines, monogram or swallow mark, and disclosure;
- choose the display and text typefaces and every color;
- set microprint size, tracking, colors and a second copy, with live contrast, fit and survival readouts and a magnified view;
- import and export JSON configuration, and download SVG or PNG.

Downloads are disabled while the configuration breaks a rule, and the studio says which. The browser preview uses installed DejaVu fonts or close fallbacks, so it can differ slightly; the CLI render is canonical.

## Rules every card keeps

- The whole bootstrap fits its rule or curve; a longer URL or larger size is refused.
- Microprint ink and bar are opaque with a contrast of at least 4.5:1. Name and secondary colors meet the same ratio against the background.
- Microprint is at least 8 px on a 2100 px canvas (12 px by default).
- The recipe URL is printable ASCII in canonical HTTPS form.
- The card says it is agent-readable.
- Art never covers the microprint.

Configurations are version 1. Version 0 files are refused: start from a template and copy your identity and recipe URL across.

The configuration accepts canvases from 2100 × 1200 up to 4096 × 4096 pixels. JSON imports are capped at 32 KiB and colors are opaque hexadecimal.

## Canonical rendering

With Node.js installed:

```sh
npm ci
npm test
npm run render
```

This renders `toolkit/card.example.json` into `dist/card.svg`, `dist/card.png`, and `dist/card.manifest.json`. The canonical PNG uses the pinned DejaVu Sans, Serif and Mono TrueType files from `dejavu-fonts-ttf@2.37.3`. The renderer passes only those files to `resvg-js` and disables system-font loading. The manifest records the renderer version, font package and license provenance, per-file font hashes, configuration hash, and output hashes.

For publication, collect those files with the reviewed recipe and use
[signed release verification](../docs/release-verification.md).

Render another config:

```sh
node scripts/render-card.js path/to/card.json dist
```

PNG output uses `@resvg/resvg-js`. The font package contains the DejaVu font files and their license. The DejaVu fonts are based on Bitstream Vera; the package includes the Bitstream Vera and Arev license notices, with DejaVu changes in the public domain. No font binaries are copied into this repository.

## Design with an agent

The repository includes `skills/arcc-designer/SKILL.md`, following the open Agent Skills format.

A compatible coding agent can use that skill to:

1. understand the current card and requested change;
2. edit configuration and/or SVG construction;
3. render the result;
4. visually inspect it;
5. critique the actual render;
6. revise and repeat.

The skill treats the ARCC bootstrap as a protocol layer that must survive artistic changes.

## Why configuration *and* SVG?

Configuration gives nontechnical users a stable surface for common changes. New layouts go in `toolkit/templates.js` and new motifs in `toolkit/art.js`. A layout describes decoration, identity text and where the microprint rule goes; `toolkit/arcc.js` draws the microprint itself, last.

## Living specification

The toolkit (`toolkit/arcc.js`, `templates.js`, `art.js`, `metrics.js`) is described in [`spec/features/card-toolkit/index.md`](../spec/features/card-toolkit/index.md), with `build/card-toolkit/plan.md` and `tests.md` beside it and `onboarding.json` recording the mapping. The pattern's own specification (`SPEC.md`), the scripts and the studio keep their existing documentation and tests as authority. Change mapped behavior spec-first: edit the specification, then the plan and test contract, then a failing test, then the code. The `toolkit` workflow checks the specification layout and onboarding record.
