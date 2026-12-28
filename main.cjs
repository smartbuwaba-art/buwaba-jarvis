const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");
const { execFile } = require("child_process");

function createWindow() {
  const win = new BrowserWindow({
    width: 1120, height: 820, minWidth: 760, minHeight: 620,
    autoHideMenuBar: true,
    backgroundColor: "#07111f",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  win.loadFile("index.html");
}

const apps = {
  edge: [
    path.join(process.env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)", "Microsoft/Edge/Application/msedge.exe"),
    path.join(process.env.PROGRAMFILES || "C:\\Program Files", "Microsoft/Edge/Application/msedge.exe"),
    path.join(process.env.LOCALAPPDATA || "", "Microsoft/Edge/Application/msedge.exe")
  ],
  chrome: [
    path.join(process.env.PROGRAMFILES || "C:\\Program Files", "Google/Chrome/Application/chrome.exe"),
    path.join(process.env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)", "Google/Chrome/Application/chrome.exe"),
    path.join(process.env.LOCALAPPDATA || "", "Google/Chrome/Application/chrome.exe")
  ],
  notepad: ["notepad.exe"],
  calculator: ["calc.exe"],
  paint: ["mspaint.exe"],
  explorer: ["explorer.exe"]
};

ipcMain.handle("jarvis:open-app", async (_event, name) => {
  if (name === "whatsapp") {
    await shell.openExternal("whatsapp://");
    return { ok: true, message: "Ndayesa kutsegula WhatsApp." };
  }
  const candidates = apps[name];
  if (!candidates) return { ok: false, message: "App imeneyi sinaloledwe kutsegulidwa." };
  for (const exe of candidates) {
    const isPath = exe.includes(path.sep);
    if (!isPath) {
      execFile(exe, [], (error) => {});
      return { ok: true, message: "Ndayesa kutsegula " + name + "." };
    }
    const fs = require("fs");
    if (fs.existsSync(exe)) {
      execFile(exe, [], (error) => {});
      return { ok: true, message: "Ndayesa kutsegula " + name + "." };
    }
  }
  return { ok: false, message: "Sindinapeze " + name + " pa PC iyi." };
});

ipcMain.handle("jarvis:lock", async () => {
  if (process.platform !== "win32") return { ok: false, message: "Lock imapezeka pa Windows." };
  execFile("rundll32.exe", ["user32.dll,LockWorkStation"], () => {});
  return { ok: true, message: "Ndikutseka laptop yanu." };
});

ipcMain.handle("jarvis:minimize", async (event) => {\n  const win = BrowserWindow.fromWebContents(event.sender);\n  if (!win) return { ok: false, message: "Window sinapezeke." };\n  win.minimize();\n  return { ok: true, message: "Ndachepetsa zenera la Jarvis." };\n});\n\nipcMain.handle("jarvis:maximize", async (event) => {\n  const win = BrowserWindow.fromWebContents(event.sender);\n  if (!win) return { ok: false, message: "Window sinapezeke." };\n  if (win.isMaximized()) win.unmaximize(); else win.maximize();\n  return { ok: true, message: "Ndasintha kukula kwa zenera." };\n});\n\nipcMain.handle("jarvis:refresh", async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return { ok: false, message: "Window sinapezeke." };
  win.webContents.reload();
  return { ok: true, message: "Ndikutsitsimutsa Jarvis." };
});

ipcMain.handle("jarvis:open-url", async (_event, url) => {
  try {
    const parsed = new URL(url);
    if (!["https:", "http:"].includes(parsed.protocol)) return { ok: false };
    await shell.openExternal(parsed.toString());
    return { ok: true };
  } catch { return { ok: false }; }
});

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
