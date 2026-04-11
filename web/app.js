const API_BASE = "/api";
const N_CARDS = 80;

const screen = document.getElementById("screen");
const strip = document.getElementById("progress-strip");
const stripLabel = document.getElementById("progress-label");

// --- seeded PRNG ---

function hashString(str) {
  let h = 5381;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

function mulberry32(seed) {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle(arr, seed) {
  const out = [...arr];
  const rng = mulberry32(seed);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// --- API client ---

async function api(method, path, body) {
  const opts = { method, headers: { "Content-Type": "application/json" } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(API_BASE + path, opts);
  const data = await res.json();
  return { status: res.status, data };
}

async function apiWithRetry(method, path, body, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      return await api(method, path, body);
    } catch (err) {
      if (i === retries - 1) throw err;
      showError("Connection lost. Retrying...");
      await new Promise(r => setTimeout(r, 1000 * (i + 1)));
    }
  }
}

// --- rendering ---

function showError(msg) {
  let banner = document.querySelector(".error-banner");
  if (!banner) {
    banner = document.createElement("div");
    banner.className = "error-banner";
    document.body.appendChild(banner);
  }
  banner.textContent = msg;
  setTimeout(() => banner.remove(), 4000);
}

function showStrip(index, total) {
  strip.hidden = false;
  stripLabel.textContent = `Card ${index + 1} of ${total}`;
}

function hideStrip() {
  strip.hidden = true;
}

function renderIdEntry() {
  hideStrip();
  screen.innerHTML = `
    <div class="prompt">Participant ID</div>
    <input class="id-input" type="text" id="id-field" autocomplete="off" autofocus>
    <button class="btn" data-action="id-submit">Continue</button>
  `;
  screen.querySelector("#id-field").focus();
}

function renderInstructions(participantId) {
  hideStrip();
  screen.innerHTML = `
    <div class="title">Retention Test</div>
    <ul class="instructions">
      <li>Do not use any outside resources or notes.</li>
      <li>For each Swahili word, type the English translation and press Enter.</li>
      <li>If you cannot remember, press <strong>Skip</strong>.</li>
      <li>Try to answer in a reasonable amount of time.</li>
      <li>Please complete the entire test in one sitting without distractions.</li>
    </ul>
    <button class="btn" data-action="begin">Begin Test</button>
  `;
}

function renderCard(card, index, total) {
  showStrip(index, total);
  screen.innerHTML = `
    <div class="stimulus">${card.swahili}</div>
    <input class="answer-input" type="text" id="answer-field" autocomplete="off" autofocus>
    <div class="button-row">
      <button class="btn" data-action="submit">Submit</button>
      <button class="btn btn-skip" data-action="skip" hidden>Skip</button>
    </div>
  `;
  screen.querySelector("#answer-field").focus();
  setTimeout(() => {
    const skipBtn = screen.querySelector('[data-action="skip"]');
    if (skipBtn) skipBtn.hidden = false;
  }, 5000);
}

function renderDone() {
  hideStrip();
  screen.innerHTML = `
    <div class="stimulus">Test complete.</div>
    <div class="spacer" style="height:24px"></div>
    <div class="prompt">Thank you. You may close this window.</div>
  `;
}

function renderLoadError() {
  hideStrip();
  screen.innerHTML = `
    <div class="prompt">Failed to load. Please refresh the page.</div>
  `;
}

// --- main ---

async function main() {
  let flashcards;
  try {
    flashcards = await fetch("flashcards.json").then(r => r.json());
  } catch {
    renderLoadError();
    return;
  }

  const params = new URLSearchParams(window.location.search);
  let participantId = params.get("id");

  if (!participantId) {
    participantId = await getIdFromUser();
  }

  const progress = await apiWithRetry("GET", `/progress?participant_id=${participantId}`);

  if (progress.data.status === "ended") {
    renderDone();
    return;
  }

  const nCards = progress.data.n_cards || N_CARDS;
  const seed = hashString(participantId);
  const cards = seededShuffle(
    flashcards.slice(0, nCards).map((c, i) => ({ ...c, pairIndex: i })),
    seed
  );

  let currentIndex = 0;

  if (progress.data.status === "in_progress") {
    currentIndex = progress.data.current_card_index;
  } else {
    await showInstructions(participantId);
    const startRes = await apiWithRetry("POST", "/start", { participant_id: participantId, n_cards: nCards });
    if (startRes.status !== 200 && startRes.status !== 409) {
      showError("Failed to start session.");
      return;
    }
  }

  await runTest(participantId, cards, currentIndex);
}

function getIdFromUser() {
  return new Promise(resolve => {
    renderIdEntry();

    function handleSubmit() {
      const val = document.getElementById("id-field").value.trim();
      if (!val) return;
      screen.removeEventListener("click", onClick);
      screen.removeEventListener("keydown", onKey);
      resolve(val);
    }

    function onClick(e) {
      if (e.target.dataset.action === "id-submit") handleSubmit();
    }

    function onKey(e) {
      if (e.key === "Enter") handleSubmit();
    }

    screen.addEventListener("click", onClick);
    screen.addEventListener("keydown", onKey);
  });
}

function showInstructions(participantId) {
  return new Promise(resolve => {
    renderInstructions(participantId);

    function onClick(e) {
      if (e.target.dataset.action === "begin") {
        screen.removeEventListener("click", onClick);
        resolve();
      }
    }

    screen.addEventListener("click", onClick);
  });
}

async function runTest(participantId, cards, startIndex) {
  const pending = [];

  for (let i = startIndex; i < cards.length; i++) {
    const answer = await showCard(cards[i], i, cards.length);

    pending.push(apiWithRetry("POST", "/answer", {
      participant_id: participantId,
      pair_index: cards[i].pairIndex,
      answer,
    }));
  }

  await Promise.all(pending);
  renderDone();
}

function showCard(card, index, total) {
  return new Promise(resolve => {
    renderCard(card, index, total);

    function submit() {
      const val = document.getElementById("answer-field").value.trim();
      if (!val) return;
      cleanup();
      resolve(val);
    }

    function skip() {
      cleanup();
      resolve("");
    }

    function onClick(e) {
      if (e.target.dataset.action === "submit") submit();
      if (e.target.dataset.action === "skip") skip();
    }

    function onKey(e) {
      if (e.key === "Enter") submit();
    }

    function cleanup() {
      screen.removeEventListener("click", onClick);
      screen.removeEventListener("keydown", onKey);
    }

    screen.addEventListener("click", onClick);
    screen.addEventListener("keydown", onKey);
  });
}

main();
