/**
 * Minimal liblsl FFI bindings via koffi.
 * Exposes only what we need: create a string marker outlet and push samples.
 */

const koffi = require("koffi");
const path = require("path");
const { platform } = require("os");

function getLibPath() {
  const plat = platform();
  if (plat === "darwin") return path.join(__dirname, "darwin", "liblsl.dylib");
  if (plat === "win32")  return path.join(__dirname, "win32", "lsl.dll");
  if (plat === "linux")  return path.join(__dirname, "linux", "liblsl.so");
  throw new Error(`Unsupported platform: ${plat}`);
}

const lib = koffi.load(getLibPath());

// Opaque pointer types
const lsl_streaminfo = koffi.pointer("lsl_streaminfo", koffi.opaque());
const lsl_outlet = koffi.pointer("lsl_outlet", koffi.opaque());

// channel_format_t: cf_string = 6
const CF_STRING = 6;

// FFI declarations
const lsl_create_streaminfo = lib.func(
  "lsl_streaminfo lsl_create_streaminfo(const char*, const char*, int, double, int, const char*)"
);
const lsl_create_outlet = lib.func(
  "lsl_outlet lsl_create_outlet(lsl_streaminfo, int, int)"
);
// Use lsl_push_sample_strn which takes explicit lengths — avoids koffi const char** marshalling bug
const lsl_push_sample_strn = lib.func(
  "void lsl_push_sample_strn(lsl_outlet, const char**, const uint32_t*)"
);

/**
 * Create a string marker outlet.
 * @param {string} name   - Stream name (appears in LabRecorder)
 * @param {string} sourceId - Unique source identifier
 * @returns {{ pushSample: (value: string) => void }}
 */
function createMarkerOutlet(name, sourceId) {
  const info = lsl_create_streaminfo(name, "Markers", 1, 0, CF_STRING, sourceId);
  const outlet = lsl_create_outlet(info, 0, 360);

  return {
    pushSample(value) {
      lsl_push_sample_strn(outlet, [value], [Buffer.byteLength(value, "utf8")]);
    },
  };
}

module.exports = { createMarkerOutlet };
