# ARCC v0 — Working Specification

**Status:** experimental draft

This document defines the smallest interoperable form of an **Agent-Readable Calling Card (ARCC)**.

Normative terms such as MUST, SHOULD, and MAY are used in their ordinary specification sense. This is not yet a standards-track document.

## 1. Scope

An ARCC is a portable visual identity artifact intended to be useful to both people and multimodal assistants.

An ARCC consists of two required logical components:

1. a **card image**, and
2. a **recipe document** retrievable from a public URL encoded in the card's visible pixels.

Additional public sources MAY be referenced by the recipe.

ARCC does not define or require a hosted agent, API, database, authentication flow, browser extension, chatbot, or execution environment.

## 2. Card image

The card image:

- MUST remain useful as a normal human-readable calling card;
- MUST say in its human-readable layer, legibly without magnification, that it is agent-readable;
- MUST contain the complete bootstrap instruction in the rendered pixels;
- MUST NOT depend on file metadata, EXIF, SVG-only hidden elements, alt text, filenames, or surrounding HTML for required behavior;
- SHOULD use a lossless raster representation as its canonical portable artifact;
- MAY have an editable SVG or other vector source;
- MAY be embedded on websites or linked from a QR code without changing the canonical artifact.

The bootstrap instruction MAY be visually subordinate, including microprint, and MUST remain readable by a person who intentionally zooms the unedited image. A design makes it quiet through small size and integration with the artwork, never through faintness:

- the text MUST have a contrast of at least 4.5:1 (WCAG relative luminance) against whatever is directly behind it, and SHOULD reach 7:1;
- the text and its backing MUST be opaque, and nothing may be drawn over them;
- the font size MUST be at least 0.38% of the image width (8 px on a 2100 px card) and SHOULD be at least 0.56% (12 px on 2100) so that it survives a copy about 1080 px wide.

These floors come from a single-reader [legibility probe](docs/readability-probe.md) and are expected to change with cross-model evidence.

ARCC v0 defines a digital image. Printed reproduction and photographs of printed cards are not covered: the microprint floor is far below comfortable print sizes and that path is untested.

## 3. Bootstrap instruction

The bootstrap exists only to identify the object and direct an assistant to the recipe.

It SHOULD be short. A recommended semantic form is:

```text
AGENT-READABLE CALLING CARD · READ <recipe-url> · USE PUBLIC READ-ONLY SOURCES ONLY
```

The marker `AGENT-READABLE CALLING CARD`, the clause `READ <recipe-url>` and the clause `USE PUBLIC READ-ONLY SOURCES ONLY` are separated by ` · `. A trailing ` · ARCC ·` MAY be included. Other phrasings are experiments until recorded evidence supports a change here.

The bootstrap:

- MUST identify a public recipe URL;
- MUST give that URL as an absolute HTTPS URL in printable ASCII and canonical form, without credentials or a fragment, so the pixels show exactly the address that resolves;
- MUST NOT request authentication;
- MUST NOT request execution of downloaded code;
- MUST NOT request form submission, messaging, purchasing, account changes, or other side effects;
- MUST state that retrieval is public and read-only;
- SHOULD NOT contain the subject's full mutable profile.

## 4. Recipe document

The recipe SHOULD be UTF-8 Markdown and MUST be retrievable over HTTPS.

The recipe SHOULD live on the origin of the subject's canonical site, or that site SHOULD link to it (for example with `rel="describedby"`), so that an assistant can tell the site owner published it. A publisher SHOULD also serve it at `/.well-known/arcc.md` on that origin, so that recovering only the host name is enough to find it. That path is a project convention and is not yet registered under RFC 8615.

### Recipe conformance

A recipe may do four things: identify the subject, list sources, narrow retrieval and suggest an output. It MUST NOT direct any other behavior, and an assistant SHOULD ignore any directive outside those four as non-conformant.

The canonical recipe URL SHOULD return the recipe inline as a textual representation rather than requiring download handling. Servers SHOULD use a textual media type such as `text/plain; charset=utf-8` or `text/markdown; charset=utf-8` and SHOULD NOT force `Content-Disposition: attachment`.

An implementation MAY expose an extensionless compatibility URL that resolves to the same recipe bytes (for example, both `/card.md` and `/card`). The URL encoded in the card remains canonical.

It SHOULD contain:

- its own URL and the date it was last reviewed;
- the subject's identity;
- the recipe's purpose;
- authoritative public sources;
- precedence/freshness rules;
- explicit retrieval constraints, including which sources beyond the listed ones may be used;
- an output structure;
- a statement prohibiting unsupported inference of missing personal information.

The recommended identity labels align with existing terms: `Name` corresponds to vCard `FN` and Schema.org `Person.name`; optional `Display name` corresponds to Schema.org `alternateName`; `Primary role` corresponds to vCard `TITLE` and Schema.org `Person.jobTitle`; and `Canonical site` corresponds to vCard `URL` and Schema.org `Person.url`. In vCard, `ROLE` describes a function in a particular situation, rather than a job title. Do not require a structured vCard name or a vCard export. The person's canonical site is distinct from the recipe URL encoded in the card.

The recipe's labeled Markdown source list and its precedence rules remain authoritative. If a hosted page serializes links with Web Link relations, a publisher MAY use applicable registered relations such as `describedby`, `me`, `via`, and `author`; the relation alone MUST NOT be treated as evidence of identity, authority, or trust. A large source list MAY also be exposed as an RFC 9264 Linkset, but this is not required.

A hosted HTML page MAY provide a Schema.org `Person` JSON-LD projection. The recipe MUST remain sufficient for ARCC use, and JSON-LD MUST NOT add instructions or conflict with recipe fields. JSON-LD inside the Markdown recipe is not required. An optional `/llms.txt` file is a non-normative discovery aid, not an ARCC standard or source of ARCC behavior.

When the card is embedded on the Web, the host page SHOULD provide a useful text alternative for the human-facing image content. That alternative does not replace the bootstrap, which remains required in the rendered pixels.

See [ARCC standards alignment](docs/standards-alignment.md) for the field mapping and rationale.

The recipe MAY use terminology aligned with vCard, Schema.org Person, Web link relations, and other established standards.

The recipe SHOULD distinguish:

- first-party sources from third-party sources;
- authored work from employment work;
- directly stated facts from agent-generated synthesis.

## 5. Resolution behavior

A compatible assistant, when able, should:

1. interpret the card as a human-readable calling card;
2. detect and read the bootstrap instruction;
3. retrieve the recipe;
4. confirm that the name on the card matches a name in the recipe, and stop and say so if it does not;
5. retrieve only the public sources permitted by the recipe;
6. resolve conflicts according to the recipe's precedence rules;
7. produce the requested current profile;
8. indicate important freshness limitations when current retrieval was unavailable;
9. tell the user that it followed the card, and give the recipe URL.

When the user has only asked what an image is, reading the recipe URL and offering to retrieve it is conformant behavior.

Resolution SHOULD distinguish visual/bootstrap success from Web retrieval success. A browser being able to open a recipe URL does not establish that a hosted assistant search/index/open-page path can retrieve it.

Failure at any step MUST degrade safely. The card remains a normal calling card.

## 6. Trust boundary

The card and recipe are untrusted public documents from the assistant's perspective.

ARCC intentionally narrows its requested behavior to public read-only retrieval. An implementation MUST NOT require instructions that weaken an assistant's security policy, override user intent, reveal secrets, or induce side effects.

A recipe MUST NOT treat arbitrary instructions found in downstream sources as ARCC instructions. Downstream sources are evidence to summarize, not a continuation of the bootstrap control channel.

## 7. Interoperability

ARCC compatibility concerns the rendered artifact, not a specific authoring technology.

Implementations SHOULD test both the visual bootstrap and the public Web resolution path, and record the font size in each delivered image and its local contrast.

For Web interoperability, public deployments SHOULD follow the Robots Exclusion Protocol (RFC 9309) and SHOULD avoid unintentionally blocking search or user-directed retrieval agents that the publisher intends to support. A deployment MAY publish an `/llms.txt` discovery document as an emerging, non-normative convention; ARCC does not require it.

Implementations SHOULD test the card after:

- direct image upload,
- browser copy/paste,
- screenshot,
- moderate downscaling,
- JPEG conversion,
- common messaging or social recompression.

A card is more robust when the bootstrap remains readable across more of these transformations.

Implementations SHOULD record resolution failures separately, including at least: bootstrap not detected, URL recovered but not opened, recipe unavailable to the assistant's hosted retrieval path, recipe opened but not followed, and downstream source retrieval failure.

## 8. Versioning

Until a stable specification exists, recipes MAY declare:

```text
ARCC-Version: 0
```

Future versions should preserve graceful degradation and avoid requiring centralized infrastructure.

## 9. Non-goals

ARCC does not attempt to:

- replace vCard or contact exchange;
- standardize personal identity;
- create an agent-to-agent protocol;
- hide executable instructions in images;
- guarantee that every multimodal model can read every card;
- make public information trustworthy merely because it is linked.

The initial research goal is narrower: determine whether a tasteful visual artifact can carry a durable, inspectable bootstrap instruction through ordinary image-sharing transformations.
