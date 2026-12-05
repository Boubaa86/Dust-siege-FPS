const { app, BrowserWindow, shell } = require("electron");
const GAME_URL = "https://dust-siege-game-v9.onrender.com";

function createWindow() {
  const win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 960, minHeight: 640,
    show: false, autoHideMenuBar: true, backgroundColor: "#0a0f16",
    title: "WARWORLD",
    webPreferences: {
      contextIsolation: true, nodeIntegration: false,
      sandbox: true, webSecurity: true
    }
  });
  win.once("ready-to-show", () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://") || url.startsWith("http://")) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (url === GAME_URL || url.startsWith(GAME_URL + "/") || url.startsWith(GAME_URL + "?")) return;
    if (url.startsWith("https://") || url.startsWith("http://")) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });
  win.loadURL(GAME_URL);
}
app.whenReady().then(() => {
  app.setAppUserModelId("com.warworld.desktop");
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
