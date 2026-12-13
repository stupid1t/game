const GAME_GUIDES = {
  tower: [
    ["左摇杆 / 十字键", "移动房子"],
    ["A / RT", "放下房子"],
    ["B", "收回一层"],
    ["X", "显示重心线"],
    ["Y", "听提示"],
    ["LB / LT", "慢速微调"],
    ["Menu", "暂停游戏"]
  ],
  foxlight: [
    ["左摇杆", "移动小狐狸"],
    ["LT / RT", "加速"],
    ["A", "道具能力"],
    ["B", "隐身"],
    ["X", "冲刺"],
    ["Y", "强力震退"],
    ["Menu", "暂停游戏"]
  ],
  "pulse-maze": [
    ["左摇杆 / 十字键", "移动灯芽"],
    ["右摇杆", "移动视角"],
    ["LT / RT", "近 / 远镜头"],
    ["A", "开始 / 确认"],
    ["Menu", "暂停游戏"]
  ]
};

const gameId = location.pathname.includes("pulse-maze")
  ? "pulse-maze"
  : location.pathname.includes("foxlight")
    ? "foxlight"
    : "tower";

const baseUrl = new URL(import.meta.env.BASE_URL, window.location.origin);
const gameHouseUrl = new URL("index.html", baseUrl).href;

const root = document.createElement("div");
root.id = "mikuoSystemMenu";
root.innerHTML = `
  <div class="system-shell" hidden role="dialog" aria-modal="true" aria-labelledby="systemMenuTitle">
    <div class="system-menu-card">
      <div class="system-menu-head">
        <div>
          <p class="system-menu-kicker">STEAM STYLE · GAME OVERLAY</p>
          <h2 id="systemMenuTitle">游戏菜单</h2>
        </div>
        <span class="system-menu-status"><i></i><span>${document.title}</span></span>
      </div>
      <div class="system-guide" id="systemGuide" hidden></div>
      <div class="system-menu-list" id="systemMenuList"></div>
      <div class="system-menu-help">
        <span><b>十字键 / 左摇杆</b> 选择</span>
        <span><b>A</b> 确认</span>
        <span><b>B</b> 返回 / 关闭</span>
        <span><b>View</b> 游戏菜单</span>
      </div>
    </div>
  </div>
`;
(document.querySelector(".game-page") || document.body).append(root);

const shell = root.querySelector(".system-shell");
const list = root.querySelector("#systemMenuList");
const guideHost = root.querySelector("#systemGuide");
const title = root.querySelector("#systemMenuTitle");
const nav = document.querySelector(".game-page-nav");
let selected = 0;
let isOpen = false;
let currentView = "main";
let previousButtons = new Map();
let stickLockedUntil = 0;

if (nav && !nav.querySelector(".system-menu-trigger")) {
  const trigger = document.createElement("button");
  trigger.type = "button";
  trigger.className = "system-menu-trigger";
  trigger.id = "systemMenuTrigger";
  trigger.innerHTML = "<span>游戏菜单</span><b>VIEW</b>";
  trigger.addEventListener("click", openMenu);
  nav.append(trigger);
}

function getOptions() {
  if (currentView === "guide") {
    return [
      { id: "back", mark: "↩", label: "返回游戏菜单", hint: "回到上一层菜单", key: "A" },
      { id: "exit", mark: "←", label: "返回游戏屋", hint: "退出当前游戏，重新选择", key: "A" }
    ];
  }
  if (currentView === "settings") {
    return [
      { id: "sound", mark: "♫", label: "切换声音", hint: "语音、音乐和提示音", key: "A" },
      { id: "vibration", mark: "≈", label: "震动测试", hint: "确认手柄震动是否可用", key: "A" },
      { id: "fullscreen", mark: "⛶", label: "切换全屏", hint: "全屏与窗口模式", key: "A" },
      { id: "back", mark: "↩", label: "返回游戏菜单", hint: "回到上一层菜单", key: "A" },
      { id: "exit", mark: "←", label: "返回游戏屋", hint: "退出当前游戏，重新选择", key: "A" }
    ];
  }
  return [
    { id: "resume", mark: "▶", label: "继续游戏", hint: "回到当前游戏", key: "A" },
    { id: "restart", mark: "↻", label: "重新开始", hint: "从这一款游戏的开头再玩", key: "A" },
    { id: "guide", mark: "?", label: "操作指南", hint: "查看手柄按键说明", key: "A" },
    { id: "settings", mark: "⚙", label: "游戏设置", hint: "声音、震动与全屏", key: "A" },
    { id: "exit", mark: "←", label: "返回游戏屋", hint: "退出当前游戏，重新选择", key: "A" }
  ];
}

function render() {
  title.textContent = currentView === "guide" ? "操作指南" : currentView === "settings" ? "游戏设置" : "游戏菜单";
  const options = getOptions();
  selected = Math.min(selected, options.length - 1);
  guideHost.hidden = currentView !== "guide";
  guideHost.innerHTML = currentView === "guide"
    ? `<div class="system-guide-grid">${(GAME_GUIDES[gameId] || []).map(([keys, action], index) => `
        <div class="system-guide-item">
          <span class="system-guide-index">${String(index + 1).padStart(2, "0")}</span>
          <strong>${keys}</strong>
          <small>${action}</small>
        </div>`).join("")}</div>`
    : "";
  list.innerHTML = "";
  options.forEach((option, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "system-option";
    button.dataset.option = option.id;
    button.classList.toggle("is-selected", index === selected);
    button.setAttribute("aria-pressed", String(index === selected));
    button.innerHTML = `
      <span class="system-option-mark" aria-hidden="true">${option.mark}</span>
      <span class="system-option-copy"><strong>${option.label}</strong><small>${option.hint}</small></span>
      <span class="system-option-key">${option.key}</span>
    `;
    button.addEventListener("click", () => chooseOption(index));
    list.append(button);
  });
}

function setView(view) {
  currentView = view;
  selected = 0;
  render();
}

function getPad() {
  if (!navigator.getGamepads) return null;
  return Array.from(navigator.getGamepads()).find(Boolean) || null;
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

function openMenu() {
  if (isOpen) return;
  isOpen = true;
  currentView = "main";
  selected = 0;
  render();
  window.dispatchEvent(new CustomEvent("mikuo:pause-request"));
  shell.hidden = false;
  document.documentElement.classList.add("mikuo-system-open");
  list.children[0]?.focus({ preventScroll: true });
}

function closeMenu(resume = true) {
  if (!isOpen) return;
  isOpen = false;
  shell.hidden = true;
  document.documentElement.classList.remove("mikuo-system-open");
  if (resume) window.dispatchEvent(new CustomEvent("mikuo:resume-request"));
}

function chooseOption(index) {
  selected = index;
  render();
  const option = getOptions()[index];
  if (!option) return;
  if (option.id === "resume") closeMenu(true);
  if (option.id === "guide") setView("guide");
  if (option.id === "settings") setView("settings");
  if (option.id === "back") setView("main");
  if (option.id === "sound") window.dispatchEvent(new CustomEvent("mikuo:toggle-sound"));
  if (option.id === "vibration") window.dispatchEvent(new CustomEvent("mikuo:vibration-test"));
  if (option.id === "fullscreen") window.__mikuoImmersive?.toggle?.();
  if (option.id === "restart") {
    closeMenu(false);
    window.location.reload();
  }
  if (option.id === "exit") {
    closeMenu(false);
    window.location.assign(gameHouseUrl);
  }
}

function moveSelection(delta) {
  const options = getOptions();
  selected = (selected + delta + options.length) % options.length;
  render();
}

function poll() {
  const pad = getPad();
  if (!pad) return;
  if (!isOpen && edge(pad, 8)) {
    openMenu();
    return;
  }
  if (!isOpen) return;
  if (edge(pad, 8)) {
    closeMenu(true);
    return;
  }
  if (edge(pad, 1)) {
    if (currentView === "main") closeMenu(true);
    else setView("main");
    return;
  }
  if (edge(pad, 0)) {
    chooseOption(selected);
    return;
  }
  if (edge(pad, 12)) moveSelection(-1);
  if (edge(pad, 13)) moveSelection(1);
  const stickY = Number(pad.axes?.[1] || 0);
  if (Math.abs(stickY) > 0.55 && performance.now() > stickLockedUntil) {
    moveSelection(stickY < 0 ? -1 : 1);
    stickLockedUntil = performance.now() + 220;
  }
}

window.setInterval(poll, 55);
window.__mikuoSystemMenu = {
  open: openMenu,
  close: closeMenu,
  getState: () => ({ open: isOpen, selected: getOptions()[selected]?.id, view: currentView })
};



