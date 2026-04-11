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

let markerLog = null;

function ensureMarkerLog(participantId) {
  if (markerLog) return;
  const outDir = path.join(__dirname, "outputs");
  fs.mkdirSync(outDir, { recursive: true });
  const safe = String(participantId).replace(/[^a-zA-Z0-9_-]/g, "");
  markerLog = fs.createWriteStream(
    path.join(outDir, `${safe}_markers.jsonl`),
    { flags: "a" }
  );
}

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

  // Initialize marker log with participant ID from first save
  try {
    const parsed = JSON.parse(json);
    if (parsed.participant_id) ensureMarkerLog(parsed.participant_id);
  } catch {}
});

ipcMain.on("app-log", (_event, entry) => {
  console.log(`[${entry.channel}]`, entry.payload);
});

// Push LSL marker and log to file
ipcMain.on("lsl-marker", (_event, marker) => {
  const ts = new Date().toISOString();
  console.log("[LSL][main] received marker for outlet", marker);
  lslOutlet.pushSample(marker);
  console.log("[LSL][main] pushed marker to outlet");
  if (markerLog) {
    markerLog.write(JSON.stringify({ ts, marker: JSON.parse(marker) }) + "\n");
  }
});

app.on("window-all-closed", () => app.quit());
