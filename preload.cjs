const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("saveOutput", (json) => {
  ipcRenderer.send("save-output", json);
});

contextBridge.exposeInMainWorld("pushMarker", (marker) => {
  ipcRenderer.send("lsl-marker", marker);
});

contextBridge.exposeInMainWorld("logToMain", (channel, payload) => {
  ipcRenderer.send("app-log", { channel, payload });
});
