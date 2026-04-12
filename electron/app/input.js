/** Wait for a specific key press. */
export function waitForKey(key) {
  return new Promise((resolve) => {
    function handler(e) {
      if (e.key === key) {
        document.removeEventListener("keydown", handler);
        resolve();
      }
    }
    document.addEventListener("keydown", handler);
  });
}

/** Wait for any of the specified keys. Resolves with the key that was pressed. */
export function waitForKeys(keys) {
  return new Promise((resolve) => {
    function handler(e) {
      if (keys.includes(e.key)) {
        document.removeEventListener("keydown", handler);
        resolve(e.key);
      }
    }
    document.addEventListener("keydown", handler);
  });
}

/** Wait for any key press. Resolves with the key that was pressed. */
export function waitForAnyKey() {
  return new Promise((resolve) => {
    function handler(e) {
      document.removeEventListener("keydown", handler);
      resolve(e.key);
    }
    document.addEventListener("keydown", handler);
  });
}

/** Shared rating collector for JOL and grade screens (keyboard only). */
function collectRating() {
  return new Promise((resolve) => {
    function keyHandler(e) {
      const rating = parseInt(e.key, 10);
      if (rating >= 1 && rating <= 4) {
        document.removeEventListener("keydown", keyHandler);
        resolve(rating);
      }
    }

    document.addEventListener("keydown", keyHandler);
  });
}

/** Wait for a JOL response (keys 1-4 or button click). Resolves with the rating (1-4). */
export function collectJol() {
  return collectRating();
}

/** Wait for a grade response (key 1-4). Resolves with the grade (1-4). */
export function collectGrade() {
  return collectRating();
}

// --- B key: request pause between trials (see startup screen copy) ---

let breakRequested = false;
let breakHandler = null;

export function startBreakListener() {
  breakRequested = false;
  breakHandler = (e) => {
    if (e.key === "b" || e.key === "B") {
      breakRequested = true;
    }
  };
  document.addEventListener("keydown", breakHandler);
}

export function stopBreakListener() {
  if (breakHandler) {
    document.removeEventListener("keydown", breakHandler);
    breakHandler = null;
  }
  breakRequested = false;
}

export function isBreakRequested() {
  return breakRequested;
}

export function clearBreakRequested() {
  breakRequested = false;
}
