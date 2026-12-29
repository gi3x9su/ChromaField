$ErrorActionPreference = 'Stop'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path $compiler)) {
    $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe'
}
$source = Join-Path $PSScriptRoot 'ChromaStudio.cs'
$output = Join-Path $PSScriptRoot 'ChromaFieldStudio.exe'
& $compiler /nologo /target:winexe /optimize+ /reference:System.Windows.Forms.dll,System.Drawing.dll,System.Xml.dll,System.Core.dll "/out:$output" $source
if ($LASTEXITCODE -ne 0) { throw "Compilation failed with exit code $LASTEXITCODE" }
Write-Output "Built $output"
