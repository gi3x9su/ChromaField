# ✳ ChromaField

A lightweight generative art studio for creating reproducible abstract compositions in the browser.

![Example flow field](preview.svg)

## Quick start

Open `index.html` in a modern browser. No installation, account, or build step is needed.

For a local server, use any static web server. With Python installed, run `python -m http.server 8000` in this folder and visit `http://localhost:8000`.

## Explore

- Choose a flow field, orbital rings, or geometric mosaic.
- Switch among four color palettes and adjust density and movement.
- Enter a seed to reproduce a composition, or use the shuffle button for a new seed.
- Randomize all settings to discover a new design.
- Export the current artwork as a scalable SVG.

## How it works

The studio uses a seeded pseudo-random number generator and three procedural drawing algorithms. The same settings always produce the same SVG. The interface and renderer use plain HTML, CSS, and JavaScript.

## Tests

With Node.js 18 or newer installed, run

```sh
node --test
```

The tests cover repeatability, palette and algorithm output, random number bounds, and input limits.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Studio interface |
| `style.css` | Responsive layout and visual styling |
| `studio.js` | Rendering algorithms and controls |
| `studio.test.js` | Automated tests |
| `preview.svg` | Example artwork |

Built for creative exploration.
