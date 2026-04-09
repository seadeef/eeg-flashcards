const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");
const { createMarkerOutlet } = require("./vendor/lsl/lsl.cjs");

const cfg = JSON.parse(
  fs.readFileSync(path.join(__dirname, "config.json"), "utf-8")
);

const lslOutlet = createMarkerOutlet(cfg.lsl_stream_name, "crux_markers");

app.whenReady().then(() => {
  const win = new BrowserWindow({
    fullscreen: true,
    autoHideMenuBar: true,
    backgroundColor: "#222222",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
    },
  });

  win.loadFile(path.join(__dirname, "app", "index.html"));

  win.on("leave-full-screen", () => app.quit());
});

ipcMain.on("save-output", (_event, json) => {
  const target = path.join(__dirname, "output.json");
  const tmp = target + ".tmp";
  fs.writeFileSync(tmp, json, "utf-8");
  fs.renameSync(tmp, target);
});

// Push LSL marker
ipcMain.on("lsl-marker", (_event, marker) => {
  lslOutlet.pushSample(marker);
});

app.on("window-all-closed", () => app.quit());
