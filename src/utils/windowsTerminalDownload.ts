import { safeDownloadBlob, type DownloadResult } from '../engines/safeDownload';

export interface WindowsTerminalBundle {
  scriptFileName: string;
  ps1Command: string;
  wtCommand: string;
  exeBuildCommand: string;
  npmExeCommand: string;
  scriptContent: string;
}

export interface WindowsTerminalBundleOptions {
  appUrl?: string;
  folderName?: string;
}

/**
 * Detects strictly whether the current browser runs on Windows.
 */
export function isWindowsPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = (navigator.userAgent || '').toLowerCase();
  const navWithUAData = navigator as unknown as {
    userAgentData?: { platform?: string };
  };
  const platform = (
    navWithUAData.userAgentData?.platform ||
    navigator.platform ||
    ''
  ).toLowerCase();

  return ua.includes('windows') || platform.includes('win');
}

function sanitizeUrlForPowerShell(rawUrl: string): string {
  const fallback = 'http://localhost:3000/';
  const trimmed = rawUrl.trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return fallback;
    }
    return parsed.toString().replace(/[`"$';|&<>]/g, '');
  } catch {
    return fallback;
  }
}

function sanitizeFolderName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 64) || 'Menahem-Pro-DJ-Programs';
}

/**
 * Generates the real, self-contained PowerShell script (.ps1) and terminal commands
 * for Windows Terminal / PowerShell:
 * - Compiles real Windows .exe builds (Portable + NSIS) when executed in the project root.
 * - Offers direct Windows Terminal / desktop launch mode when executed standalone.
 */
export function buildWindowsTerminalBundle(
  options: WindowsTerminalBundleOptions = {}
): WindowsTerminalBundle {
  const rawUrl =
    options.appUrl ||
    (typeof window !== 'undefined' ? window.location.origin + '/' : 'http://localhost:3000/');
  const safeAppUrl = sanitizeUrlForPowerShell(rawUrl);
  const safeFolder = sanitizeFolderName(options.folderName || 'Menahem-Pro-DJ-Programs');
  const scriptFileName = 'Menahem-Pro-DJ-Windows-Terminal.ps1';

  const scriptLines = [
    '#Requires -Version 5.1',
    '<#',
    '  Menahem Pro Dj Programs - Script Exclusivo para Terminal de Windows',
    '  Uso:',
    '    .\\Menahem-Pro-DJ-Windows-Terminal.ps1              -> Compila .exe (Portable + Instalador NSIS) o inicia modo Terminal',
    '    .\\Menahem-Pro-DJ-Windows-Terminal.ps1 -LaunchWeb   -> Abre la cabina en ventana dedicada desde PowerShell',
    '    .\\Menahem-Pro-DJ-Windows-Terminal.ps1 -TerminalOnly -> Muestra diagnostico y modo consola de cabina',
    '#>',
    'param(',
    '  [switch]$LaunchWeb,',
    '  [switch]$TerminalOnly',
    ')',
    '',
    '$ErrorActionPreference = "Stop"',
    '',
    'if ([System.Environment]::OSVersion.Platform -ne "Win32NT") {',
    '  Write-Error "Este script solo se ejecuta en Terminal de Windows (PowerShell / Windows Terminal)."',
    '  exit 1',
    '}',
    '',
    'Write-Host "==========================================================" -ForegroundColor Cyan',
    'Write-Host "  Menahem Pro Dj Programs - Terminal de Windows (.EXE)" -ForegroundColor Cyan',
    'Write-Host "==========================================================" -ForegroundColor Cyan',
    '',
    `$AppUrl = "${safeAppUrl}"`,
    `$WorkDir = Join-Path $PWD "${safeFolder}"`,
    '',
    'function Open-CabinFromTerminal {',
    '  Write-Host "Iniciando Menahem Pro Dj Programs desde Terminal de Windows..." -ForegroundColor Green',
    '  $browsers = @(',
    '    "$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe",',
    '    "${env:ProgramFiles(x86)}\\Google\\Chrome\\Application\\chrome.exe",',
    '    "$env:LocalAppData\\Google\\Chrome\\Application\\chrome.exe",',
    '    "${env:ProgramFiles(x86)}\\Microsoft\\Edge\\Application\\msedge.exe",',
    '    "$env:ProgramFiles\\Microsoft\\Edge\\Application\\msedge.exe"',
    '  )',
    '  foreach ($b in $browsers) {',
    '    if ($b -and (Test-Path $b)) {',
    '      Start-Process -FilePath $b -ArgumentList "--app=$AppUrl"',
    '      Write-Host "Cabina iniciada en modo ventana dedicada: $AppUrl" -ForegroundColor Cyan',
    '      return',
    '    }',
    '  }',
    '  Start-Process $AppUrl',
    '}',
    '',
    'if ($TerminalOnly) {',
    '  Write-Host "Modo Terminal activo (--terminal)." -ForegroundColor Yellow',
    '  Write-Host "URL de cabina: $AppUrl" -ForegroundColor Gray',
    '  Write-Host "Carpeta sugerida: $WorkDir" -ForegroundColor Gray',
    '  if (Test-Path ".\\electron\\main.cjs") {',
    '    Write-Host "Electron detectado. Ejecutando en modo terminal..." -ForegroundColor Green',
    '    npx electron . --terminal',
    '  } else {',
    '    Write-Host "Coloca este script en la carpeta del proyecto para ejecutar Electron --terminal o compilar .exe." -ForegroundColor Yellow',
    '  }',
    '  exit 0',
    '}',
    '',
    'if ($LaunchWeb) {',
    '  Open-CabinFromTerminal',
    '  exit 0',
    '}',
    '',
    '# Si estamos dentro de la carpeta del proyecto (existe package.json), compilar los .exe reales',
    'if (Test-Path ".\\package.json") {',
    '  if (-not (Get-Command node -ErrorAction SilentlyContinue)) {',
    '    Write-Error "Node.js no esta instalado. Instala Node.js LTS desde https://nodejs.org y vuelve a ejecutar este script."',
    '    exit 1',
    '  }',
    '  if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {',
    '    Write-Error "npm no se encontro en el PATH de Windows."',
    '    exit 1',
    '  }',
    '',
    '  Write-Host "[1/5] Instalando dependencias del proyecto..." -ForegroundColor Yellow',
    '  npm install',
    '',
    '  Write-Host "[2/5] Verificando Electron y electron-builder en Windows..." -ForegroundColor Yellow',
    '  npm install --save-dev electron electron-builder',
    '',
    '  if (-not (Test-Path ".\\build\\icon.ico") -and (Test-Path ".\\scripts\\build-icons.mjs")) {',
    '    Write-Host "[3/5] Generando iconos de Windows (.ico)..." -ForegroundColor Yellow',
    '    npm run icons:build',
    '  } else {',
    '    Write-Host "[3/5] Iconos de Windows verificados." -ForegroundColor Gray',
    '  }',
    '',
    '  Write-Host "[4/5] Compilando cabina web de produccion (dist/)..." -ForegroundColor Yellow',
    '  npm run build',
    '',
    '  Write-Host "[5/5] Generando ejecutables reales de Windows (.exe Portable + Instalador NSIS)..." -ForegroundColor Yellow',
    '  npx electron-builder --win nsis portable --x64',
    '',
    '  Write-Host ""',
    '  Write-Host "LISTO! Tus ejecutables .exe de Windows estan en: .\\release-win\\" -ForegroundColor Green',
    '  Write-Host "Tambien puedes iniciar en modo consola con: npx electron . --terminal" -ForegroundColor Cyan',
    '  if (Test-Path ".\\release-win") {',
    '    Get-ChildItem ".\\release-win\\*.exe" -ErrorAction SilentlyContinue | ForEach-Object {',
    '      Write-Host ("  -> " + $_.FullName) -ForegroundColor White',
    '    }',
    '  }',
    '  exit 0',
    '}',
    '',
    '# Si se ejecuto desde Descargas u otra carpeta fuera del proyecto:',
    'New-Item -ItemType Directory -Force -Path $WorkDir | Out-Null',
    'Write-Host "No se detecto package.json en la carpeta actual ($PWD)." -ForegroundColor Yellow',
    'Write-Host "  * Para compilar el .exe real: copia este .ps1 a la raiz de tu proyecto y ejecutalo ahi." -ForegroundColor White',
    'Write-Host "  * Mientras tanto, abriendo la cabina en modo ventana dedicada..." -ForegroundColor Cyan',
    'Open-CabinFromTerminal',
    '',
  ];

  const scriptContent = scriptLines.join('\r\n');
  const ps1Command = `powershell -ExecutionPolicy Bypass -File ".\\${scriptFileName}"`;
  const wtCommand = `wt.exe powershell -NoExit -ExecutionPolicy Bypass -File ".\\${scriptFileName}"`;
  const exeBuildCommand = 'powershell -ExecutionPolicy Bypass -File ".\\build-windows-exe.ps1"';
  const npmExeCommand = 'npm run win:exe';

  return {
    scriptFileName,
    ps1Command,
    wtCommand,
    exeBuildCommand,
    npmExeCommand,
    scriptContent,
  };
}

/**
 * Triggers download of the PowerShell (.ps1) script strictly on Windows platforms.
 * Includes UTF-8 BOM so Windows PowerShell 5.1 renders characters cleanly.
 */
export async function triggerWindowsScriptDownload(
  filename: string,
  scriptContent: string
): Promise<DownloadResult> {
  if (!isWindowsPlatform()) {
    throw new Error(
      'Esta descarga está habilitada únicamente para Terminal de Windows (PowerShell / Windows Terminal).'
    );
  }

  const normalizedName = filename.toLowerCase().endsWith('.ps1')
    ? filename
    : `${filename}.ps1`;

  const blob = new Blob(['\uFEFF', scriptContent], {
    type: 'text/plain;charset=utf-8',
  });

  return safeDownloadBlob(
    blob,
    normalizedName,
    'Script de Terminal de Windows (.ps1)',
    { 'text/plain': ['.ps1'] }
  );
}
