const { app, BrowserWindow, shell } = require("electron");

const GAME_URL = "https://dust-siege-game-v9.onrender.com/";

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: "#0a0f16",
    title: "WARWORLD",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true
    }
  });

  win.once("ready-to-show", () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url).catch(() => {});
    return { action: "deny" };
  });

  win.loadURL(GAME_URL).catch(() => {
    win.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(
      "<!doctype html><meta charset='utf-8'><title>WARWORLD</title>" +
      "<body style='background:#0a0f16;color:#fff;font:18px system-ui;padding:40px'>" +
      "<h1>Connexion impossible</h1><p>Vérifie ta connexion Internet puis relance WARWORLD.</p>" +
      "<button onclick='location.reload()'>Réessayer</button></body>"
    ));
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
