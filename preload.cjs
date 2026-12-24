const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("jarvisDesktop", {
  openApp: (name) => ipcRenderer.invoke("jarvis:open-app", name),
  openUrl: (url) => ipcRenderer.invoke("jarvis:open-url", url),
  lock: () => ipcRenderer.invoke("jarvis:lock"),
  refresh: () => ipcRenderer.invoke("jarvis:refresh")
});
