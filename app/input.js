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

/** Wait for a JOL response (keys 1-4 or button click). Resolves with the rating (1-4). */
export function collectJol() {
  return new Promise((resolve) => {
    function cleanup() {
      document.removeEventListener("keydown", keyHandler);
      document.removeEventListener("click", clickHandler);
    }

    function keyHandler(e) {
      const rating = parseInt(e.key, 10);
      if (rating >= 1 && rating <= 4) {
        cleanup();
        resolve(rating);
      }
    }

    function clickHandler(e) {
      const btn = e.target.closest("[data-jol]");
      if (btn) {
        cleanup();
        resolve(parseInt(btn.dataset.jol, 10));
      }
    }

    document.addEventListener("keydown", keyHandler);
    document.addEventListener("click", clickHandler);
  });
}
