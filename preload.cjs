const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("jarvisDesktop", {
  openApp: (name) => ipcRenderer.invoke("jarvis:open-app", name),
  openUrl: (url) => ipcRenderer.invoke("jarvis:open-url", url)
});
