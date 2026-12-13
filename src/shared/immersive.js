const page = document.querySelector(".game-page");
const nav = page?.querySelector(".game-page-nav");
const fullscreenRoot = page;
let fullscreenRequested = false;

if (page) {
  page.classList.add("immersive-mode");
  document.documentElement.classList.add("game-immersive");

  if (nav && !nav.querySelector(".immersive-toggle")) {
    const button = document.createElement("button");
    button.id = "immersiveToggle";
    button.type = "button";
    button.className = "immersive-toggle";
    button.innerHTML = '<span>全屏</span><b>⛶</b>';
    button.addEventListener("click", toggleFullscreen);
    nav.prepend(button);
  }
}

function updateButton() {
  const button = document.getElementById("immersiveToggle");
  if (!button) return;
  const active = document.fullscreenElement === fullscreenRoot;
  button.querySelector("span").textContent = active ? "退出全屏" : "全屏";
  button.querySelector("b").textContent = "⛶";
  button.setAttribute("aria-pressed", String(active));
}

async function requestFullscreen() {
  if (!fullscreenRoot?.requestFullscreen || document.fullscreenElement) {
    updateButton();
    return false;
  }
  fullscreenRequested = true;
  try {
    await fullscreenRoot.requestFullscreen({ navigationUI: "hide" });
    return true;
  } catch {
    return false;
  } finally {
    updateButton();
  }
}

async function toggleFullscreen() {
  if (document.fullscreenElement === fullscreenRoot) {
    try { await document.exitFullscreen(); } catch {}
  } else {
    await requestFullscreen();
  }
  updateButton();
}

document.addEventListener("fullscreenchange", updateButton);
window.setTimeout(() => void requestFullscreen(), 180);
updateButton();

window.__mikuoImmersive = {
  request: requestFullscreen,
  toggle: toggleFullscreen,
  getState: () => ({
    classActive: Boolean(page?.classList.contains("immersive-mode")),
    fullscreen: document.fullscreenElement === fullscreenRoot,
    requested: fullscreenRequested,
    supported: typeof fullscreenRoot?.requestFullscreen === "function"
  })
};

