# ChromaField Prism Studio 4.0

![ChromaField luminous prism star](glass-star.png)

A Windows icon and image workspace with a WebGL optical interface, editable artboards, image generation adapters, and a preserved Windows Forms editor.

## Start on Windows

Download `ChromaFieldStudio.exe` from the [releases page](https://github.com/gi3x9su/ChromaField/releases). The unsigned executable requires .NET Framework 4.x. It opens the bundled workspace in Microsoft Edge app mode when Edge is installed, or in the default browser. The original desktop editor remains available with `ChromaFieldStudio.exe --native`.

Choose a format on the welcome screen, add shapes or images in Elements, and use Layers to edit and reorder them. Drag the canvas to position a layer, use the wheel to zoom, and Alt-drag to pan. Open Windows Preview to inspect icon sizes and create independent size overrides. Export produces PNG, JPEG, WebP, SVG, ICO, or an uncompressed ZIP of icon frames and an ICO.

Save downloads a `.glass.json` project. Open also imports original `.chroma` projects. The workspace attempts local recovery using browser storage. Save a project file to keep a durable copy.

## Studio features

- WebGL optical compositor samples the artwork beneath floating controls, with rounded edge displacement, a narrow chromatic rim, directional highlights, and adaptive tint. A 2D fallback remains usable without WebGL.
- Day, night, and system appearance, studio backdrops, custom backdrop uploads, optical controls, reduced-motion support, optional sound, and a magnifying, reorderable dock.
- Multiple artboards, format presets, custom dimensions, shape and text layers, curved text, image masks, gradient backgrounds, blend modes, grouping labels, and undo/redo.
- Windows context illustrations and independent 16–256 px icon overrides. ICO contains PNG frames at 16, 24, 32, 48, 64, 128, and 256 px, with selectable sizes.
- Non-destructive global and layer grades include tone and colour controls, three colour wheels, an eight-channel HSL mixer, editable curves, imported 3D `.cube` LUTs, grain, vignette, and an RGB histogram.
- Common grading adjustments use a WebGL shader when available. Complex grades use a CPU pipeline.
- The original browser generator and Windows Forms source remain in the repository.

## AI Studio

Open AI Studio, select OpenAI or Gemini, and enter your own provider API key. Keys remain in memory for the open session and are excluded from saved projects. Select a model ID, style, aspect ratio, and optional references. Generate or compare providers after reviewing the confirmation. API usage may incur separate charges. A ChatGPT subscription does not supply an API key.

The OpenAI adapter supports generation and reference-image edits, including a painted PNG mask. Gemini supports text and image references. Painted masks are only sent to OpenAI. Use the local demo when no key is available. Provider availability, model IDs, supported parameters, and browser cross-origin policies can vary. The model field is editable.

Provider references

- [OpenAI image generation](https://developers.openai.com/api/docs/guides/image-generation)
- [Gemini image generation](https://ai.google.dev/gemini-api/docs/image-generation)

## Build and verify

On Windows with .NET Framework 4.x and Node.js installed, run

~~~powershell
npm run check
npm test
powershell -NoProfile -ExecutionPolicy Bypass -File .\build-desktop.ps1
.\ChromaFieldStudio.exe --self-test
.\ChromaFieldStudio.exe --check-bundle
~~~

The build uses the .NET Framework C# compiler, generates the star icon, bundles the workspace into the executable, and leaves the original editor available. No npm packages are required.

For browser development, run `npm run dev` and open [the studio](http://127.0.0.1:8765/glass-studio.html). The original browser interface is in `index.html`.

## Source map

| Files | Purpose |
| --- | --- |
| `glass-studio.html`, `glass-studio.css`, `glass-ui.js` | Workspace and controls |
| `glass-optics.js`, `glass-motion.js` | Optical compositor, motion and dock |
| `glass-editor.js`, `glass-formats.js` | Artboards, rendering, project import and export |
| `glass-grading.js`, `glass-grade-gpu.js` | CPU and GPU colour processing |
| `glass-providers.js` | Image provider adapters |
| `MakeStarIcon.cs`, `glass-star.png`, `glass-star.ico`, `glass-star.svg` | Star identity |
| `GlassLauncher.cs`, `build-desktop.ps1` | Windows packaging |
| `ChromaStudio.cs`, `StudioExtras.cs` | Original Windows editor |
| `glass.test.cjs`, `glass-check.cjs`, `studio.test.js` | Automated checks |

## Current limits

The workspace uses Canvas 2D compositing for shape cutouts and intersections. These operations do not produce editable boolean vector paths. SVG exports retain simple vector shapes and embed a raster image for effects, text, or complex compositions. The Windows previews are illustrative. Browser GPU support and performance depend on the device. The full range of live provider requests and visual behaviour require manual testing with a supported browser and a valid API key.
