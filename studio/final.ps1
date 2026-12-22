param([string]$Ids, [int]$Size = 560)
# The final pictures of some exercises: rendered one after the other and packed into the app. About 30 seconds each on a good graphics card.
$out = "$PSScriptRoot/out/final"
foreach ($id in $Ids.Split(',')) {
  $log = & "$PSScriptRoot/r.ps1" -Poses "$PSScriptRoot/poses_all.py" -Ids $id -Out $out -Mode final -Size $Size -Samples 32 -Frames 0 2>&1 | Out-String
  if (($log -match 'Traceback') -or -not (Test-Path "$out/$id/warm.png")) { "$id NOT RENDERED"; $log; continue }
  python "$PSScriptRoot/pack.py" $out "$PSScriptRoot/../public/ex" $id
}
