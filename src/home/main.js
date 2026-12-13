import { games } from "/src/games/registry.js";
import { watchGamepadStatus } from "/src/shared/gamepad-status.js";

const canonicalHomeUrl = new URL(import.meta.env.BASE_URL, window.location.origin);
const homeEntryPath = new URL("index.html", canonicalHomeUrl).pathname;
if (window.location.pathname === homeEntryPath) {
  window.history.replaceState(null, "", canonicalHomeUrl.href);
}

const gameList = document.getElementById("gameList");
const featuredArt = document.getElementById("featuredArt");
const featureTags = document.getElementById("featureTags");
const featureTitle = document.getElementById("featureTitle");
const featureDescription = document.getElementById("featureDescription");
const featureStats = document.getElementById("featureStats");
const playLink = document.getElementById("playLink");
const launchTitle = document.getElementById("launchTitle");
const launchControls = document.getElementById("launchControls");
const fullscreenButton = document.getElementById("fullscreenButton");
const libraryCount = document.getElementById("libraryCount");
const padPill = document.getElementById("padPill");
const padText = document.getElementById("padText");

const artByGame = {
  tower: `
    <span class="card-sun"></span>
    <span class="stack-block stack-one"></span>
    <span class="stack-block stack-two"></span>
    <span class="stack-block stack-three"></span>
    <span class="stack-block stack-four"></span>
    <span class="card-cloud"></span>
  `,
  foxlight: `
    <span class="fox-moon"></span>
    <span class="fox-star star-a"></span>
    <span class="fox-star star-b"></span>
    <span class="fox-star star-c"></span>
    <span class="fox-pond"></span>
    <span class="fox-flower"></span>
    <span class="fox-figure">
      <span class="fox-face"></span>
      <span class="fox-tail"></span>
    </span>
  `,
  "pulse-maze": `
    <span class="pulse-glow"></span>
    <span class="pulse-wall pulse-wall-a"></span>
    <span class="pulse-wall pulse-wall-b"></span>
    <span class="pulse-wall pulse-wall-c"></span>
    <span class="pulse-seed pulse-star-a"></span>
    <span class="pulse-seed pulse-star-b"></span>
    <span class="pulse-door"></span>
    <span class="pulse-bud"><i></i></span>
  `
};

let selectedIndex = 0;
let stickLockedUntil = 0;
const previousButtons = new Map();

function readBest(game) {
  if (!game.bestKey) return null;
  try {
    const value = parseInt(localStorage.getItem(game.bestKey) || "0", 10) || 0;
    return `${game.bestLabel || "最高"} ${value}${game.bestUnit ? ` ${game.bestUnit}` : ""}`;
  } catch {
    return null;
  }
}

function renderLibrary() {
  libraryCount.textContent = String(games.length).padStart(2, "0");
  games.forEach((game, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "library-item";
    button.dataset.game = game.id;
    button.dataset.index = String(index);
    button.setAttribute("aria-pressed", String(index === selectedIndex));
    button.innerHTML = `
      <span class="library-number">${String(index + 1).padStart(2, "0")}</span>
      <span class="library-copy">
        <strong>${game.title}</strong>
        <small>${game.tags.join(" · ")}</small>
      </span>
      <span class="library-key">A</span>
    `;
    button.addEventListener("click", () => selectGame(index, { focusList: true }));
    gameList.append(button);
  });
  gameList.setAttribute("aria-activedescendant", `game-option-${games[selectedIndex].id}`);
}

function selectGame(index, options = {}) {
  selectedIndex = Math.max(0, Math.min(games.length - 1, index));
  const game = games[selectedIndex];
  const best = readBest(game);

  [...gameList.children].forEach((button, buttonIndex) => {
    const active = buttonIndex === selectedIndex;
    button.classList.toggle("is-selected", active);
    button.setAttribute("aria-pressed", String(active));
    button.id = `game-option-${games[buttonIndex].id}`;
  });

  featuredArt.className = `feature-art card-art ${game.art}-art`;
  featuredArt.innerHTML = artByGame[game.art] || "";
  featureTags.innerHTML = game.tags.map((tag) => `<span>${tag}</span>`).join("");
  featureTitle.textContent = game.title;
  featureDescription.textContent = game.description;
  featureStats.innerHTML = `
    <span><b>${game.players}</b></span>
    <span><b>${game.duration}</b></span>
    ${best ? `<span>${best}</span>` : ""}
  `;
  playLink.href = game.route;
  launchTitle.textContent = `启动 ${game.title}`;
  launchControls.textContent = game.controls;
  document.body.dataset.accent = game.accent || "day";

  if (options.focusList) {
    gameList.children[selectedIndex]?.focus({ preventScroll: true });
  }
}

function moveSelection(delta, source = "keyboard") {
  if (source === "stick" && performance.now() < stickLockedUntil) return;
  selectGame((selectedIndex + delta + games.length) % games.length);
  if (source === "stick") stickLockedUntil = performance.now() + 220;
  window.__gameHouseSelection?.select?.(selectedIndex);
}

function launchSelected() {
  window.location.assign(games[selectedIndex].route);
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {}
}

function pressed(pad, index) {
  return Boolean(pad?.buttons[index]?.pressed || (pad?.buttons[index]?.value || 0) > 0.5);
}

function edge(pad, index) {
  const current = pressed(pad, index);
  const previous = Boolean(previousButtons.get(index));
  previousButtons.set(index, current);
  return current && !previous;
}

function pollController() {
  if (!navigator.getGamepads) return;
  const pad = Array.from(navigator.getGamepads()).find(Boolean);
  if (!pad) return;
  if (edge(pad, 12)) moveSelection(-1);
  if (edge(pad, 13)) moveSelection(1);
  if (edge(pad, 0) || edge(pad, 9)) launchSelected();
  if (edge(pad, 2)) toggleFullscreen();
  const stickY = Number(pad.axes?.[1] || 0);
  if (Math.abs(stickY) > 0.55) moveSelection(stickY < 0 ? -1 : 1, "stick");
}

renderLibrary();
selectGame(0);
watchGamepadStatus(padPill, padText);

fullscreenButton.addEventListener("click", toggleFullscreen);
playLink.addEventListener("click", () => {
  window.location.assign(playLink.href);
});

window.addEventListener("keydown", (event) => {
  if (["ArrowUp", "KeyW"].includes(event.code)) {
    event.preventDefault();
    moveSelection(-1);
  } else if (["ArrowDown", "KeyS"].includes(event.code)) {
    event.preventDefault();
    moveSelection(1);
  } else if (["Enter", "Space"].includes(event.code) && !event.repeat) {
    event.preventDefault();
    launchSelected();
  } else if (event.code === "KeyF" && !event.repeat) {
    event.preventDefault();
    toggleFullscreen();
  }
});

window.setInterval(pollController, 60);
window.__gameHouseSelection = Object.freeze({
  getState: () => ({ selected: games[selectedIndex].id, index: selectedIndex, open: false }),
  select: (index) => selectGame(index)
});

