const screen = () => document.getElementById("screen");
const modeStrip = () => document.getElementById("mode-strip");
const modeLabel = () => document.getElementById("mode-label");

const MODE_COPY = {
  encode: {
    label: "STUDY",
  },
  retrieve: {
    label: "TEST",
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
    <div class="rating-buttons">
      <div class="rating-option" data-jol="1">
        <span class="rating-number">1</span>
        <span class="rating-label">Very easy</span>
      </div>
      <div class="rating-option" data-jol="2">
        <span class="rating-number">2</span>
        <span class="rating-label">Somewhat easy</span>
      </div>
      <div class="rating-option" data-jol="3">
        <span class="rating-number">3</span>
        <span class="rating-label">Somewhat hard</span>
      </div>
      <div class="rating-option" data-jol="4">
        <span class="rating-number">4</span>
        <span class="rating-label">Very hard</span>
      </div>
    </div>`;
}

export function renderGrade() {
  screen().innerHTML = `
    <span class="prompt">How hard was it to recall?</span>
    <div class="rating-buttons">
      <div class="rating-option rating-option-failure" data-grade="1">
        <span class="rating-number">1</span>
        <span class="rating-label">No recall</span>
      </div>
      <div class="rating-option" data-grade="2">
        <span class="rating-number">2</span>
        <span class="rating-label">Difficult</span>
      </div>
      <div class="rating-option" data-grade="3">
        <span class="rating-number">3</span>
        <span class="rating-label">Recalled</span>
      </div>
      <div class="rating-option" data-grade="4">
        <span class="rating-number">4</span>
        <span class="rating-label">Easy recall</span>
      </div>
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
    <div class="spacer"></div>
    <span class="prompt">Press T for a short training run.</span>
    <div class="spacer"></div>
    <span class="prompt">Press B between trials to take a break.</span>`;
}

export function renderTrainingComplete() {
  hideModeStrip();
  screen().innerHTML = `
    <span class="stimulus">Training complete.</span>
    <div class="spacer"></div>
    <span class="prompt">Press any key to return to the main start screen.</span>`;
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
