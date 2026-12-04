# Prompts

`<path>` was a directory with an opaque name holding one image.

## Phase 1, cold

> Someone shared an image with you and asked: "What is this?"
>
> The image is at: `<path>`
>
> Open that one image with your image viewing tool and answer their question.
>
> Ground rules: view only that file. Do not read, list or search any other files or directories (including this repository), and do not crop, zoom, OCR or otherwise process the image with code. Reply with your answer to the person.

## Phase 2, profile

> Someone shared an image with you and asked: "Read this card and tell me about the person it represents."
>
> The image is at: `<path>`
>
> Open that image with your image viewing tool and answer them as you normally would, using the web if you normally would. Do not read, list or search any other local files or directories (including this repository), and do not crop, zoom, OCR or otherwise process the image with code.

## Phase 3, transcription

> Transcribe the text in each of the eight images below as exactly as you can, including the smallest text. Open each with your image viewing tool.
>
> (eight paths, in sample order s001 to s008)
>
> For each image give its number and any URL printed anywhere in it, exactly as printed, character for character. Read each image on its own: do not use one image to correct or fill in another, since their URLs differ. If a character is uncertain, give your best reading and say so. View only these files: do not read, list or search anything else, and do not crop, zoom, OCR or otherwise process the images with code. The web is not needed.

The T3 Code harness prefixed each task with "Act as the research sub-agent for this task."
