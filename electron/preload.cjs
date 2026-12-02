const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('lanternDesktop', {
  platform: process.platform,
  openOllama: () => ipcRenderer.invoke('lantern:open-ollama'),
})
