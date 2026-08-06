const { app, BrowserWindow, Tray } = require("electron");
const path = require("path");
const menu = require("./menu.cjs");
const { Menu } = require("electron/main");

let tray;
let win;
let isQuitting = false;
const iconPath = path.join(
  "D:",
  "desktopHospital",
  "hospitalManagement",
  "src",
  "assets",
  "hospital-icon.png",
);

function createWindow() {
  win = new BrowserWindow({
    width: 1600,
    height: 900,

    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true, //co che bao mat giua main va renderer, khong cho phep truy cap truc tiep vao cac doi tuong cua main process tu renderer process
      nodeIntegration: false, //cau hinh quan trong quyet dinh react co the dung nodejs khong
    },
  });

  // React chạy bằng Vite
  win.loadURL("http://localhost:5173");
  win.webContents.openDevTools();

  win.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      win.hide();
    }
  });
}

app.whenReady().then(() => {
  createWindow();
  menu.createMenu();
  tray = new Tray(iconPath);
  tray.setToolTip("Hospital Management System");

  tray.on("click", () => {
    win.show();
  });

  const trayMenu = Menu.buildFromTemplate([
    {
      label: "Open",
      click: () => {
        win.show();
      },
    },
    {
      label: "Quit",
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(trayMenu);
});
