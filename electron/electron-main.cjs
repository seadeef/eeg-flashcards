const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");
const { createMarkerOutlet } = require("./vendor/lsl/lsl.cjs");

const cfg = JSON.parse(
  fs.readFileSync(path.join(__dirname, "config.json"), "utf-8")
);

const lslOutlet = createMarkerOutlet(cfg.lsl_stream_name, "crux_markers");
console.log("[LSL][main] marker outlet created", {
  stream_name: cfg.lsl_stream_name,
  source_id: "crux_markers",
});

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

function participantOutputPath(json) {
  let id;
  try {
    id = JSON.parse(json).participant_id;
  } catch {
    throw new Error("save-output: invalid JSON");
  }
  if (id == null || id === "") {
    throw new Error("save-output: missing participant_id");
  }
  const safe = String(id).replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safe) {
    throw new Error("save-output: invalid participant_id");
  }
  const outDir = path.join(__dirname, "outputs");
  fs.mkdirSync(outDir, { recursive: true });
  return path.join(outDir, `${safe}.json`);
}

ipcMain.on("save-output", (_event, json) => {
  const target = participantOutputPath(json);
  const tmp = target + ".tmp";
  fs.writeFileSync(tmp, json, "utf-8");
  fs.renameSync(tmp, target);
});

ipcMain.on("app-log", (_event, entry) => {
  console.log(`[${entry.channel}]`, entry.payload);
});

// Push LSL marker
ipcMain.on("lsl-marker", (_event, marker) => {
  console.log("[LSL][main] received marker for outlet", marker);
  lslOutlet.pushSample(marker);
  console.log("[LSL][main] pushed marker to outlet");
});

app.on("window-all-closed", () => app.quit());
