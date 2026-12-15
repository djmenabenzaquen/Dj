const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('menahemDesktop', {
  isElectron: true,
  platform: process.platform,
  appName: 'Menahem Pro Dj Programs',
});
