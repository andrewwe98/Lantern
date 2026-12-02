const { app, BrowserWindow, ipcMain, shell } = require('electron')
const { spawn } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')

let engineProcess
const engineUrl = 'http://127.0.0.1:8765'

function engineCommand() {
  if (app.isPackaged) {
    return {
        executable: path.join(process.resourcesPath, 'engine', 'lantern-engine'),
      args: [],
      options: { cwd: path.join(process.resourcesPath, 'engine') },
    }
  }

  const root = path.join(__dirname, '..')
  return {
    executable: process.env.LANTERN_PYTHON || 'python3',
    args: ['-m', 'uvicorn', 'app.main:app', '--host', '127.0.0.1', '--port', '8765'],
    options: { cwd: path.join(root, 'engine') },
  }
}

function startEngine() {
  const command = engineCommand()
  if (app.isPackaged && !fs.existsSync(command.executable)) {
    console.error('Lantern engine bundle is missing. Build it before packaging the app.')
    return
  }

  engineProcess = spawn(command.executable, command.args, {
    ...command.options,
    env: { ...process.env, LANTERN_HOST: '127.0.0.1', LANTERN_PORT: '8765' },
    stdio: 'pipe',
  })
  engineProcess.stderr.on('data', (buffer) => console.info(`[engine] ${buffer}`))
  engineProcess.on('error', (error) => console.error('Could not start local engine:', error))
}

function createWindow() {
  const window = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 980,
    minHeight: 640,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#08111f',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  const devServer = process.env.VITE_DEV_SERVER_URL
  if (devServer) {
    window.loadURL(devServer)
  } else {
    window.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
  }

  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://ollama.com')) shell.openExternal(url)
    return { action: 'deny' }
  })
}

app.whenReady().then(() => {
  ipcMain.handle('lantern:open-ollama', () => shell.openExternal('https://ollama.com/download'))
  startEngine()
  createWindow()
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  engineProcess?.kill('SIGTERM')
})

module.exports = { engineUrl }
