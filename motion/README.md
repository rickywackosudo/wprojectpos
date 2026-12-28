# Motion film (55 s)

The source of the W.PROJECT film: seven pages on cutting mats, 2560 x 1440 at 60 fps, drawn frame by frame on a canvas.
Every frame is a pure function of time, so any moment can be drawn on its own and the render can be split over several browsers.

| Page | Time (s) | File |
| --- | --- | --- |
| Opening | 0 - 4 | `src/pages.js` |
| The Craft / The Art / The Precision | 4 - 16 | `src/pages.js` |
| The Process | 16 - 23.5 | `src/pages.js` |
| The Final Touch (photo roll with a small running total of works) | 23 - 50 | `src/result.js` |
| Closing | 50 - 55 | `src/closing.js` |

Timeline and transitions: `src/film.js`. Mat: `src/mat.js`. Block letters: `src/type.js`. Shared drawing: `src/core.js`. Bending of the
mask, hands and ribbon: `src/warp.js`.

## The work folder

Photos and supplied artwork are **not** in this repository. They live in a work folder outside it:

```
<work>/assets/    mask, airbrush, tweezers layers, grunge, grain (png), logo.svg, cbl.json, text.json
<work>/photos/    001.jpg ... and photos.json, written by tools/photos/run.py
```

`tools/assets/` holds the scripts that made `assets/`: `cutout.py` (background removal), `mask_retouch.py`, `layers.py`, `tweezers_layers.py`, `texts.py`
(text to outlines), `textures.py`, `logo.py`.

## Photos

```
python tools/photos/run.py <originals: folder or zip> <photo work folder> <work> --counts photos.counts.json --isnet isnet-general-use.onnx
```

The originals are only read. The cutting mat works like a grey card: it is the same object in every photo, so it shows how the light
falls off, how strong it is and what tint it has (`light.py`). Every photo is evened out, all green mats and all grey mats get one
colour each, the painted bodies keep theirs, and empty mat around the bodies is trimmed. New photos are added by running it again.

`photos.counts.json` holds the number of works in photos that show more than one (`pcs`), the photos that were checked and show one
(`checked`), photos to leave out (`skip`), the real total of works when it is higher than what the photos show (`total`: the count then runs
faster and ends exactly there), the first and last three of the roll, and photos that keep a fixed frame (`full`).

## Stills and render

```
node tools/shot.mjs <work> <out folder> film@25.5 film@48 --full
node tools/render.mjs <work> film.mp4 --fps 60 --jobs 4 --crf 17
```

Parts can be rendered on their own with `--from` and `--to` (0-23, 23-50.6 and 50.6-55 fit the page changes) and joined with ffmpeg's
concat demuxer, so a new photo only needs the middle part again.

## Glass style

`src/glass.js` draws slides 1 and 2 on frosted glass: `--glass` in `shot.mjs` and `render.mjs` turns it on. Its lettering comes from
`tools/assets/texts_glass.py`, which takes any two font files. Hubot Sans Expanded and Archivo Expanded stand in for the licensed fonts.

## Clean style

`src/contour.js` draws slides 1 and 2 as a contour map: `--clean` in `shot.mjs` and `render.mjs`. The lines are level lines of a distance
field that starts at the words, the silhouette of the mask and the ART IN MOTION line. Lettering: `tools/assets/texts_clean.py` (Inter Tight, DM Mono).

## Drawn letter sets

`tools/assets/letters.py` draws two sets of headline letters (only the characters of slides 1 and 2) for the original style: `--slit` and
`--blade` in `shot.mjs`. They stand in for two licensed display fonts and are meant for previews.

## Sizes

Headlines are block letters drawn in `src/type.js`. Every letter keeps one proportion (width .8 of the height); only the size changes and it
stays within an eighth from slide to slide (`SIZE` in `src/pages.js`). THE always starts at the same height. Strips are 112 px on slides 2 to 5
and 124 px on slides 6 and 7, and the small line under them is always .3 of that (`strip()` in `src/core.js`). All words: `tools/assets/texts.py`.

## The mascot

On the photo page the mascot plays the client's own green screen clip. `tools/clip.py <video> <work>/clip` keys the green out, adds the white
border and writes one transparent frame per video frame; the colours of the figure stay as they are. `src/guest.js` places it: it is slapped on
at second 25, plays once and leaves on the last column. Without `<work>/clip` the page simply has no mascot.

Its speech bubbles are folded paper strips after the client's sketch and say thank you in seven languages, one at a time on the gestures of the clip: `SAY` in `src/guest.js` holds the times and
colours, `c1` to `c7` in `tools/assets/texts.py` the words.
White paper with coloured dots is the default; `--warna` in `shot.mjs` and `render.mjs` draws coloured paper with dark shading and white letters.

`src/mascot.js` can also draw the mascot's 3D file (`<work>/assets/maskot.glb`) live with ink lines and halftone; only the test page `mascot` uses it.

## Upright picture

`node tools/shot.mjs <work> <out folder> portrait@0 --portrait --full` saves the closing page as a 1440 x 2560 picture (9:16), set anew for the tall
format in `closingPortrait()` in `src/closing.js`.
