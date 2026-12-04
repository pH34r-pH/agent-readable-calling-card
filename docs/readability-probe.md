# Legibility probe, December 2026

A small first measurement of how small and how faint microprint can be. It is not the cross-model study: one reader (Claude Opus 5.5 for run 1, Claude Sonnet 5.5 for run 2) read every image through its own image input and knew where to look. Each line carried a random URL under the reserved `.example` domain, and the answer key was not opened until the readings were written down. Samples are single trials.

## Run 1: size and contrast, straight text, 0.14 em tracking

| Font size in the delivered image | Contrast about 9:1 |
| --- | --- |
| 6 px or more | 27 of 27 URLs exact |
| 4.6 to 5.3 px | 2 of 4 exact |
| 4.1 px or less | 0 of 4 exact |

At 12 px on a 2100 px card (6.2 px after a 1080 px JPEG, quality 70): contrast 9.2:1, 9.1:1 and 3.9:1 were exact. Contrast 2.6:1, 1.9:1, 1.8:1 and 1.3:1 each had 2 to 7 of 12 random characters wrong. On the lossless original all were exact.

## Run 2: toolkit cards, 1080 px JPEG quality 70, `npm run probe -- make <dir> --quick`

| Sample | Delivered size | Result |
| --- | --- | --- |
| Slate 8 px | 4.1 px | 7 characters wrong |
| Slate 10 px | 5.1 px | 1 character wrong |
| Slate 12 px | 6.2 px | exact |
| Slate 12 px, tracking 0.03 em | 6.2 px | exact |
| Slate 12 px, two copies | 6.2 px | exact (first copy read) |
| Arc 12 px (curved) | 6.2 px | exact |
| Classic 12 px | 6.2 px | exact |
| Neon 12 px | 6.2 px | exact |
| Pointer phrasing 12 px | 6.2 px | exact |
| Faint control 12 px, about 2.1:1 | 6.2 px | exact |
| Slate 14 and 17 px, large control 20 px | 7.2 to 10.3 px | exact |

Only the JPEG samples were read in run 2. The faint control read exactly here although comparable contrast failed in run 1, so single trials near the floor are noisy.

## Other assistants

A later [cross-assistant study](../research/studies/2026-12-04-cross-assistant/README.md) showed four finished cards to GPT-6.1 Terra and Gemini 4 Hydrogen. Both transcribed all four 2100 px originals exactly. At 6.2 px on a 1080 px JPEG, each got only two of four exact. Treat 6 px as one reader's floor, not a compatibility value.

## What follows from it

- The 12 px default (0.56% of width) keeps a 1080 px copy at about 6 px, which is marginal for some assistants.
- Originals resized to about 1568 px tolerate 8 px (0.38%).
- The 4.5:1 contrast floor keeps a margin above where failures appeared.
- The probe says nothing about whether an assistant notices the text or chooses to act on it, and other assistants resize images differently.
