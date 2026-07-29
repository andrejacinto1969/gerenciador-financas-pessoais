const { app, BrowserWindow } = require('electron');
const http = require('http');
const path = require('path');

let mainWindow;
let serverInstance;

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
      console.log('Iniciando servidor Next.js embutido...');
      try {
        const next = require('next');
        const nextApp = next({ dev: false, dir: __dirname });
        const handle = nextApp.getRequestHandler();

        nextApp.prepare().then(() => {
          serverInstance = http.createServer((req, res) => handle(req, res));
          serverInstance.listen(3000, 'localhost', () => {
            console.log('Servidor Next.js iniciado com sucesso em http://localhost:3000');
            callback();
          });
        }).catch((err) => {
          console.error('Erro no prepare do Next.js:', err);
          callback();
        });
      } catch (err) {
        console.error('Erro ao carregar módulo next:', err);
        // Fallback usando child_process se require('next') falhar
        const { spawn } = require('child_process');
        const isWin = process.platform === 'win32';
        const cmd = isWin ? 'npm.cmd' : 'npm';
        const sys32 = 'C:\\Windows\\System32';
        const envPath = process.env.PATH ? `${sys32};${process.env.PATH}` : sys32;

        const serverProcess = spawn(cmd, ['start'], {
          cwd: __dirname,
          shell: true,
          env: {
            ...process.env,
            PATH: envPath,
            COMSPEC: process.env.COMSPEC || `${sys32}\\cmd.exe`,
            PORT: '3000',
          },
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
  if (serverInstance && serverInstance.close) {
    try {
      serverInstance.close();
    } catch (e) {}
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
