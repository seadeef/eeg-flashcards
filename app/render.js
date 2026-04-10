const screen = () => document.getElementById("screen");
const modeStrip = () => document.getElementById("mode-strip");
const modeLabel = () => document.getElementById("mode-label");

const MODE_COPY = {
  encode: {
    label: "STUDY",
    title: "Study block",
    body: "Learn each word pair, then rate how hard it was to learn.",
  },
  retrieve: {
    label: "TEST",
    title: "Test block",
    body: "Try to recall the English word, then rate how difficult recall felt.",
  },
};

export function hideModeStrip() {
  modeStrip().hidden = true;
  document.body.dataset.mode = "";
}

export function showModeStrip(mode) {
  const copy = MODE_COPY[mode];
  modeLabel().textContent = copy.label;
  modeStrip().hidden = false;
  document.body.dataset.mode = mode;
}

export function renderBlank() {
  screen().innerHTML = "";
}

export function renderFixation() {
  screen().innerHTML = `
    <div class="study-pair">
      <span class="stimulus">+</span>
      <span class="stimulus" style="visibility:hidden">\u00A0</span>
    </div>`;
}

export function renderCue(card) {
  screen().innerHTML = `
    <div class="study-pair">
      <span class="stimulus">${card.swahili}</span>
      <span class="stimulus" style="visibility:hidden">${card.english}</span>
    </div>`;
}

export function renderStudy(card) {
  screen().innerHTML = `
    <div class="study-pair">
      <span class="stimulus">${card.swahili}</span>
      <span class="stimulus">${card.english}</span>
    </div>`;
}

export function renderJol() {
  screen().innerHTML = `
    <span class="prompt">How hard was that to learn?</span>
    <div class="jol-buttons">
      <button class="jol-btn" data-jol="1">1 — very easy</button>
      <button class="jol-btn" data-jol="2">2 — somewhat easy</button>
      <button class="jol-btn" data-jol="3">3 — somewhat hard</button>
      <button class="jol-btn" data-jol="4">4 — very hard</button>
    </div>`;
}

export function renderGrade() {
  screen().innerHTML = `
    <span class="prompt">How hard was it to recall?</span>
    <div class="jol-buttons">
      <button class="jol-btn" data-grade="1">1 — couldn't recall</button>
      <button class="jol-btn" data-grade="2">2 — recalled with difficulty</button>
      <button class="jol-btn" data-grade="3">3 — recalled</button>
      <button class="jol-btn" data-grade="4">4 — recalled easily</button>
    </div>`;
}

export function renderStartup(participantId) {
  hideModeStrip();
  screen().innerHTML = `
    <span class="stimulus">Ready.</span>
    <div class="spacer"></div>
    <span class="seed">Participant: ${participantId}</span>
    <div class="spacer"></div>
    <span class="prompt">Press space to begin.</span>
    <div class="startup-hint">Press B between trials to take a break.</div>`;
}

export function renderModeTransition(mode) {
  const copy = MODE_COPY[mode];
  showModeStrip(mode);
  screen().innerHTML = `
    <div class="mode-transition-card">
      <div class="mode-transition-eyebrow">${copy.label}</div>
      <div class="mode-transition-title">${copy.title}</div>
      <div class="mode-transition-body">${copy.body}</div>
    </div>`;
}

export function renderBreak() {
  hideModeStrip();
  screen().innerHTML = `
    <span class="prompt">Press space to continue when ready.</span>`;
}

export function renderEnd() {
  hideModeStrip();
  screen().innerHTML = `
    <span class="stimulus">Done. Thank you.</span>
    <div class="spacer"></div>
    <span class="prompt">Please notify the experimenter.</span>`;
}
