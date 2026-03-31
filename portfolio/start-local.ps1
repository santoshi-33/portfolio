# Run the Angular dev server on http://127.0.0.1:4200
# Requires Node.js LTS: https://nodejs.org/

$ErrorActionPreference = "Stop"

# Refresh PATH (picks up Node after a fresh install without restarting the terminal)
$env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" +
  [System.Environment]::GetEnvironmentVariable("Path", "User")

$candidates = @(
  "$env:ProgramFiles\nodejs\node.exe",
  "${env:ProgramFiles(x86)}\nodejs\node.exe",
  "$env:LOCALAPPDATA\Programs\nodejs\node.exe"
)

foreach ($p in $candidates) {
  if (Test-Path $p) {
    $dir = Split-Path $p -Parent
    $env:Path = "$dir;$env:Path"
    break
  }
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host ""
  Write-Host "Node.js was not found. Install the LTS version, then run this script again:" -ForegroundColor Yellow
  Write-Host "  https://nodejs.org/" -ForegroundColor Cyan
  Write-Host ""
  Write-Host "Or install with winget (may prompt for admin):" -ForegroundColor Yellow
  Write-Host "  winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements" -ForegroundColor Cyan
  Write-Host ""
  exit 1
}

Set-Location $PSScriptRoot

if (-not (Test-Path "node_modules")) {
  Write-Host "Installing dependencies (npm install)..." -ForegroundColor Green
  npm install
}

Write-Host "Starting dev server at http://127.0.0.1:4200 ..." -ForegroundColor Green
npm start
