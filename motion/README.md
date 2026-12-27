# Motion film (55 s)

The source of the W.PROJECT film: seven pages on cutting mats, 2560 x 1440 at 60 fps, drawn frame by frame on a canvas.
Every frame is a pure function of time, so any moment can be drawn on its own and the render can be split over several browsers.

| Page | Time (s) | File |
| --- | --- | --- |
| Opening | 0 - 4 | `src/pages.js` |
| The Craft / The Art / The Precision | 4 - 16 | `src/pages.js` |
| The Process | 16 - 23.5 | `src/pages.js` |
| The Result (photo roll with a small running total of works) | 23 - 50 | `src/result.js` |
| Closing | 50 - 55 | `src/closing.js` |

Timeline and transitions: `src/film.js`. Mat: `src/mat.js`. Block letters: `src/type.js`. Shared drawing: `src/core.js`. Bending of the
mask, hands and ribbon: `src/warp.js`.

## The work folder

Photos and supplied artwork are **not** in this repository. They live in a work folder outside it:

```
<work>/assets/    mask, airbrush, tweezers layers, grunge, grain (png), logo.svg, cbl.json, text.json
<work>/photos/    001.jpg ... and photos.json
```

`tools/assets/` holds the scripts that made `assets/`: `cutout.py` (background removal), `mask_retouch.py`, `layers.py`, `tweezers_layers.py`, `texts.py`
(text to outlines), `textures.py`, `logo.py`.

## Photos

```
python tools/photos.py <originals> <work>/photos --counts counts.json
```

The originals are only read. Every copy gets its own tone curve so all photos end up equally bright, then a square crop around the
body. `counts.json` maps a file name to the number of bodies in the photo (`{"IMG_0001.jpg": 2}`); the graph adds these up. A photo
without an entry counts as 1, and the script says how many are missing. `--preview` marks stand-in photos on screen.

## Stills and render

```
node tools/shot.mjs <work> <out folder> film@25.5 film@48 --full
node tools/render.mjs <work> film.mp4 --fps 60 --jobs 4 --crf 17
```
