# ChromaField Studio 3.0

A Windows creative workspace for procedural vector designs and mixed raster artwork.

## Start

Download ChromaFieldStudio.exe from the v3.0.0 release. Windows with .NET Framework 4.x is required. The executable is unsigned.

The welcome screen offers eight collections and a list of recently saved projects. Choose a collection to start, or open a .chroma file to resume.

## Design tools

- Generate Spark, Orbit, Bloom, Prism, Halftone, Ribbon, Confetti, and Rosette designs with repeatable seeds.
- Browse the resource library and insert collections as editable shapes.
- Add text, import PNG/JPEG/BMP/GIF images, and move layers on the canvas.
- Edit shape size, rotation, opacity, fill and linear gradients. Text is rendered as vector outlines.
- Reorder, duplicate, hide, and delete layers. Undo and redo are available.
- Save editable .chroma projects and export SVG, PNG, or multi-size ICO. SVG exports embed imported images.

## ChatGPT image handoff

Choose ChatGPT image prompt, edit the prompt, and confirm. The app copies it and opens ChatGPT in your browser. Generate the image there, save it locally, then select Import image in Studio. This requires a separate ChatGPT session and does not generate images inside Studio or access your ChatGPT subscription.

## Build

On Windows with the .NET Framework compiler available, run:

~~~powershell
.\build-desktop.ps1
~~~

The build compiles ChromaStudio.cs and StudioExtras.cs. Run the executable with --self-test to check generation, rendering, SVG, and window initialization.

## Scope

The editor supports basic vector shapes, text outlines and raster layers. It does not yet support freehand paths, advanced typography, live collaboration, or an integrated AI image API. The original browser studio remains in index.html.
