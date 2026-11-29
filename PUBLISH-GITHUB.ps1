param(
  [string]$Name = 'the-unresolved-room'
)

$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
  throw 'GitHub CLI (gh) is not installed. Create an empty public repo in GitHub, then add it as origin and push main.'
}

gh auth status
if ($LASTEXITCODE -ne 0) { throw 'GitHub CLI is not authenticated.' }

git remote get-url origin *> $null
$hasOrigin = ($LASTEXITCODE -eq 0)

if ($hasOrigin) {
  Write-Host 'origin already exists; pushing main.'
  git push -u origin main
  if ($LASTEXITCODE -ne 0) { throw 'git push failed.' }
} else {
  gh repo create $Name --public --source . --remote origin --push
  if ($LASTEXITCODE -ne 0) { throw 'GitHub repository creation/push failed.' }
}

Write-Host 'Public GitHub repository push complete.' -ForegroundColor Green
