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

export function renderStartup(seed) {
  screen().innerHTML = `
    <span class="stimulus">Ready.</span>
    <div class="spacer"></div>
    <span class="seed">Seed: ${seed}</span>
    <div class="spacer"></div>
    <span class="prompt">Press space to begin.</span>`;
}

export function renderBreak(completedSets, totalSets) {
  screen().innerHTML = `
    <span class="stimulus">Break.</span>
    <div class="spacer"></div>
    <span class="prompt">You've completed ${completedSets} of ${totalSets} sets.</span>
    <div class="spacer"></div>
    <span class="prompt">The experimenter will check your headset. Press space when ready to continue.</span>`;
}

export function renderEnd() {
  screen().innerHTML = `
    <span class="stimulus">Done. Thank you.</span>
    <div class="spacer"></div>
    <span class="prompt">Please notify the experimenter.</span>`;
}
