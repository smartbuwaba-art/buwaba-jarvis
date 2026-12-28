const { contextBridge, ipcRenderer } = require("electron");

const configuredApiUrl = process.env.JARVIS_API_URL || "https://smartbuwaba-art-buwaba-jarvis-qixl83y3i-smartbuwaba-art.vercel.app";
let apiUrl = "";
try {
  const parsed = new URL(configuredApiUrl);
  if (parsed.protocol === "https:") apiUrl = parsed.toString().replace(/\/$/, "") + "/api/chat";
} catch {}

contextBridge.exposeInMainWorld("jarvisDesktop", {
  apiUrl,
  getPhoneLink: () => ipcRenderer.invoke("jarvis:phone-link"),
  openApp: (name) => ipcRenderer.invoke("jarvis:open-app", name),
  openUrl: (url) => ipcRenderer.invoke("jarvis:open-url", url),
  lock: () => ipcRenderer.invoke("jarvis:lock"),
  minimize: () => ipcRenderer.invoke("jarvis:minimize"),
  maximize: () => ipcRenderer.invoke("jarvis:maximize"),
  refresh: () => ipcRenderer.invoke("jarvis:refresh")
});
