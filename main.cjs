const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");
const { execFile } = require("child_process");
const http = require("http");
const os = require("os");
const crypto = require("crypto");
const fs = require("fs");

let phonePin = String(crypto.randomInt(10000000, 99999999));
let phoneServerInfo = { urls: [], pin: phonePin, port: 37891 };
const phoneFailures = new Map();

function startPhoneServer() {
  const port = phoneServerInfo.port;
  const server = http.createServer((req, res) => {
    if (req.method === "GET" && req.url === "/") {
      fs.readFile(path.join(__dirname, "companion.html"), (err, data) => {
        if (err) { res.writeHead(500); res.end("Companion page unavailable"); return; }
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        res.end(data);
      });
      return;
    }
    if (req.method !== "POST" || req.url !== "/command") { res.writeHead(404); res.end(); return; }
    let body = "";
    req.on("data", chunk => { body += chunk; if (body.length > 2048) req.destroy(); });
    req.on("end", async () => {
      let data;
      try { data = JSON.parse(body); } catch { res.writeHead(400); res.end(JSON.stringify({ ok: false, message: "Invalid request" })); return; }
      const clientIp = req.socket.remoteAddress || "unknown";
      const failed = phoneFailures.get(clientIp) || { count: 0, until: 0 };
      if (Date.now() < failed.until) { res.writeHead(429, { "Content-Type": "application/json" }); res.end(JSON.stringify({ ok: false, message: "Yesaninso pakatha mphindi imodzi." })); return; }
      if (String(data.pin || "") !== phonePin) {
        failed.count += 1;
        if (failed.count >= 5) { failed.count = 0; failed.until = Date.now() + 60000; }
        phoneFailures.set(clientIp, failed);
        res.writeHead(403, { "Content-Type": "application/json" }); res.end(JSON.stringify({ ok: false, message: "PIN yolakwika" })); return;
      }
      phoneFailures.delete(clientIp);
      const win = BrowserWindow.getAllWindows()[0];
      const appsForPhone = { edge: "https://www.microsoft.com/edge", chrome: "https://www.google.com/chrome", notepad: null, calculator: null, paint: null, explorer: null, whatsapp: "https://web.whatsapp.com/" };
      const sites = { facebook: "https://www.facebook.com/", youtube: "https://www.youtube.com/", google: "https://www.google.com/", gmail: "https://mail.google.com/", maps: "https://maps.google.com/", whatsapp: "https://web.whatsapp.com/" };
      const action = String(data.action || "");
      try {
        if (action === "lock" && process.platform === "win32") execFile("rundll32.exe", ["user32.dll,LockWorkStation"], () => {});
        else if (action === "minimize" && win) win.minimize();
        else if (action === "maximize" && win) { if (win.isMaximized()) win.unmaximize(); else win.maximize(); }
        else if (action === "refresh" && win) win.webContents.reload();
        else if (action.startsWith("site:") && sites[action.slice(5)]) await shell.openExternal(sites[action.slice(5)]);
        else if (action.startsWith("app:") && Object.prototype.hasOwnProperty.call(apps, action.slice(4))) {
          const name = action.slice(4);
          if (name === "whatsapp") await shell.openExternal("whatsapp://");
          else { const candidates = apps[name] || []; let launched = false; for (const exe of candidates) { if (!exe.includes(path.sep) || fs.existsSync(exe)) { execFile(exe, [], () => {}); launched = true; break; } } if (!launched) throw new Error("App sinapezeke"); }
        } else throw new Error("Lamulo silololedwa");
        res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
        res.end(JSON.stringify({ ok: true, message: "Lamulo latumizidwa ku PC." }));
      } catch (error) { res.writeHead(400, { "Content-Type": "application/json" }); res.end(JSON.stringify({ ok: false, message: error.message })); }
    });
  });
  server.on("error", () => { phoneServerInfo = { urls: [], pin: phonePin, port, error: "Port unavailable" }; });
  server.listen(port, "0.0.0.0", () => {
    const interfaces = os.networkInterfaces();
    const urls = [];
    for (const entries of Object.values(interfaces)) for (const item of (entries || [])) if (item.family === "IPv4" && !item.internal) urls.push("http://" + item.address + ":" + port);
    phoneServerInfo = { urls, pin: phonePin, port };
  });
}

ipcMain.handle("jarvis:phone-link", () => phoneServerInfo);

// Grant microphone permission to the local Jarvis renderer only.
const { session } = require("electron");
app.whenReady().then(() => {
  const ses = session.defaultSession;
  ses.setPermissionCheckHandler((_webContents, permission, requestingOrigin) => {
    return permission === "media" && String(requestingOrigin || "").startsWith("file://");
  });
  ses.setPermissionRequestHandler((_webContents, permission, callback) => {
    callback(permission === "media");
  });
});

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

ipcMain.handle("jarvis:minimize", async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return { ok: false, message: "Window sinapezeke." };
  win.minimize();
  return { ok: true, message: "Ndachepetsa zenera la Jarvis." };
});

ipcMain.handle("jarvis:maximize", async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return { ok: false, message: "Window sinapezeke." };
  if (win.isMaximized()) win.unmaximize(); else win.maximize();
  return { ok: true, message: "Ndasintha kukula kwa zenera." };
});

ipcMain.handle("jarvis:refresh", async (event) => {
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
  startPhoneServer();
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
