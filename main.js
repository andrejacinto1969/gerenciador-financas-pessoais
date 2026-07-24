const { app, BrowserWindow } = require('electron');
const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

let mainWindow;
let serverProcess;

function checkServer(url, callback) {
  http.get(url, (res) => {
    callback(true);
  }).on('error', () => {
    callback(false);
  });
}

function startNextServer(callback) {
  checkServer('http://localhost:3000', (isRunning) => {
    if (isRunning) {
      console.log('Servidor já ativo em http://localhost:3000');
      callback();
    } else {
      console.log('Iniciando servidor Next.js automaticamente...');
      const isWin = process.platform === 'win32';
      const cmd = isWin ? 'npm.cmd' : 'npm';
      
      serverProcess = spawn(cmd, ['start'], {
        cwd: __dirname,
        shell: true,
        env: { ...process.env, PORT: '3000' }
      });

      let attempts = 0;
      const interval = setInterval(() => {
        attempts++;
        checkServer('http://localhost:3000', (ready) => {
          if (ready || attempts >= 30) {
            clearInterval(interval);
            callback();
          }
        });
      }, 500);
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'FinançasApp - Sistema Gerenciador de Finanças Pessoais',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.loadURL('http://localhost:3000');

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('ready', () => {
  startNextServer(() => {
    createWindow();
  });
});

app.on('window-all-closed', () => {
  if (serverProcess) {
    try {
      serverProcess.kill();
    } catch (e) {}
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
