const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('crozzVoice', {
  openFile: () => ipcRenderer.invoke('dialog:openFile'),
  saveFile: (options) => ipcRenderer.invoke('dialog:saveFile', options),
  openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
  onToggleVoiceInput: (callback) => {
    const listener = () => callback();
    ipcRenderer.on('toggle-voice-input', listener);
    return () => ipcRenderer.removeListener('toggle-voice-input', listener);
  }
});
