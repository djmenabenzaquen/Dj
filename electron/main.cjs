const { app, BrowserWindow, shell, session } = require('electron');
const fs = require('fs');
const path = require('path');

// Ejecucion estricta exclusivamente para Windows (.exe / Terminal de Windows)
if (process.platform !== 'win32') {
  console.error(
    '[Menahem Pro Dj Programs] Esta compilacion de escritorio (.exe) es exclusiva para Windows.'
  );
  app.exit(1);
}

const isTerminalMode =
  process.argv.includes('--terminal') || process.argv.includes('--cli');
const isTerminalCheckOnly =
  process.argv.includes('--check') || process.argv.includes('--version-cli');

function resolveWindowIcon() {
  const candidates = [
    path.join(__dirname, '..', 'build', 'icon.ico'),
    path.join(__dirname, '..', 'build', 'icon.png'),
    path.join(__dirname, '..', 'public', 'icons', 'icon-512.png'),
  ];
  return candidates.find((filePath) => fs.existsSync(filePath));
}

function createBoothWindow() {
  const iconPath = resolveWindowIcon();

  const win = new BrowserWindow({
    width: 1480,
    height: 920,
    minWidth: 1024,
    minHeight: 680,
    title: 'Menahem Pro Dj Programs',
    backgroundColor: '#050505',
    autoHideMenuBar: true,
    ...(iconPath ? { icon: iconPath } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Permisos de audio, microfono y Web MIDI (Numark DJ2GO2 Touch y mezcladoras Club)
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    const allowed = ['midi', 'midiSysex', 'audioCapture', 'media'];
    callback(allowed.includes(permission));
  });

  const indexPath = path.join(__dirname, '..', 'dist', 'index.html');
  if (!fs.existsSync(indexPath)) {
    console.error(
      '[Menahem Pro Dj Programs] No se encontro dist/index.html. Ejecuta "npm run build" o "npm run win:exe" primero.'
    );
    app.exit(1);
    return;
  }

  win.loadFile(indexPath);

  if (isTerminalMode) {
    console.log('[Menahem Pro Dj Programs] Cabina iniciada desde Terminal de Windows.');
    console.log(`[Menahem Pro Dj Programs] Plataforma: ${process.platform} (${process.arch})`);
    console.log(`[Menahem Pro Dj Programs] Cargando interfaz: ${indexPath}`);
  }

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });
}

app.whenReady().then(() => {
  if (isTerminalMode && isTerminalCheckOnly) {
    console.log('[Menahem Pro Dj Programs] Modo Terminal verificado correctamente en Windows.');
    app.quit();
    return;
  }

  createBoothWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createBoothWindow();
    }
  });
});

app.on('window-all-closed', () => {
  app.quit();
});
