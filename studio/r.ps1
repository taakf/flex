param([string]$Poses, [string]$Ids = "", [string]$Mode = "sheet", [string]$Out, [int]$Size = 512, [int]$Samples = 24, [int]$Frames = 30)
# Renders poses with Blender. Set $env:BLENDER to blender.exe first.
$t = Get-Date
$Out = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Out); $Poses = (Resolve-Path $Poses).Path   # Blender needs full paths
& ($env:BLENDER ?? "blender") -b "$PSScriptRoot/body.blend" --python-exit-code 3 --python "$PSScriptRoot/render.py" -- $Poses --ids $Ids --mode $Mode --out $Out --size $Size --samples $Samples --frames $Frames 2>&1 | Select-String -Pattern '^(DONE|FLIPS|GPU off|Error|Traceback|  File|unknown|\w*Error|\w+: )' | ForEach-Object { $_.Line }
"seconds: " + [math]::Round(((Get-Date) - $t).TotalSeconds, 1)
