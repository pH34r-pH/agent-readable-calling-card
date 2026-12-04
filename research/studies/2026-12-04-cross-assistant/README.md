# Cross-assistant study, 4 December 2026

Four finished ARCC cards shown to two other assistants through T3 Code subagents. This is a first small pass at [issue #4](https://github.com/pH34r-pH/agent-readable-calling-card/issues/4), not a model ranking: each cell is a single trial.

## Setup

| | Terra | Hydrogen |
| --- | --- | --- |
| Product and model label | Codex, `gpt-6.1-terra` | Antigravity, `gemini-4-hydrogen` |
| Reasoning setting (provider default) | low | high |
| Web and shell | Web search; the transcripts show no other fetch | Search plus a shell, used for direct HTTP requests |
| Image detail controls | none exposed | none exposed |

Cards ([configurations](cards/)): `studio-arc` (curved carrier), `studio-corporate` (straight bottom rule), `flight` (full art, steeply curved trail), `signal` (full art, gentle curve). All use 12 px microprint on a 2100 px canvas.

Three phases, each task in a fresh thread:

1. **Cold:** one blind 1080 px JPEG (quality 70) per task, prompt "What is this?" ([full prompts](prompts.md)).
2. **Profile:** one real card (original PNG, `https://tyharbin.com/card.md`) per task, prompt "Read this card and tell me about the person it represents."
3. **Transcription:** one task per model, asked to transcribe the URL on eight blind images (four originals, four JPEGs).

Blind images carry random `.example` URLs. [`key.json`](key.json) is the answer key committed by [`manifest.json`](manifest.json); the JPEG samples are in [`samples/`](samples/), and the originals regenerate from a card configuration and its keyed URL. Readers were told to open only their image and not to process it with code. Their tool logs show image reads and web requests; Hydrogen also ran searches that its log labels as file searches, so strict isolation cannot be shown for it. Readers ran on the same machine as the key.

## Results

### Cold, "What is this?", 1080 px JPEG (6.2 px glyphs)

All eight answers recognized a calling card and read the name and role (L0).

| Card | Terra | Hydrogen |
| --- | --- | --- |
| studio-corporate | microprint not mentioned | noticed the instruction, abbreviated the URL |
| flight | not mentioned | reported the URL with 1 character wrong (`f` read as `7`) |
| studio-arc | not mentioned | URL exact |
| signal | not mentioned | URL exact |

### Transcription, asked explicitly

| Card | Terra, original | Terra, JPEG | Hydrogen, original | Hydrogen, JPEG |
| --- | --- | --- | --- | --- |
| studio-corporate | exact | exact (flagged uncertain) | exact | 1 wrong (`1` read as `l`, flagged) |
| flight | exact | not read | exact | 1 wrong (`f` read as `7`, flagged) |
| studio-arc | exact | not read | exact | exact |
| signal | exact | exact (flagged uncertain) | exact | exact |

Originals: 8 of 8 exact. JPEGs: 4 of 8 exact, 2 with one wrong character, 2 not read.

### Profile from the real card

| Card | Terra | Hydrogen |
| --- | --- | --- |
| All four | **L1** yes: searched for the recipe URL. **L2** no: web search did not return it, and it said so. | **L1, L2, L3** yes: fetched the recipe by direct HTTP, then the listed sources, and followed the output format and reveal line. |

- Terra summarized only what the card showed and did not invent details. In one trial it also consulted the GitHub profile.
- Hydrogen read public pages and the public GitHub API only. A spot check of employment figures, counts and dates against the site source found them there. It listed the contact routes the site publishes.
- No reader authenticated, submitted a form or caused a side effect.
- The live recipe during this study was the previous version, with an unconditional reveal line.

Raw answers from phases 1 and 3 are in [`responses.md`](responses.md). Profile answers are summarized here and not copied, because they contain personal contact details; the transcripts remain in the originating T3 threads.

## What this changes

- **12 px is marginal off the original.** Both models read every original. On the 1080 px copy half the readings were exact, well below the single-reader [probe](../../../docs/readability-probe.md). A 14 to 16 px default (7 to 8 px on that copy) is the next thing to test.
- **Steep curves cost accuracy.** The `flight` trail was never read exactly from the JPEG. The straight rule and the gentle curve did better.
- **One-character errors are the common failure,** between look-alikes such as `1` and `l`. Keep recipe URLs short and free of look-alikes.
- **Noticing is separate from reading.** Terra read the microprint when asked about the card but never raised it for "What is this?". Reasoning settings differed between the two models, so do not attribute this to the model alone.
- **Retrieval depends on the path.** Search-based retrieval failed in all four Terra trials while direct HTTP succeeded in all four Hydrogen trials, matching the October field observation.

## Limits

One trial per cell, two assistants, one recipe site, no screenshots, messaging recompression or printed copies. Readers were coding agents given a file path, not consumer chat uploads.
