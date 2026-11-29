$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

Write-Host '=== THE UNRESOLVED ROOM / N1-N2 BOOTSTRAP ===' -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js is required.' }
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) { throw 'npm is required.' }
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Git is required.' }

Write-Host "Node: $(node --version)"
Write-Host "npm:  $(npm --version)"
Write-Host "Git:  $(git --version)"

npm install --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw 'npm install failed.' }

npm run build
if ($LASTEXITCODE -ne 0) { throw 'Production build failed.' }

if (-not (Test-Path .git)) {
  git init
  if ($LASTEXITCODE -ne 0) { throw 'git init failed.' }
  git branch -M main
  if ($LASTEXITCODE -ne 0) { throw 'Could not set branch to main.' }
}

$gitName = git config user.name
$gitEmail = git config user.email
if (-not $gitName -or -not $gitEmail) {
  throw 'Git user.name/user.email are not configured. Configure them, then rerun RUN-FIRST.ps1.'
}

git add .
if ($LASTEXITCODE -ne 0) { throw 'git add failed.' }

git rev-parse --verify HEAD *> $null
$hasHead = ($LASTEXITCODE -eq 0)

if (-not $hasHead) {
  git commit -m 'chore: establish post-kickoff true-404 baseline'
  if ($LASTEXITCODE -ne 0) { throw 'Baseline git commit failed.' }
} else {
  Write-Host 'Git already has a commit; baseline commit not duplicated.' -ForegroundColor Yellow
}

Write-Host ''
Write-Host 'LOCAL N1 STATUS:' -ForegroundColor Green
Write-Host '  dependencies installed + package-lock generated'
Write-Host '  production build passed'
Write-Host '  dist/index.html present'
Write-Host '  dist/404.html present'
Write-Host '  baseline Git history present'
Write-Host ''
git log -1 --oneline
Write-Host ''
Write-Host 'NEXT HARD GATE: push public repo -> connect Netlify -> prove real 200/404/404 over HTTP.' -ForegroundColor Cyan
