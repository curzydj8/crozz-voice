const { app, BrowserWindow, Tray, Menu, nativeImage, globalShortcut, ipcMain, dialog, shell } = require('electron');
const path = require('path');

let mainWindow;
let tray;
let quitting = false;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 760,
    minWidth: 900,
    minHeight: 620,
    backgroundColor: '#f5f7fb',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js')
    }
  });
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWindow.on('close', (event) => {
    if (!quitting && process.platform !== 'darwin') {
      event.preventDefault();
      mainWindow.hide();
    }
  });
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function showOrHide() {
  if (!mainWindow) createWindow();
  if (mainWindow.isVisible()) mainWindow.hide();
  else {
    mainWindow.show();
    mainWindow.focus();
  }
}

function createTray() {
  const icon = nativeImage.createEmpty();
  tray = new Tray(icon);
  tray.setToolTip('Crozz Voice');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: '显示/隐藏 Crozz Voice', click: showOrHide },
    { type: 'separator' },
    { label: '退出', click: () => { quitting = true; app.quit(); } }
  ]));
  tray.on('click', showOrHide);
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  globalShortcut.register('CommandOrControl+Shift+Space', () => {
    showOrHide();
    if (mainWindow) mainWindow.webContents.send('toggle-voice-input');
  });
  app.on('activate', () => {
    if (!mainWindow) createWindow();
    else mainWindow.show();
  });
});

ipcMain.handle('dialog:openFile', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [{
      name: '音视频文件',
      extensions: ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac', 'mp4', 'mov', 'mkv', 'webm', 'avi', 'opus']
    }]
  });
  return result.canceled ? null : result.filePaths[0];
});

ipcMain.handle('dialog:saveFile', async (_event, options = {}) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: options.title || '保存文件',
    defaultPath: options.defaultPath || 'crozz-export.txt',
    filters: options.filters || [{ name: '文本文件', extensions: ['txt'] }]
  });
  return result.canceled ? null : result.filePath;
});

ipcMain.handle('shell:openExternal', async (_event, url) => {
  if (typeof url === 'string' && url.startsWith('https://crozz.me')) {
    await shell.openExternal(url);
    return true;
  }
  return false;
});

app.on('before-quit', () => {
  quitting = true;
  globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
