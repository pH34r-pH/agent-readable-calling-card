# Verified ARCC release bundles

## ARCC project card

The [project card](https://ph34r-ph.github.io/agent-readable-calling-card/card.png)
points to the [project recipe](https://ph34r-ph.github.io/agent-readable-calling-card/card.md).
The site root also serves the files in `releases/project/` at their relative paths,
including [release.json](https://ph34r-ph.github.io/agent-readable-calling-card/release.json)
and [release.sig](https://ph34r-ph.github.io/agent-readable-calling-card/release.sig).
Obtain the approved public key, revision and manifest pins independently from a
trusted checkout. A key fetched from the site alone cannot authenticate the site.

Run `npm ci` and `node scripts/project-pages.js stage` from a clean checkout with
no existing `_site` directory. Pull requests exercise the same staging check.
Only a push to main uploads the verified site to Pages. After deployment,
`node scripts/project-pages.js check` compares the live files with the release.
This checks delivery and rendering. It makes no claim about an assistant's ability
to read the pixels or interpret the recipe.

Before **2027-03-28 22:35 UTC**, review the recipe and README snapshot again.
The initial recipe observation covers the approved local bytes. The separate
post-deployment check records what the live URL actually served. To renew, use
`toolkit/card.project.json` and `toolkit/card.project.md` from a reviewed commit,
follow the staging and signing steps below, then update the bundle and pins in
`scripts/project-pages.js` together. Preserve the reviewed commit in Git history.
Keep the project signing key offline from CI. Expiry blocks new deployments and
verification. It does not remove previously deployed files from Pages.

## Preparing a release

Keep each card release in a dedicated staging directory. Use a clean checkout of
the reviewed Git revision and install the locked Node dependencies with `npm ci`.
Retain the approved configuration as `card.json` and the exact recipe bytes as
`card.md` in a separate reviewed input directory.

When a recipe cites sources reviewed for the release, retain the exact public
snapshots as `sources/<name>.md` or `sources/<name>.txt`. A reviewer checks which original
URLs are authoritative, which bytes were retrieved, the observed recipe redirect,
the time of each observation, and when each observation needs refresh. Keep the
reviewed input and staging directories read-only to other processes. The stage
and verification commands use local files and treat recipe and source text as data.
Publication approval comes from the protected release process.

## Stage the reviewed inputs

Write `stage-plan.json` in the reviewed input directory. Use UTF-8 JSON with two
spaces of indentation and a final LF. Include `schemaVersion`,
`sourceRevision`, `issuedAt`, `expiresAt`, `recipe`, and `sources` as described
below. Add a `configuration` object with `file` and `sha256`. The file label is
the relative path to the configuration in the reviewed source, using forward
slashes. Its digest binds the exact staged `card.json` bytes.

Obtain the SHA-256 of the reviewed plan and full Git revision independently.
Choose a new bundle directory under an existing staging parent.

```sh
node scripts/stage-release.js "$ARCC_REVIEWED_INPUTS" "$ARCC_REVIEWED_PLAN_SHA" \
  "$ARCC_REVIEWED_SHA" "$ARCC_BUNDLE"
```

The command checks the tracked checkout, plan, source and recipe bytes before
creating the bundle. The approved `card.json` must also match the configuration
file in the reviewed Git revision. It generates `card.svg`, `card.png`, and
`card.manifest.json` with the existing renderer. It writes `release.json`
last and emits a `prepared-unsigned` receipt that binds the plan and release
manifest. The plan stays with the reviewed inputs. The signature is added
separately by the approved signer.

The exported `stageRelease(inputs, pin, revision, destination, now, checkout)`
requires the reviewed checkout root as its last argument. The CLI uses its
own repository root. Both paths check that HEAD matches the reviewed revision,
the index matches HEAD and tracked working files match the index. A missing
checkout or a different committed configuration stops staging before any
bundle is written. A prepared bundle is unsigned. Keep its approval, signing
and publication decisions separate.

## Release manifest version 1

The stager writes `release.json` as UTF-8 JSON with two spaces of indentation
and a final LF. Use lowercase hexadecimal SHA-256 values over exact bytes.
Record timestamps in UTC with millisecond precision. The root record has these
fields.

| Field | Required value |
| --- | --- |
| `schemaVersion` | `1` |
| `sourceRevision` | The full 40-character Git SHA of the approved source |
| `issuedAt`, `expiresAt` | The release validity window |
| `recipe` | `url`, `redirectTarget`, `sha256`, `observedAt`, and `freshUntil` |
| `sources` | Up to 16 records with `file`, `url`, `sha256`, `observedAt`, and `freshUntil` |
| `renderManifestSha256` | Digest of the canonical renderer's `card.manifest.json` |
| `transformations` | `["layout-reconstruction:svg-v1", "layout-reconstruction:raster-v1"]` |

Use canonical HTTPS URLs without credentials or fragments. The recipe URL must
match the card configuration. Use `null` for `redirectTarget` when the canonical URL
serves the recipe directly. Version 1 supports a single reviewed same-origin
redirect. The staged recipe bytes must be those served by its destination. Refresh
observations when their `freshUntil` time arrives, even if the bundle's signature
has a longer validity window.

The approved publication signer uses an Ed25519 key kept outside the checkout. The
detached signature covers the exact manifest bytes. Set the bundle and signing
key paths in the signer's shell before running this command.

```sh
openssl pkeyutl -sign -rawin -inkey "$ARCC_SIGNING_KEY" \
  -in "$ARCC_BUNDLE/release.json" -out "$ARCC_BUNDLE/release.sig"
```

See the [OpenSSL signing reference](https://docs.openssl.org/3.6/man1/openssl-pkeyutl/).

Before publication, the release operator verifies that signature with an approved
public key and source SHA obtained separately from the bundle.

```sh
node scripts/verify-release.js "$ARCC_BUNDLE" "$ARCC_TRUSTED_PUBLIC_KEY" "$ARCC_REVIEWED_SHA"
```

A passing command prints the reviewed source SHA and signed manifest digest. It
checks the sealed file inventory and current validity, then rebuilds the SVG and PNG
using the pinned renderer and fonts. Publish only the exact bundle associated with
the receipt. Complete the [HTTPS readback](#verify-the-served-recipe) during
protected promotion. Pages is configured for workflow publication. A signed
card release requires an approved workflow that verifies the staged bundle before
publication.

## Verify the served recipe

Obtain the approved release manifest digest and HTTPS deployment origin
independently of the bundle. Use the bare canonical origin form
`https://example.org`, without a trailing slash, path, credentials, query, or
fragment. The verifier rejects other forms before making a network request.
After the release operator deploys the candidate, run the readback against
the exact signed bundle.

```sh
node scripts/verify-web-release.js "$ARCC_BUNDLE" "$ARCC_TRUSTED_PUBLIC_KEY" \
  "$ARCC_REVIEWED_SHA" "$ARCC_APPROVED_MANIFEST_SHA" "$ARCC_DEPLOYMENT_ORIGIN"
```

The command first verifies the signature, local renderer, reviewed
revision, manifest digest and freshness. It requests the canonical recipe
and follows a single same-origin redirect only when the signed release
lists that destination. A passing response is HTTP 200 with inline UTF-8
text and the exact signed recipe digest. Retain the JSON receipt
with the private promotion evidence. Record the browser and assistant
observations separately using the
[interoperability plan](../tests/interoperability.md).

## Verify the served card image

Obtain the exact canonical HTTPS image URL independently as part of the
approved promotion. Against the same signed bundle and approved digest, run:

```sh
node scripts/verify-web-card.js "$ARCC_BUNDLE" "$ARCC_TRUSTED_PUBLIC_KEY" \
  "$ARCC_REVIEWED_SHA" "$ARCC_APPROVED_MANIFEST_SHA" "$ARCC_APPROVED_CARD_URL"
```

The command requires a direct HTTP 200 `image/png` response without redirects,
limits the response size, and compares its SHA-256 with the PNG identity in
the signed render manifest. Retain its JSON receipt with the promotion evidence.
This establishes the observed image bytes at that URL, not browser rendering,
assistant readability, source truth, or authorization to publish.

## Transformation evidence

| Transformation | Evaluator and decision | Required evidence |
| --- | --- | --- |
| Pixel recovery | A reviewer compares the reader's image-only result with labeled reference spans. Score exact matches, substitutions, and misses for each image variant. | Exact image digest, transformation parameters and version, reader identity and version, labeled spans, and raw recovered spans |
| Web resolution | An observer exercises one named retrieval surface and checks successful resolution against the expected destination, inline text response, and exact recipe bytes. Score each surface independently. | Requested URL, observed redirect, status, media type and disposition, exact response digest where bytes are available, observation time, and the retrieval surface and version |
| Layout reconstruction | The release verifier rebuilds the SVG and PNG with the pinned renderer and compares both files byte for byte. | Signed release digest, verified render manifest digest, configuration and output digests, and renderer and font identities from the render manifest |
| Factual synthesis | A reviewer checks each factual statement against a cited excerpt from a current, admitted source. Record unsupported, stale, or misattributed statements. | Each statement and its finding, exact source URL and excerpt, snapshot digest, observation time and freshness, and reviewer identity |
| Model-assisted generation | An evaluator identified separately from the generating model checks fidelity to the specified task and identifies which passages are quotes, paraphrases, or generated material. | Model and evaluator identities, exact input and output digests, task or rubric version, source excerpts for attributed material, and the fidelity findings |

Record a result, evaluator identity, evaluation time, and retained evidence for each
trial. Use an inconclusive result when required observations are missing. For
example, a surface that cannot expose response bytes can record a retrieval
observation with the digest unavailable. An exact byte match requires response bytes.
An output can have several evidence records. A passing observation applies only
to its own transformation and exact inputs. See the
[interoperability test profile](../tests/interoperability.md) for the trial setup.

To retain layout-reconstruction evidence, run the release check with the optional flag.

```sh
node scripts/verify-release.js "$ARCC_BUNDLE" "$ARCC_TRUSTED_PUBLIC_KEY" "$ARCC_REVIEWED_SHA" --layout-evidence
```

The JSON receipt includes a `layoutEvidence` record with the verification time,
the `byte-match` result, and the SHA-256 digest of the rebuilt render manifest.
Retain the receipt alongside the signed release and its `card.manifest.json`, which
contains the exact configuration, output, renderer, and font identities. Keep live
retrieval observations and reviewer assessments linked to their own inputs.
