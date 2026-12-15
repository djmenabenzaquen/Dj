#Requires -Version 5.1
<#
  Menahem Pro Dj Programs - Compilador Automatico de .EXE para Terminal de Windows
  Ejecutar en PowerShell o Windows Terminal dentro de la raiz del proyecto:
    powershell -ExecutionPolicy Bypass -File ".\build-windows-exe.ps1"
#>

$ErrorActionPreference = "Stop"

if ([System.Environment]::OSVersion.Platform -ne "Win32NT") {
  Write-Error "Este script solo puede ejecutarse en Terminal de Windows (PowerShell / Windows Terminal)."
  exit 1
}

Write-Host "============================================================" -ForegroundColor Cyan
Write-Host "  Menahem Pro Dj Programs - Generador de .EXE para Windows" -ForegroundColor Cyan
Write-Host "============================================================" -ForegroundColor Cyan

if (-not (Test-Path ".\package.json")) {
  Write-Error "Ejecuta este script desde la carpeta raiz del proyecto (donde esta package.json)."
  exit 1
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Error "Node.js no esta instalado. Descarga Node.js LTS desde https://nodejs.org y vuelve a intentar."
  exit 1
}

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  Write-Error "npm no esta disponible en el PATH de Windows."
  exit 1
}

Write-Host "[1/5] Instalando dependencias del proyecto..." -ForegroundColor Yellow
npm install

Write-Host "[2/5] Instalando Electron y electron-builder en tu PC Windows..." -ForegroundColor Yellow
npm install --save-dev electron electron-builder

if (-not (Test-Path ".\build\icon.ico") -and (Test-Path ".\scripts\build-icons.mjs")) {
  Write-Host "[3/5] Generando iconos nativos de Windows (.ico)..." -ForegroundColor Yellow
  npm run icons:build
} else {
  Write-Host "[3/5] Iconos de Windows listos." -ForegroundColor Gray
}

Write-Host "[4/5] Compilando aplicacion web de produccion (dist/)..." -ForegroundColor Yellow
npm run build

Write-Host "[5/5] Empaquetando ejecutables reales (.exe Portable + Instalador NSIS)..." -ForegroundColor Yellow
npx electron-builder --win nsis portable --x64

Write-Host ""
Write-Host "COMPILACION COMPLETADA! Tus archivos .exe estan en .\release-win\" -ForegroundColor Green
if (Test-Path ".\release-win") {
  Get-ChildItem ".\release-win\*.exe" -ErrorAction SilentlyContinue | ForEach-Object {
    Write-Host ("  -> " + $_.FullName) -ForegroundColor White
  }
}
Write-Host ""
Write-Host "Consejo: Puedes probar la app desde Terminal de Windows con:" -ForegroundColor Cyan
Write-Host "  npx electron . --terminal" -ForegroundColor White
