# ARCC design notes

ARCC should look like an excellent contemporary calling card before anyone knows it is machine-readable.

The visual system has three jobs, in this order:

1. present a person's identity clearly to a human;
2. carry a durable agent bootstrap instruction;
3. leave the remaining visual space available for expressive design.

## The machine layer should be quiet, not hidden

The working treatment is **microprint set into a rule**. A line of the design (a bottom-edge rule, a frame edge, an arc) stops, continues as a solid bar carrying the text, and resumes. At viewing size it reads as part of the line; when zoomed it is plainly readable.

Make it quiet with size, not with faintness. In the [legibility probe](readability-probe.md) small text at high contrast survived recompression, and near-isoluminant text did not. The toolkit therefore requires opaque ink and bar at 4.5:1 or better and offers no opacity setting.

This is preferable to:

- metadata, which may be stripped;
- transparent or near-invisible text, which is lost in transfer and looks deceptive;
- steganographic perturbations;
- QR codes as the primary agent channel.

The machine instruction should be intentionally discoverable, and the card says in ordinary type that it is agent-readable.

## The arc

ARCC is pronounced **"arc."** The name supports a visual metaphor: a static card can resolve a profile that follows the arc of a career. The `arc` template carries the bootstrap on a curve that serves as motif, composition device and microprint channel. The metaphor is optional; ARCC is a compatibility pattern, not a mandatory visual brand.

## Templates and art

The toolkit ships nine layouts (`slate`, `arc`, `classic`, `corpo`, `neon`, `cascadia`, `plate`, and the full-art `flight` and `signal`), each with palettes, and seeded decorative motifs that can be combined with any of them. Layouts that show a monogram can show a swallow mark instead. Full-art layouts keep every identity text on an opaque panel and use the bootstrap as part of the picture: a flight trail or a driven route. Art is always drawn before identity text and microprint, so no motif can cover the bootstrap. Keep art clear of the identity text; contrast is checked against the flat background, not against whatever a motif places behind a word.

## Source and portable artifact

Recommended production flow:

```text
editable vector/source
        |
        v
high-resolution canonical PNG
        |
        +--> website embed
        +--> direct image URL
        +--> save/share/copy
        +--> optional QR destination
```

The vector source may contain richer structure, but the PNG must contain everything required for agent resolution.

## Animation

Animation is an enhancement, not part of the portability contract.

A website may animate the card or its surrounding presentation, for example:

- slow movement along the arc;
- restrained parallax;
- graph/network activity;
- subtle transition between static and resolved states.

Copying or saving the card should yield a stable static canonical frame.

## Human information density

The card should read as a business card: name first, then role, organization and at most three short details such as a domain, an email address or a place. Showing the domain in ordinary type also gives a reader a way to check a misread microprint URL. Avoid long URLs and QR codes as dominant elements. The richer profile belongs in the resolved recipe.

## Resolution and typography

The canonical renderer uses pinned DejaVu Sans, Serif and Mono TrueType files from `dejavu-fonts-ttf@2.37.3`, loads only those files and disables system-font lookup; the generated manifest records their package, license and file hashes. The browser Studio resolves the family names locally, with close fallbacks.

The probe's working numbers: 12 px microprint on a 2100 px card, ink and bar at 4.5:1 or better, a short URL. Prefer paths without look-alike characters (l, 1, I; O, 0; rn, m). Variables still to measure across assistants include tracking, curvature, repetition and phrasing.

## Accessibility

The human card should retain normal accessibility practices when embedded on the Web, including meaningful alt text in the surrounding page.

Alt text is not part of the ARCC machine contract because it does not survive image-only transfer.
