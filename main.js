const { app, BrowserWindow, ipcMain } = require('electron');
const { execFile } = require('child_process');
const path = require('path');

// Só estas ações podem ser executadas pelo backend.exe.
const ACOES_PERMITIDAS = new Set(['temp', 'miniaturas', 'dns', 'lixeira']);

const exe = app.isPackaged
  ? path.join(process.resourcesPath, 'backend', 'backend.exe')
  : path.join(__dirname, 'bin-backend', 'backend.exe');

const icon = path.join(__dirname, 'build', 'icon.ico');

ipcMain.handle('executar', (_evento, acao) => new Promise((ok) => {
  if (!ACOES_PERMITIDAS.has(acao)) {
    return ok({ ok: false, erro: 'Ação inválida' });
  }

  execFile(exe, [acao], { windowsHide: true, timeout: 180000 }, (e, saida, stderr) => {
    if (e) {
      return ok({ ok: false, erro: (stderr || saida || e.message).trim() });
    }
    ok({ ok: true, texto: saida.trim() });
  });
}));

app.whenReady().then(() => {
  const win = new BrowserWindow({
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
    icon,
    width: 900,
    height: 650,
    backgroundColor: '#000000',
    autoHideMenuBar: true
  });
  win.loadFile(path.join(__dirname, 'Front', 'index.html'));
});

app.on('window-all-closed', () => app.quit());
