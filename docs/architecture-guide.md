# ARCC · Make a card and follow the text on its arc

The card carries a short, visible instruction and a URL. A separate
Markdown file at that URL can describe which public sources to consult
for a current profile. You can try the design and read the example recipe
entirely offline.

## Make a test card

1. Open [Studio](../toolkit/studio/index.html) from the downloaded repository
   in a modern browser. Keep the surrounding folders intact so the page can
   load [the SVG generator](../toolkit/arcc.js). No server or install is needed.
2. Set **Name** to `EXAMPLE STUDIO`. Leave **Public recipe URL** at
   `https://example.com/card.md`. This placeholder is printed on the card.
   The editor never has to fetch it.
3. Look for **Preview is valid.** Select **Save config**, **Download SVG**
   and **Download PNG**. With the default canvas you get `card.json`, an
   editable `card.svg` and a 2100 × 1200 pixel `card.png`.
4. Open the PNG and zoom in. Try to transcribe the entire URL and
   “USE PUBLIC READ-ONLY SOURCES ONLY” from the arc. Adjust **Microprint size**
   and **Letter spacing** if the text is faint or the last words disappear.
5. Select **Reset**, then **Load config** and open the saved JSON. Your
   changed name should reappear. A rejected URL needs an absolute HTTPS
   address without credentials or a fragment. If an import fails, compare
   the file with the [example configuration](../toolkit/card.example.json)
   and check that it fits the 32 KiB limit.

## What produces the image?

```mermaid
flowchart TD
    Studio["Studio controls"] --> Config["Card configuration"]
    Json["Saved JSON"] --> Config
    Config --> Generator["Validate and generate SVG"]
    Generator --> Browser["Browser preview and PNG"]
    Generator --> CLI["CLI with pinned fonts"]
    CLI --> Files["SVG, canonical PNG and manifest"]
    Browser --> Reader["Reader inspects the pixels"]
    Files --> Reader
    Reader -.->|If available| Recipe["Published Markdown recipe"]
    Recipe --> Sources["Declared public sources"]
```

Both routes use `validateConfig` and `renderSvg` in
[arcc.js](../toolkit/arcc.js). The generator puts `bootstrapText` on an
SVG `textPath`. Studio uses the browser's fonts and canvas. The
[command-line renderer](../scripts/render-card.js) loads pinned font files,
renders with resvg and records hashes in `card.manifest.json`. See
[canonical rendering](../toolkit/README.md#canonical-rendering) for the
locked dependencies and output directory. The three render outputs do
not include a recipe.

## Follow the card as a reader

Open the [sample recipe](../examples/minimal/card.md) locally in place of
visiting the placeholder URL. Compare it with the [template](../templates/card.md).
The author chooses which sources can support which claims. A recipient can
read the card as it stands. A browsing assistant can consult public sources
when asked, cite what it can verify and leave gaps explicit. Reading a card
does not grant permission to sign in, execute code or submit forms.

## Check the generator offline

With Node.js 18 or later, run this from the repository root. This subset
uses built-in modules and the local generator, so it needs no npm install.

```sh
node --test tests/toolkit.test.js
```

Expect seven passing [tests](../tests/toolkit.test.js), including stable SVG
output, visible recipe text and rejection of invalid configurations. If
Node cannot find the test file, run the command beside [package.json](../package.json).
Check [interoperability](../tests/interoperability.md) separately for
image-only reading and web retrieval. Neither follows from a valid SVG.
[Release verification](release-verification.md) covers the separate question
of whether a reviewed bundle can be reproduced.
