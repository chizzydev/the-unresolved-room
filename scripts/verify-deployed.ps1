param(
  [Parameter(Mandatory=$true)]
  [string]$BaseUrl
)

$ErrorActionPreference = 'Stop'
$BaseUrl = $BaseUrl.TrimEnd('/')
$nonce = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
$shallow = "/proof-$nonce-missing"
$nested = "/proof-$nonce/nested/missing"

function Probe([string]$Path) {
  $uri = "$BaseUrl$Path"
  $response = Invoke-WebRequest -Uri $uri -Method Get -SkipHttpErrorCheck -MaximumRedirection 0
  [pscustomobject]@{
    Path = $Path
    Status = [int]$response.StatusCode
    HasMarker = $response.Content -match 'REQUEST NOT FOUND'
    Uri = $uri
  }
}

$results = @(
  Probe '/'
  Probe $shallow
  Probe $nested
)

$results | Format-Table -AutoSize

$pass = (
  $results[0].Status -eq 200 -and
  $results[1].Status -eq 404 -and $results[1].HasMarker -and
  $results[2].Status -eq 404 -and $results[2].HasMarker
)

$receipt = [ordered]@{
  checked_at_utc = [DateTimeOffset]::UtcNow.ToString('o')
  base_url = $BaseUrl
  root_status = $results[0].Status
  shallow_path = $results[1].Path
  shallow_status = $results[1].Status
  shallow_custom_404 = $results[1].HasMarker
  nested_path = $results[2].Path
  nested_status = $results[2].Status
  nested_custom_404 = $results[2].HasMarker
  result = $(if ($pass) { 'PASS' } else { 'FAIL' })
}

$downloads = Join-Path $HOME 'Downloads'
if (-not (Test-Path $downloads)) { $downloads = (Get-Location).Path }
$out = Join-Path $downloads "The-Unresolved-Room-N2-HTTP-Proof-$nonce.json"
$receipt | ConvertTo-Json | Set-Content -Encoding utf8 $out

Write-Host "Receipt: $out"
if (-not $pass) { throw 'N2 HTTP truth gate FAILED. Do not begin championship UI.' }
Write-Host 'N2 HTTP truth gate: PASS (200 / 404 / 404 with custom page marker)' -ForegroundColor Green
