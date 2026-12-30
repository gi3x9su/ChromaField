$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $compiler)) { $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe' }
$build = Join-Path $root 'glass-build'
New-Item -ItemType Directory -Force $build | Out-Null
$iconTool = Join-Path $build 'MakeStarIcon.exe'
& $compiler /nologo /target:exe /reference:System.Drawing.dll "/out:$iconTool" (Join-Path $root 'MakeStarIcon.cs')
if ($LASTEXITCODE -ne 0) { throw 'Star icon compilation failed' }
& $iconTool $build
if ($LASTEXITCODE -ne 0) { throw 'Star icon rendering failed' }
$html = [IO.File]::ReadAllText((Join-Path $root 'glass-studio.html'))
$css = [IO.File]::ReadAllText((Join-Path $root 'glass-studio.css'))
$html = $html.Replace('<link rel="stylesheet" href="glass-studio.css">', "<style>$css</style>")
foreach ($name in @('glass-motion.js','glass-optics.js','glass-grade-gpu.js','glass-grading.js','glass-formats.js','glass-providers.js','glass-editor.js','glass-ui.js')) {
    $js = [IO.File]::ReadAllText((Join-Path $root $name)).Replace('</script','<\/script')
    $html = $html.Replace(('<script src="' + $name + '"></script>'), ('<script>' + $js + '</script>'))
}
$star = [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $build 'glass-star.png')))
$html = $html.Replace('glass-star.png', ('data:image/png;base64,' + $star))
$bundle = Join-Path $build 'glass-studio.bundle.html'
[IO.File]::WriteAllText($bundle, $html, (New-Object Text.UTF8Encoding($false)))
$output = Join-Path $root 'ChromaFieldStudio.exe'
$ico = Join-Path $build 'glass-star.ico'
& $compiler /nologo /target:winexe /optimize+ /main:GlassLauncher /reference:System.Windows.Forms.dll,System.Drawing.dll,System.Xml.dll,System.Core.dll "/win32icon:$ico" "/resource:$bundle,ChromaGlassWorkspace" "/out:$output" (Join-Path $root 'ChromaStudio.cs') (Join-Path $root 'StudioExtras.cs') (Join-Path $root 'GlassLauncher.cs')
if ($LASTEXITCODE -ne 0) { throw 'Studio compilation failed' }
Write-Output "Built $output"
