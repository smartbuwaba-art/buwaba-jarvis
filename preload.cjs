const { contextBridge, ipcRenderer } = require("electron");

const configuredApiUrl = process.env.JARVIS_API_URL || "";
let apiUrl = "";
try {
  const parsed = new URL(configuredApiUrl);
  if (parsed.protocol === "https:") apiUrl = parsed.toString().replace(/\/$/, "") + "/api/chat";
} catch {}

contextBridge.exposeInMainWorld("jarvisDesktop", {
  apiUrl,
  openApp: (name) => ipcRenderer.invoke("jarvis:open-app", name),
  openUrl: (url) => ipcRenderer.invoke("jarvis:open-url", url),
  lock: () => ipcRenderer.invoke("jarvis:lock"),\n  minimize: () => ipcRenderer.invoke("jarvis:minimize"),\n  maximize: () => ipcRenderer.invoke("jarvis:maximize"),
  refresh: () => ipcRenderer.invoke("jarvis:refresh")
});
