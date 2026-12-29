# ChromaField Studio 2.0

A Windows desktop icon editor for procedural designs and manual vector editing.

## Run

Download `ChromaFieldStudio.exe` from the v2.0.0 release and open it on Windows. The app uses the .NET Framework 4.x Windows Forms runtime. The executable is unsigned, so Windows may display a publisher warning.

## Design

1. Choose Spark, Orbit, Bloom, or Prism and a palette in Generative lab.
2. Enter a seed and select Generate icon, or choose Random variation.
3. Select a layer in the layer list or click it on the artboard. Drag to move it.
4. Adjust geometry, rotation, opacity, fill, and optional linear gradient in Inspector.
5. Add shapes, duplicate or reorder layers, hide layers, and undo changes.
6. Save a `.chroma` project to continue editing later. Export SVG, PNG, or a multi-size Windows ICO.

The artboard uses a 512-unit coordinate system. PNG export size is adjustable from 16 to 4096 pixels. ICO includes 16, 32, 48, 64, 128, and 256 pixel images. The checkerboard indicates transparency.

## Build from source

On Windows with the .NET Framework compiler installed, run:

```powershell
.\build-desktop.ps1
```

The script compiles `ChromaStudio.cs` into `ChromaFieldStudio.exe`. To run the built-in generation, rendering, and window initialization checks, launch the executable with `--self-test` and inspect its exit code.

## Scope

The editor currently supports basic vector shapes and linear gradients. It does not include typography tools, freehand pen editing, collaboration, or a template marketplace.

The original browser studio remains available in `index.html`.
