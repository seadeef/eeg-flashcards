const screen = () => document.getElementById("screen");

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
    <span class="prompt">How did that go?</span>
    <div class="jol-buttons">
      <button class="jol-btn" data-grade="1">1 — couldn't recall</button>
      <button class="jol-btn" data-grade="2">2 — recalled with difficulty</button>
      <button class="jol-btn" data-grade="3">3 — recalled</button>
      <button class="jol-btn" data-grade="4">4 — recalled easily</button>
    </div>`;
}

export function renderStartup(participantId) {
  screen().innerHTML = `
    <span class="stimulus">Ready.</span>
    <div class="spacer"></div>
    <span class="seed">Participant: ${participantId}</span>
    <div class="spacer"></div>
    <span class="prompt">Press space to begin.</span>`;
}

export function renderBreak() {
  screen().innerHTML = `
    <span class="stimulus">Break.</span>
    <div class="spacer"></div>
    <span class="prompt">Press space to continue when ready.</span>`;
}

export function renderHalfway() {
  screen().innerHTML = `
    <span class="stimulus">You're halfway through.</span>
    <div class="spacer"></div>
    <span class="prompt">Take a break if you need one.</span>
    <div class="spacer"></div>
    <span class="prompt">Press space to continue or B to break.</span>`;
}

export function renderEnd() {
  screen().innerHTML = `
    <span class="stimulus">Done. Thank you.</span>
    <div class="spacer"></div>
    <span class="prompt">Please notify the experimenter.</span>`;
}

export function showBreakHint() {
  document.body.classList.add("show-break-hint");
}

export function hideBreakHint() {
  document.body.classList.remove("show-break-hint");
}
