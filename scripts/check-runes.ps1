Set-Location $PSScriptRoot\..
$files = Get-ChildItem -Recurse -File -Path src | Where-Object { ($_.Extension -in '.ts','.js') -and ($_.Name -notlike '*.svelte.*') }
$pattern = '\$state\b|\$derived\b|\$effect\b|\$props\b|\$bindable\b'
$hits = $files | Select-String -Pattern $pattern -CaseSensitive:$false -ErrorAction SilentlyContinue
if ($null -eq $hits) {
  Write-Output 'NO_HITS'
  exit 0
}
$hits | Select-Object -First 400 | ForEach-Object {
  $line = $_.Line
  if ($null -eq $line) { $line = '' }
  Write-Output ($_.Path + ':' + $_.LineNumber + ': ' + $line.Trim())
}
