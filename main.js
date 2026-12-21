const { app, BrowserWindow, ipcMain } = require('electron');
const { execFile } = require('child_process');
const os = require('os');
const fs = require('fs');
const path = require('path');

// Só estas ações podem ser executadas pelo backend.exe.
const ACOES_PERMITIDAS = new Set([
  'restore-enable', 'restore-point',
  'temp', 'temp-windows', 'prefetch', 'update-cache', 'd3d-cache', 'wer', 'lixeira', 'miniaturas',
  'winsxs', 'cleanmgr-set', 'cleanmgr-run', 'hibernate-off', 'trim', 'defrag',
  'power-list', 'power-ultimate', 'power-high', 'power-balanced', 'power-saver',
  'game-mode', 'dns', 'visual-effects', 'background-apps-off', 'power-throttling-off',
  'game-dvr-off', 'hags-on', 'network-games-tweaks', 'mouse-accel-off', 'sysmain-off',
  'restore-power', 'restore-visual', 'restore-background', 'restore-throttling',
  'restore-dvr', 'restore-hags', 'restore-multimedia', 'restore-mouse', 'restore-sysmain',
  'restore-defaults',
  'network-reset', 'repair-system', 'top-ram', 'startup-list', 'ping-test', 'disk-usage',
  'clean-temp', 'gamer-mode', 'privacy', 'power', 'ram-check', 'startup', 'optimize-all'
]);

// Ações demoradas ganham mais tempo antes do timeout.
const ACOES_DEMORADAS = new Set([
  'winsxs', 'cleanmgr-set', 'cleanmgr-run', 'repair-system', 'optimize-all',
  'defrag', 'update-cache', 'clean-temp', 'gamer-mode', 'restore-defaults', 'network-reset'
]);

const exe = app.isPackaged
  ? path.join(process.resourcesPath, 'backend', 'backend.exe')
  : path.join(__dirname, 'bin-backend', 'backend.exe');

const icon = path.join(__dirname, 'build', 'icon.ico');

ipcMain.handle('executar', (_evento, acao) => new Promise((ok) => {
  if (!ACOES_PERMITIDAS.has(acao)) {
    return ok({ ok: false, erro: 'Ação inválida' });
  }

  const timeout = ACOES_DEMORADAS.has(acao) ? 900000 : 180000;

  execFile(exe, [acao], { windowsHide: true, timeout, maxBuffer: 4 * 1024 * 1024 }, (e, saida, stderr) => {
    if (e) {
      const mensagem = (stderr || saida || e.message || '').trim();
      return ok({ ok: false, erro: mensagem || 'Falha ao executar a ação' });
    }
    ok({ ok: true, texto: (saida || '').trim() });
  });
}));

// Estatísticas para os cartões inferiores do painel (CPU, RAM e disco).
let amostraCpuAnterior = os.cpus().map((cpu) => ({
  idle: cpu.times.idle,
  total: Object.values(cpu.times).reduce((a, b) => a + b, 0)
}));

function usoCpu() {
  const agora = os.cpus();
  let idleDiff = 0;
  let totalDiff = 0;

  agora.forEach((cpu, indice) => {
    const total = Object.values(cpu.times).reduce((a, b) => a + b, 0);
    const anterior = amostraCpuAnterior[indice] || { idle: cpu.times.idle, total };
    idleDiff += cpu.times.idle - anterior.idle;
    totalDiff += total - anterior.total;
  });

  amostraCpuAnterior = agora.map((cpu) => ({
    idle: cpu.times.idle,
    total: Object.values(cpu.times).reduce((a, b) => a + b, 0)
  }));

  return totalDiff > 0 ? Math.max(0, Math.min(100, Math.round((1 - idleDiff / totalDiff) * 100))) : 0;
}

ipcMain.handle('stats', async () => {
  const totalMem = os.totalmem();
  const livreMem = os.freemem();

  let disco = null;
  try {
    const info = await fs.promises.statfs('C:\\');
    disco = Math.max(0, Math.min(100, Math.round((1 - info.bavail / info.blocks) * 100)));
  } catch {
    disco = null;
  }

  return {
    cpu: usoCpu(),
    ram: Math.round((1 - livreMem / totalMem) * 100),
    disco,
    temperatura: null
  };
});

app.whenReady().then(() => {
  const win = new BrowserWindow({
    webPreferences: { preload: path.join(__dirname, 'preload.js') },
    icon,
    width: 1120,
    height: 780,
    minWidth: 960,
    minHeight: 680,
    backgroundColor: '#000000',
    autoHideMenuBar: true
  });
  win.loadFile(path.join(__dirname, 'Front', 'index.html'));
});

app.on('window-all-closed', () => app.quit());
