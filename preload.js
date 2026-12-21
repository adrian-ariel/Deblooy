const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  executar: (acao) => ipcRenderer.invoke('executar', acao)
});
