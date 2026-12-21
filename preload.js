const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  executar: (acao) => ipcRenderer.invoke('executar', acao),
  stats: () => ipcRenderer.invoke('stats')
});
