import { LocalLoopMusic } from "/src/shared/background-music.js";

(() => {
  "use strict";

  const VIEW_WIDTH = 960;
  let VIEW_HEIGHT = 600;
  const WORLD_WIDTH = 4200;
  const WORLD_HEIGHT = 3000;
  const STAR_COUNT = 42;
  const ABILITY_ITEM_COUNT = 9;
  const BOT_COUNT = 11;
  const PLAYER_BASE_RADIUS = 17;
  const DASH_SPEED = 760;
  const EAT_SIZE_RATIO = 1.12;
  const STAR_GROWTH = 0.42;
  const BOT_NAMES = [
    "闪闪",
    "团团",
    "豆豆",
    "米粒",
    "咕噜",
    "小满",
    "泡泡",
    "毛毛",
    "月牙",
    "山岳",
    "吞吞",
  ];
  const BOT_COLORS = [
    "#9ed8c2",
    "#e3b3a0",
    "#a8b9df",
    "#e6cb86",
    "#c5a8d6",
    "#94c8de",
    "#dca8b8",
    "#b8d595",
    "#d7b8e0",
  ];
  const BOT_PROFILES = [
    { size: "灵巧", minRadius: 12, maxRadius: 15, aggression: 1.18, speed: 1.1 },
    { size: "普通", minRadius: 14, maxRadius: 17, aggression: 0.94, speed: 1.02 },
    { size: "普通", minRadius: 15, maxRadius: 19, aggression: 1.0, speed: 1.0 },
    { size: "成长", minRadius: 20, maxRadius: 26, aggression: 1.08, speed: 1.03 },
    { size: "成长", minRadius: 23, maxRadius: 30, aggression: 1.12, speed: 1.02 },
    { size: "大型", minRadius: 31, maxRadius: 39, aggression: 1.2, speed: 1.06 },
    { size: "大型", minRadius: 36, maxRadius: 46, aggression: 1.24, speed: 1.08 },
    { size: "巨型", minRadius: 49, maxRadius: 58, aggression: 1.3, speed: 1.05 },
    { size: "巨灵", minRadius: 58, maxRadius: 68, aggression: 1.36, speed: 1.08 },
    { size: "巨无霸", minRadius: 82, maxRadius: 98, aggression: 1.56, speed: 0.94 },
    { size: "吞天巨灵", minRadius: 104, maxRadius: 120, aggression: 1.72, speed: 0.9 },
  ];
  const TAU = Math.PI * 2;
  const COLORS = Object.freeze({
    night: "#071a24",
    nightDeep: "#041016",
    nightSoft: "#0d2a34",
    cream: "#fff1d2",
    fox: "#ffd18a",
    gold: "#ffe56b",
    coral: "#f06a8a",
    coralDark: "#8e3653",
    mint: "#7be0c3",
    ghost: "#eef8f4",
    ghostGlow: "#b9e4e6",
    ink: "#10252f",
  });

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const minimapCanvas = document.getElementById("minimapCanvas");
  const minimapCtx = minimapCanvas.getContext("2d");
  const scoreValue = document.getElementById("scoreValue");
  const comboValue = document.getElementById("comboValue");
  const comboCard = document.getElementById("comboCard");
  const sizeValue = document.getElementById("sizeValue");
  const scoreLabel = document.getElementById("scoreLabel");
  const comboLabel = document.getElementById("comboLabel");
  const sizeLabel = document.getElementById("sizeLabel");
  const skillSlots = {
    dash: document.querySelector('[data-skill="dash"]'),
    ability: document.querySelector('[data-skill="ability"]'),
    stealth: document.querySelector('[data-skill="stealth"]'),
    shockwave: document.querySelector('[data-skill="shockwave"]'),
  };
  const skillUi = {
    dashCount: document.getElementById("dashCount"),
    dashProgress: document.getElementById("dashProgress"),
    dashText: document.getElementById("dashSkillText"),
    abilityCount: document.getElementById("abilityCount"),
    abilityProgress: document.getElementById("abilityProgress"),
    abilityText: document.getElementById("abilitySkillText"),
    stealthCount: document.getElementById("stealthCount"),
    stealthProgress: document.getElementById("stealthProgress"),
    stealthText: document.getElementById("stealthSkillText"),
    shockwaveCount: document.getElementById("shockwaveCount"),
    shockwaveProgress: document.getElementById("shockwaveProgress"),
    shockwaveText: document.getElementById("shockwaveSkillText"),
  };
  const gameShell = document.querySelector(".game-shell");
  const skillDock = document.getElementById("skillDock");
  const skillDockP2 = skillDock.cloneNode(true);
  skillDockP2.id = "skillDockP2";
  skillDockP2.classList.add("skill-dock-mirror");
  skillDockP2.setAttribute("aria-hidden", "true");
  skillDockP2.hidden = true;
  skillDockP2.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));
  gameShell.append(skillDockP2);
  const skillSlotsP2 = {
    dash: skillDockP2.querySelector('[data-skill="dash"]'),
    ability: skillDockP2.querySelector('[data-skill="ability"]'),
    stealth: skillDockP2.querySelector('[data-skill="stealth"]'),
    shockwave: skillDockP2.querySelector('[data-skill="shockwave"]'),
  };
  const skillUiP2 = {
    dashCount: skillSlotsP2.dash.querySelector(".skill-count"),
    dashProgress: skillSlotsP2.dash.querySelector(".skill-progress i"),
    dashText: skillSlotsP2.dash.querySelector(".skill-cost"),
    abilityCount: skillSlotsP2.ability.querySelector(".skill-count"),
    abilityProgress: skillSlotsP2.ability.querySelector(".skill-progress i"),
    abilityText: skillSlotsP2.ability.querySelector(".skill-cost"),
    stealthCount: skillSlotsP2.stealth.querySelector(".skill-count"),
    stealthProgress: skillSlotsP2.stealth.querySelector(".skill-progress i"),
    stealthText: skillSlotsP2.stealth.querySelector(".skill-cost"),
    shockwaveCount: skillSlotsP2.shockwave.querySelector(".skill-count"),
    shockwaveProgress: skillSlotsP2.shockwave.querySelector(".skill-progress i"),
    shockwaveText: skillSlotsP2.shockwave.querySelector(".skill-cost"),
  };
  const connectionPill = document.getElementById("connectionPill");
  const connectionText = document.getElementById("connectionText");
  const startOverlay = document.getElementById("startOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const finalScore = document.getElementById("finalScore");
  const bestScore = document.getElementById("bestScore");
  const resultMessage = document.getElementById("resultMessage");
  const lobbyStatus = document.getElementById("lobbyStatus");
  const toast = document.getElementById("toast");
  const gameStatus = document.getElementById("gameStatus");
  const pauseButton = document.getElementById("pauseButton");
  const startButton = document.getElementById("startButton");
  const splitStartButton = document.getElementById("splitStartButton");
  const fullscreenRoot = document.querySelector(".game-page");
  const menuOptions = [...document.querySelectorAll(".menu-option")];
  const resumeButton = document.getElementById("resumeButton");
  const restartButton = document.getElementById("restartButton");
  const touchControls = document.getElementById("touchControls");
  const joystick = document.getElementById("joystick");
  const joystickKnob = document.getElementById("joystickKnob");
  const dashButton = document.getElementById("dashButton");
  const abilityButton = document.getElementById("abilityButton");
  const stealthButton = document.getElementById("stealthButton");
  const shockwaveButton = document.getElementById("shockwaveButton");

  const ABILITY_TYPES = Object.freeze({
    magnet: {
      name: "星光磁铁",
      shortName: "磁铁",
      duration: 4.2,
    },
    shield: {
      name: "保护泡泡",
      shortName: "泡泡",
      duration: 8,
    },
    slow: {
      name: "定身露水",
      shortName: "定身",
      duration: 4.2,
    },
    blaster: {
      name: "星光弹弓",
      shortName: "弹弓",
      duration: 8,
    },
  });
  const ABILITY_IDS = Object.keys(ABILITY_TYPES);
  const STEALTH_COST = 60;
  const SHOCKWAVE_COST = 180;
  const SHOCKWAVE_RADIUS = 460;
  const STEALTH_COOLDOWN = 2.4;
  const SHOCKWAVE_COOLDOWN = 2.8;
  const STEALTH_CAST_TIME = 0.55;
  const ABILITY_CAST_TIME = 0.55;
  const BULLET_SPEED = 760;
  const BULLET_LIFE = 1.35;
  const SHOT_COOLDOWN = 0.22;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const distanceSquared = (a, b) => {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy;
  };
  const randomBetween = (min, max) => min + Math.random() * (max - min);
  const easeOut = (value) => 1 - (1 - value) * (1 - value);

  function loadBestScore() {
    try {
      const saved = Number.parseInt(localStorage.getItem("foxlight-best") || "0", 10);
      return Number.isFinite(saved) ? saved : 0;
    } catch {
      return 0;
    }
  }

  function saveBestScore(value) {
    try {
      localStorage.setItem("foxlight-best", String(value));
    } catch {
      // The game remains playable when storage is unavailable.
    }
  }

  class AudioEngine {
    constructor() {
      this.context = null;
      this.muted = false;
      this.lastEvent = "";
      this.masterGain = null;
      this.compressor = null;
    }

    unlock() {
      if (this.muted) return;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!this.context) {
        this.context = new AudioContextClass();
        this.masterGain = this.context.createGain();
        this.compressor = this.context.createDynamicsCompressor();
        this.masterGain.gain.value = 0.88;
        this.compressor.threshold.value = -16;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 7;
        this.compressor.attack.value = 0.003;
        this.compressor.release.value = 0.2;
        this.masterGain.connect(this.compressor);
        this.compressor.connect(this.context.destination);
      }
      if (this.context.state === "suspended") {
        this.context.resume().catch(() => {});
      }
    }

    tone(frequency, duration, options = {}) {
      if (!this.context || this.muted) return;
      const {
        type = "sine",
        volume = 0.035,
        delay = 0,
        endFrequency = frequency,
      } = options;
      const start = this.context.currentTime + delay;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      const boostedVolume = clamp(volume * 5.2, 0.04, 0.34);
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(30, endFrequency),
        start + duration,
      );
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(boostedVolume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(this.masterGain);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.02);
    }

    score(combo) {
      this.lastEvent = "score";
      const base = 520 + Math.min(combo, 5) * 65;
      this.tone(base, 0.11, { type: "triangle", volume: 0.025, endFrequency: base * 1.35 });
      this.tone(base * 1.5, 0.09, {
        type: "sine",
        volume: 0.018,
        delay: 0.06,
        endFrequency: base * 1.8,
      });
    }

    brave() {
      this.lastEvent = "brave";
      this.tone(690, 0.16, { type: "triangle", volume: 0.03, endFrequency: 1030 });
      this.tone(880, 0.14, {
        type: "sine",
        volume: 0.018,
        delay: 0.05,
        endFrequency: 1380,
      });
    }

    dash() {
      this.lastEvent = "dash";
      this.tone(230, 0.13, { type: "sawtooth", volume: 0.018, endFrequency: 560 });
    }

    abilityPickup() {
      this.lastEvent = "ability-pickup";
      this.tone(560, 0.12, { type: "triangle", volume: 0.026, endFrequency: 840 });
      this.tone(840, 0.16, {
        type: "sine",
        volume: 0.018,
        delay: 0.07,
        endFrequency: 1120,
      });
    }

    cast() {
      this.lastEvent = "cast";
      this.tone(390, 0.24, { type: "triangle", volume: 0.022, endFrequency: 610 });
    }

    abilityActivate() {
      this.lastEvent = "ability-activate";
      this.tone(420, 0.18, { type: "triangle", volume: 0.03, endFrequency: 850 });
    }

    stealth() {
      this.lastEvent = "stealth";
      this.tone(320, 0.2, { type: "sine", volume: 0.022, endFrequency: 120 });
    }

    shockwave() {
      this.lastEvent = "shockwave";
      this.tone(120, 0.34, { type: "sawtooth", volume: 0.028, endFrequency: 42 });
      this.tone(260, 0.24, {
        type: "triangle",
        volume: 0.024,
        delay: 0.03,
        endFrequency: 90,
      });
    }

    shoot() {
      this.lastEvent = "shoot";
      this.tone(820, 0.08, {
        type: "square",
        volume: 0.022,
        endFrequency: 360,
      });
    }

    ghostPop() {
      this.lastEvent = "ghost-pop";
      this.tone(540, 0.12, {
        type: "triangle",
        volume: 0.024,
        endFrequency: 180,
      });
    }

    shieldBreak() {
      this.lastEvent = "shield-break";
      this.tone(620, 0.2, { type: "triangle", volume: 0.028, endFrequency: 210 });
    }

    bump() {
      this.lastEvent = "denied";
      this.tone(130, 0.08, { type: "sine", volume: 0.012, endFrequency: 90 });
    }

    gameOver() {
      this.lastEvent = "game-over";
      this.tone(320, 0.26, { type: "triangle", volume: 0.03, endFrequency: 150 });
      this.tone(180, 0.42, {
        type: "sine",
        volume: 0.026,
        delay: 0.12,
        endFrequency: 72,
      });
    }
  }

  class InputController {
    constructor(options = {}) {
      this.padSlot = options.padSlot ?? null;
      this.layout = options.layout || "hybrid";
      this.touchEnabled = options.touchEnabled !== false;
      this.keyboardEnabled = options.keyboardEnabled !== false;
      this.allowPadDiscovery = options.allowPadDiscovery !== false;
      this.keys = new Set();
      this.touchX = 0;
      this.touchY = 0;
      this.touchActions = {
        dash: false,
        ability: false,
        stealth: false,
        shockwave: false,
      };
      this.touchPointerId = null;
      this.current = {};
      this.previous = {};
      this.justPressed = {};
      this.justReleased = {};
      this.padConnected = false;
      this.padIndex = null;
      this.padId = "";
      this.onPadChange = null;
      this.movementKeys =
        this.layout === "arrows"
          ? new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"])
          : this.layout === "wasd"
            ? new Set(["KeyA", "KeyD", "KeyW", "KeyS"])
            : new Set([
                "ArrowLeft",
                "ArrowRight",
                "ArrowUp",
                "ArrowDown",
                "KeyA",
                "KeyD",
                "KeyW",
                "KeyS",
              ]);
      this.actionKeys =
        this.layout === "arrows"
          ? new Set(["KeyJ", "KeyK", "KeyL", "KeyI"])
          : this.layout === "wasd"
            ? new Set([
                "KeyF",
                "Space",
                "KeyQ",
                "KeyE",
                "PageUp",
                "PageDown", "KeyP",
              ])
            : new Set([
                "Space",
                "Enter", "KeyP",
                "KeyJ",
                "KeyF",
                "ShiftLeft",
                "ShiftRight",
                "KeyQ",
                "KeyE",
                "PageUp",
                "PageDown",
              ]);
      this.bindEvents();
    }

    bindEvents() {
      window.addEventListener(
        "keydown",
        (event) => {
          if (!this.keyboardEnabled) return;
          if (!this.movementKeys.has(event.code) && !this.actionKeys.has(event.code)) {
            return;
          }
          if (!event.metaKey && !event.ctrlKey && !event.altKey) event.preventDefault();
          this.keys.add(event.code);
        },
        { passive: false },
      );

      window.addEventListener("keyup", (event) => {
        if (!this.keyboardEnabled) return;
        if (!this.movementKeys.has(event.code) && !this.actionKeys.has(event.code)) {
          return;
        }
        if (!event.metaKey && !event.ctrlKey && !event.altKey) event.preventDefault();
        this.keys.delete(event.code);
      });

      window.addEventListener("gamepadconnected", (event) => {
        this.padIndex = event.gamepad.index;
        this.padId = event.gamepad.id;
        this.padConnected = true;
        this.notifyPadChange();
        this.rumble(90, 0.12, 0.35);
      });

      window.addEventListener("gamepaddisconnected", () => {
        this.padIndex = null;
        this.padId = "";
        this.padConnected = false;
        this.notifyPadChange();
      });

      if (this.touchEnabled) joystick.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        this.touchPointerId = event.pointerId;
        joystick.setPointerCapture(event.pointerId);
        this.updateTouchJoystick(event);
      });
      if (this.touchEnabled) joystick.addEventListener("pointermove", (event) => {
        if (event.pointerId !== this.touchPointerId) return;
        event.preventDefault();
        this.updateTouchJoystick(event);
      });
      const releaseJoystick = (event) => {
        if (this.touchPointerId !== null && event.pointerId !== this.touchPointerId) return;
        this.touchPointerId = null;
        this.touchX = 0;
        this.touchY = 0;
        joystickKnob.style.transform = "translate(-50%, -50%)";
      };
      if (this.touchEnabled) {
        joystick.addEventListener("pointerup", releaseJoystick);
        joystick.addEventListener("pointercancel", releaseJoystick);
        joystick.addEventListener("lostpointercapture", releaseJoystick);
      }

      const bindTouchAction = (button, action) => {
        button.addEventListener("pointerdown", (event) => {
          event.preventDefault();
          this.touchActions[action] = true;
          button.setPointerCapture(event.pointerId);
        });
        const release = () => {
          this.touchActions[action] = false;
        };
        button.addEventListener("pointerup", release);
        button.addEventListener("pointercancel", release);
        button.addEventListener("lostpointercapture", release);
      };
      if (this.touchEnabled) {
        bindTouchAction(dashButton, "dash");
        bindTouchAction(abilityButton, "ability");
        bindTouchAction(stealthButton, "stealth");
        bindTouchAction(shockwaveButton, "shockwave");
      }
    }

    updateTouchJoystick(event) {
      const rect = joystick.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const maxRadius = rect.width * 0.32;
      let dx = event.clientX - centerX;
      let dy = event.clientY - centerY;
      const length = Math.hypot(dx, dy);
      if (length > maxRadius) {
        dx = (dx / length) * maxRadius;
        dy = (dy / length) * maxRadius;
      }
      this.touchX = dx / maxRadius;
      this.touchY = dy / maxRadius;
      joystickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    }

    notifyPadChange() {
      if (typeof this.onPadChange === "function") {
        this.onPadChange({
          connected: this.padConnected,
          id: this.padId,
        });
      }
    }

    getActiveGamepad() {
      if (!this.padConnected) return null;
      try {
        return navigator.getGamepads?.()[this.padIndex] || null;
      } catch {
        return null;
      }
    }

    rumble(duration = 100, strongMagnitude = 0.18, weakMagnitude = 0.42) {
      const pad = this.getActiveGamepad();
      const actuator = pad?.vibrationActuator;
      if (!actuator || typeof actuator.playEffect !== "function") return false;
      try {
        const result = actuator.playEffect("dual-rumble", {
          startDelay: 0,
          duration,
          strongMagnitude,
          weakMagnitude,
        });
        if (result && typeof result.catch === "function") result.catch(() => {});
        return true;
      } catch {
        return false;
      }
    }

    readGamepad() {
      const empty = {
        x: 0,
        y: 0,
        accelerate: 0,
        menuUp: false,
        menuDown: false,
        viewUp: false,
        viewDown: false,
        dash: false,
        ability: false,
        stealth: false,
        shockwave: false,
        pause: false,
      };
      if (typeof navigator.getGamepads !== "function") return empty;

      let pads;
      try {
        pads = navigator.getGamepads();
      } catch {
        return empty;
      }
      if (!pads) return empty;

      const connectedPads = Array.from(pads).filter(
        (candidate) => candidate && candidate.connected,
      );
      let pad = this.padIndex !== null ? pads[this.padIndex] : null;
      if (this.padSlot !== null) {
        pad = connectedPads[this.padSlot] || null;
      } else if (!pad) {
        pad = connectedPads[0] || null;
      }

      if (pad && !this.padConnected) {
        this.padConnected = true;
        this.padIndex = pad.index;
        this.padId = pad.id;
        this.notifyPadChange();
      } else if (!pad && this.padConnected) {
        this.padConnected = false;
        this.padIndex = null;
        this.padId = "";
        this.notifyPadChange();
      }
      if (!pad) return empty;

      const deadZone = 0.2;
      const axisX = Math.abs(pad.axes?.[0] || 0) > deadZone ? pad.axes[0] : 0;
      const axisY = Math.abs(pad.axes?.[1] || 0) > deadZone ? pad.axes[1] : 0;
      const isPressed = (index) => Boolean(pad.buttons?.[index]?.pressed);
      const triggerValue = (index) => {
        const buttonValue = Number(pad.buttons?.[index]?.value || 0);
        const axisValue = Number(pad.axes?.[index] || 0);
        return clamp(Math.max(buttonValue, axisValue), 0, 1);
      };
      const dpadX = (isPressed(15) ? 1 : 0) - (isPressed(14) ? 1 : 0);
      const dpadY = (isPressed(13) ? 1 : 0) - (isPressed(12) ? 1 : 0);
      const accelerate = Math.max(triggerValue(6), triggerValue(7));

      return {
        x: clamp(axisX + dpadX, -1, 1),
        y: clamp(axisY + dpadY, -1, 1),
        accelerate,
        menuUp: axisY < -0.55 || isPressed(12),
        menuDown: axisY > 0.55 || isPressed(13),
        viewUp: isPressed(5),
        viewDown: isPressed(4),
        dash: isPressed(2),
        ability: isPressed(0),
        stealth: isPressed(1),
        shockwave: isPressed(3),
        pause: isPressed(9),
      };
    }

    sample() {
      const useArrows =
        this.layout === "arrows" || this.layout === "hybrid";
      const useWasd =
        this.layout === "wasd" || this.layout === "hybrid";
      const keyboardX =
        (useArrows && this.keys.has("ArrowRight") ? 1 : 0) +
        (useWasd && this.keys.has("KeyD") ? 1 : 0) -
        (useArrows && this.keys.has("ArrowLeft") ? 1 : 0) -
        (useWasd && this.keys.has("KeyA") ? 1 : 0);
      const keyboardY =
        (useArrows && this.keys.has("ArrowDown") ? 1 : 0) +
        (useWasd && this.keys.has("KeyS") ? 1 : 0) -
        (useArrows && this.keys.has("ArrowUp") ? 1 : 0) -
        (useWasd && this.keys.has("KeyW") ? 1 : 0);
      const keyboardDash =
        this.keys.has("KeyF") ||
        (this.layout === "arrows" && this.keys.has("KeyJ")) ||
        (this.layout === "hybrid" && this.keys.has("KeyJ")) ||
        this.keys.has("ShiftLeft") ||
        this.keys.has("ShiftRight");
      const keyboardAbility =
        this.keys.has("Space") ||
        this.keys.has("Enter") ||
        (this.layout === "arrows" && this.keys.has("KeyK"));
      const keyboardStealth =
        this.keys.has("KeyQ") ||
        (this.layout === "arrows" && this.keys.has("KeyL"));
      const keyboardShockwave =
        this.keys.has("KeyE") ||
        (this.layout === "arrows" && this.keys.has("KeyI"));
      const keyboardPause =
        this.keys.has("KeyP");
      const menuUp =
        (useArrows && this.keys.has("ArrowUp")) ||
        (useWasd && this.keys.has("KeyW"));
      const menuDown =
        (useArrows && this.keys.has("ArrowDown")) ||
        (useWasd && this.keys.has("KeyS"));
      const viewUp = this.keys.has("PageUp");
      const viewDown = this.keys.has("PageDown");
      const pad = this.readGamepad();

      const next = {
        x: clamp(keyboardX + pad.x + this.touchX, -1, 1),
        y: clamp(keyboardY + pad.y + this.touchY, -1, 1),
        accelerate: pad.accelerate,
        menuUp: menuUp || pad.menuUp,
        menuDown: menuDown || pad.menuDown,
        viewUp: viewUp || pad.viewUp,
        viewDown: viewDown || pad.viewDown,
        dash: keyboardDash || pad.dash || this.touchActions.dash,
        ability: keyboardAbility || pad.ability || this.touchActions.ability,
        stealth: keyboardStealth || pad.stealth || this.touchActions.stealth,
        shockwave:
          keyboardShockwave || pad.shockwave || this.touchActions.shockwave,
        pause: keyboardPause || pad.pause,
      };

      for (const action of Object.keys(next)) {
        this.justPressed[action] = Boolean(next[action]) && !this.previous[action];
        this.justReleased[action] = !next[action] && Boolean(this.previous[action]);
      }
      this.current = next;
      this.previous = { ...next };
    }
  }

  const audio = new AudioEngine();
  const backgroundMusic = new LocalLoopMusic("/audio/music/foxlight/foxlight-loop.wav", 0.24);
  const input = new InputController({
    padSlot: 0,
    layout: "hybrid",
    touchEnabled: true,
  });
  const input2 = new InputController({
    padSlot: 1,
    layout: "arrows",
    touchEnabled: false,
    keyboardEnabled: false,
  });

  const game = {
    mode: "title",
    score: 0,
    best: loadBestScore(),
    combo: 1,
    comboTimer: 0,
    elapsed: 0,
    difficulty: 1,
    spawnTimer: 0,
    player: null,
    player2: null,
    splitScreen: false,
    lobbySelected: 0,
    lobbyWaiting: false,
    lobbyP1Joined: false,
    lobbyP2Joined: false,
    stars: [],
    items: [],
    bots: [],
    hazards: [],
    planets: [],
    asteroids: [],
    nebulas: [],
    particles: [],
    ghosts: [],
    texts: [],
    shockwaveRings: [],
    bullets: [],
    itemSpawnTimer: 4,
    shake: 0,
    deathTimer: 0,
    testInvincible: false,
    lastTimestamp: performance.now(),
    camera: {
      x: 0,
      y: 0,
      zoom: 1,
      manualScale: 1,
    },
    camera2: {
      x: 0,
      y: 0,
      zoom: 1,
      manualScale: 1,
    },
  };

  let toastTimer = 0;
  let skillUiSignature = "";
  let reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const decorativeMotes = Array.from({ length: 280 }, (_, index) => ({
    x: (index * 137.31) % WORLD_WIDTH,
    y: (index * 71.73) % WORLD_HEIGHT,
    phase: index * 0.73,
    radius: 1 + (index % 3) * 0.7,
  }));

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      VIEW_HEIGHT = Math.max(
        420,
        Math.round(VIEW_WIDTH * (rect.height / rect.width)),
      );
    }
    canvas.width = Math.round(VIEW_WIDTH * dpr);
    canvas.height = Math.round(VIEW_HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;

    minimapCanvas.width = 188;
    minimapCanvas.height = 130;
    minimapCtx.imageSmoothingEnabled = true;
  }

  function updateConnection(padState) {
    connectionPill.classList.toggle("is-gamepad", padState.connected);
    if (padState.connected) {
      const shortName = padState.id.includes("Xbox") ? "Xbox 手柄已连接" : "手柄已连接";
      connectionText.textContent = shortName;
      gameStatus.textContent =
        `${shortName}。A 发动能力，X 冲刺，B 隐身，Y 震退，RT/LT 越按越快。`;
    } else {
      connectionText.textContent = coarsePointer ? "触屏控制" : "键盘 / 触屏";
    }
  }

  input.onPadChange = updateConnection;

  function setScore(player, nextScore) {
    player.score = Math.max(0, nextScore);
    if (player === game.player) game.score = player.score;
    updatePlayerStatusUi();
    updateSkillDock(true);
  }

  function updatePlayerStatusUi() {
    if (game.player2) {
      scoreLabel.textContent = "得分 P1/P2";
      comboLabel.textContent = "连击 P1/P2";
      sizeLabel.textContent = "体型 P1/P2";
      scoreValue.textContent = `${game.player.score} / ${game.player2.score}`;
      comboValue.textContent = `${game.player.combo} / ${game.player2.combo}`;
      comboCard.classList.toggle(
        "is-hot",
        game.player.combo > 1 || game.player2.combo > 1,
      );
    } else {
      scoreLabel.textContent = "得分";
      comboLabel.textContent = "连击";
      sizeLabel.textContent = "体型";
      scoreValue.textContent = String(game.player?.score || 0);
      comboValue.textContent = `×${game.player?.combo || 1}`;
      comboCard.classList.toggle(
        "is-hot",
        (game.player?.comboTimer || 0) > 0 &&
          (game.player?.combo || 1) > 1,
      );
    }
  }

  function updateSkillDockLegacy(force = false) {
    const skillOwner = game.player;
    const dashCooldown = skillOwner?.dashCooldown || 0;
    const stealthCooldown = skillOwner?.skillCooldowns.stealth || 0;
    const shockwaveCooldown = skillOwner?.skillCooldowns.shockwave || 0;
    const stealthCooldown2 = game.player2?.skillCooldowns.stealth || 0;
    const shockwaveCooldown2 = game.player2?.skillCooldowns.shockwave || 0;
    const stealthCharges = Math.min(9, Math.floor(game.score / STEALTH_COST));
    const shockwaveCharges = Math.min(9, Math.floor(game.score / SHOCKWAVE_COST));
    const abilityCharges = skillOwner?.ability ? 1 : 0;
    const abilityCharges2 = game.player2?.ability ? 1 : 0;
    const casting = skillOwner?.casting;
    const casting2 = game.player2?.casting;
    const activeDefinition = skillOwner?.activeAbility
      ? ABILITY_TYPES[skillOwner.activeAbility.type]
      : null;
    const activeDefinition2 = game.player2?.activeAbility
      ? ABILITY_TYPES[game.player2.activeAbility.type]
      : null;
    const storedDefinition = skillOwner?.ability
      ? ABILITY_TYPES[skillOwner.ability]
      : null;
    const storedDefinition2 = game.player2?.ability
      ? ABILITY_TYPES[game.player2.ability]
      : null;
    const dashReady = dashCooldown <= 0 && !casting;
    const dashReady2 =
      Boolean(game.player2) &&
      (game.player2.dashCooldown || 0) <= 0 &&
      !casting2;
    const abilityReady = Boolean(storedDefinition) && !casting;
    const abilityReady2 =
      Boolean(game.player2) && Boolean(storedDefinition2) && !casting2;
    const stealthReady =
      stealthCharges > 0 && stealthCooldown <= 0 && !casting;
    const stealthReady2 =
      Boolean(game.player2) &&
      stealthCharges > 0 &&
      stealthCooldown2 <= 0 &&
      !casting2;
    const shockwaveReady =
      shockwaveCharges > 0 && shockwaveCooldown <= 0 && !casting;
    const shockwaveReady2 =
      Boolean(game.player2) &&
      shockwaveCharges > 0 &&
      shockwaveCooldown2 <= 0 &&
      !casting2;
    const anyCasting = Boolean(casting || casting2);
    const signature = [
      dashCooldown.toFixed(2),
      skillOwner?.ability || "",
      skillOwner?.activeAbility?.type || "",
      skillOwner?.activeAbility?.remaining.toFixed(1) || "",
      stealthCooldown.toFixed(2),
      shockwaveCooldown.toFixed(2),
      stealthCooldown2.toFixed(2),
      shockwaveCooldown2.toFixed(2),
      game.player2?.ability || "",
      game.player2?.casting?.skill || "",
      game.score,
      game.player?.stealthTimer.toFixed(2) || "",
      casting?.skill || "",
      casting?.elapsed.toFixed(2) || "",
    ].join("|");
    if (!force && signature === skillUiSignature) return;
    skillUiSignature = signature;

    skillSlots.dash.classList.toggle("is-ready", dashReady || dashReady2);
    skillSlots.dash.classList.toggle(
      "is-cooling",
      !dashReady && !dashReady2 && !anyCasting,
    );
    skillSlots.dash.classList.toggle(
      "is-casting",
      casting?.skill === "dash" || casting2?.skill === "dash",
    );
    skillUi.dashCount.textContent = game.player2
      ? `${dashReady ? 1 : 0}/${dashReady2 ? 1 : 0}`
      : dashReady
        ? "1"
        : "0";
    skillUi.dashProgress.style.width = dashReady
      ? "100%"
      : `${clamp(1 - dashCooldown / 1.2, 0, 1) * 100}%`;
    skillUi.dashText.textContent = game.player2
      ? `P1 ${dashReady ? "可用" : `${dashCooldown.toFixed(1)}s`} · P2 ${dashReady2 ? "可用" : `${(game.player2.dashCooldown || 0).toFixed(1)}s`}`
      : casting
        ? "动作锁定"
        : dashReady
          ? "免费"
          : `冷却 ${dashCooldown.toFixed(1)}s`;

    skillSlots.ability.classList.toggle(
      "is-ready",
      abilityReady || abilityReady2,
    );
    skillSlots.ability.classList.toggle(
      "is-cooling",
      !abilityReady && !abilityReady2 && !anyCasting,
    );
    skillSlots.ability.classList.toggle(
      "is-casting",
      casting?.skill === "ability" || casting2?.skill === "ability",
    );
    skillUi.abilityCount.textContent = game.player2
      ? `${abilityCharges}/${abilityCharges2}`
      : String(abilityCharges);
    if (casting?.skill === "ability") {
      const castingDefinition = ABILITY_TYPES[casting.type];
      skillUi.abilityText.textContent = `${castingDefinition.name} 施法中`;
      skillUi.abilityProgress.style.width =
        `${clamp(casting.elapsed / casting.duration, 0, 1) * 100}%`;
    } else if (activeDefinition) {
      skillUi.abilityText.textContent =
        `${activeDefinition.shortName} ${Math.max(0, Math.ceil(skillOwner.activeAbility.remaining))}s`;
      skillUi.abilityProgress.style.width =
        `${clamp(skillOwner.activeAbility.remaining / skillOwner.activeAbility.duration, 0, 1) * 100}%`;
    } else if (storedDefinition) {
      skillUi.abilityText.textContent = `按 A 发动 ${storedDefinition.name}`;
      skillUi.abilityProgress.style.width = "100%";
    } else if (casting2?.skill === "ability") {
      const castingDefinition = ABILITY_TYPES[casting2.type];
      skillUi.abilityText.textContent = `P2 ${castingDefinition.name} 施法中`;
      skillUi.abilityProgress.style.width =
        `${clamp(casting2.elapsed / casting2.duration, 0, 1) * 100}%`;
    } else if (activeDefinition2) {
      skillUi.abilityText.textContent =
        `P2 ${activeDefinition2.shortName} ${Math.max(0, Math.ceil(game.player2.activeAbility.remaining))}s`;
      skillUi.abilityProgress.style.width =
        `${clamp(game.player2.activeAbility.remaining / game.player2.activeAbility.duration, 0, 1) * 100}%`;
    } else if (storedDefinition2) {
      skillUi.abilityText.textContent = `P2 按 A 发动 ${storedDefinition2.name}`;
      skillUi.abilityProgress.style.width = "100%";
    } else {
      skillUi.abilityText.textContent = "需要道具";
      skillUi.abilityProgress.style.width = "0%";
    }

    skillSlots.stealth.classList.toggle(
      "is-ready",
      stealthReady || stealthReady2,
    );
    skillSlots.stealth.classList.toggle(
      "is-cooling",
      !stealthReady && !stealthReady2 && !anyCasting,
    );
    skillSlots.stealth.classList.toggle(
      "is-casting",
      casting?.skill === "stealth",
    );
    skillUi.stealthCount.textContent = String(stealthCharges);
    skillUi.stealthProgress.style.width =
      casting?.skill === "stealth"
        ? `${clamp(casting.elapsed / casting.duration, 0, 1) * 100}%`
        : `${clamp((game.score % STEALTH_COST) / STEALTH_COST, 0, 1) * 100}%`;
    skillUi.stealthText.textContent =
      casting?.skill === "stealth"
        ? "隐身施法中 · 暂停移动"
        : stealthCooldown > 0 || stealthCooldown2 > 0
        ? game.player2
          ? `60 积分 · P1 ${stealthCooldown.toFixed(1)}s · P2 ${stealthCooldown2.toFixed(1)}s`
          : `60 积分 · 冷却 ${stealthCooldown.toFixed(1)}s`
        : game.player?.stealthTimer > 0
          ? `隐身中 ${game.player.stealthTimer.toFixed(1)}s`
          : "60 积分 · 隐身 5 秒";

    skillSlots.shockwave.classList.toggle(
      "is-ready",
      shockwaveReady || shockwaveReady2,
    );
    skillSlots.shockwave.classList.toggle(
      "is-cooling",
      !shockwaveReady && !shockwaveReady2 && !anyCasting,
    );
    skillSlots.shockwave.classList.toggle(
      "is-casting",
      casting?.skill === "shockwave",
    );
    skillUi.shockwaveCount.textContent = String(shockwaveCharges);
    skillUi.shockwaveProgress.style.width =
      casting?.skill === "shockwave"
        ? `${clamp(casting.elapsed / casting.duration, 0, 1) * 100}%`
        : `${clamp((game.score % SHOCKWAVE_COST) / SHOCKWAVE_COST, 0, 1) * 100}%`;
    skillUi.shockwaveText.textContent =
      shockwaveCooldown > 0 || shockwaveCooldown2 > 0
        ? game.player2
          ? `180 积分 · P1 ${shockwaveCooldown.toFixed(1)}s · P2 ${shockwaveCooldown2.toFixed(1)}s`
          : `180 积分 · 冷却 ${shockwaveCooldown.toFixed(1)}s`
        : "180 积分 · 强力瞬发震退";
  }

  function updateSkillDockForPlayer(player, slots, ui, force = false) {
    if (!player) return;
    const setCooldownRing = (node, progress) => {
      node.style.setProperty(
        "--cooldown-progress",
        `${clamp(progress, 0, 1) * 100}%`,
      );
    };
    const dashCooldown = player.dashCooldown || 0;
    const stealthCooldown = player.skillCooldowns.stealth || 0;
    const shockwaveCooldown = player.skillCooldowns.shockwave || 0;
    const stealthCharges = Math.min(
      9,
      Math.floor(player.score / STEALTH_COST),
    );
    const shockwaveCharges = Math.min(
      9,
      Math.floor(player.score / SHOCKWAVE_COST),
    );
    const casting = player.casting;
    const storedDefinition = player.ability
      ? ABILITY_TYPES[player.ability]
      : null;
    const activeDefinition = player.activeAbility
      ? ABILITY_TYPES[player.activeAbility.type]
      : null;

    const dashReady = dashCooldown <= 0 && !casting;
    const blasterReady =
      player.activeAbility?.type === "blaster" && player.shotCooldown <= 0;
    const abilityReady = (Boolean(storedDefinition) || blasterReady) && !casting;
    const stealthReady =
      stealthCharges > 0 && stealthCooldown <= 0 && !casting;
    const shockwaveReady =
      shockwaveCharges > 0 && shockwaveCooldown <= 0 && !casting;

    slots.dash.classList.toggle("is-ready", dashReady);
    slots.dash.classList.toggle("is-cooling", !dashReady && !casting);
    slots.dash.classList.toggle("is-casting", casting?.skill === "dash");
    ui.dashCount.textContent = dashReady ? "1" : "0";
    setCooldownRing(ui.dashProgress, dashReady ? 1 : 1 - dashCooldown / 1.2);
    ui.dashText.textContent = casting
      ? "动作锁定"
      : dashReady
        ? "免费"
        : `冷却 ${dashCooldown.toFixed(1)}s`;

    slots.ability.classList.toggle("is-ready", abilityReady);
    slots.ability.classList.toggle(
      "is-cooling",
      Boolean(player.activeAbility) && !abilityReady,
    );
    slots.ability.classList.toggle(
      "is-casting",
      casting?.skill === "ability",
    );
    ui.abilityCount.textContent =
      player.ability || blasterReady ? "1" : "0";
    if (casting?.skill === "ability") {
      const definition = ABILITY_TYPES[casting.type];
      ui.abilityText.textContent = `${definition.shortName} 施法`;
      setCooldownRing(
        ui.abilityProgress,
        clamp(casting.elapsed / casting.duration, 0, 1),
      );
    } else if (activeDefinition) {
      ui.abilityText.textContent =
        `${activeDefinition.shortName} ${Math.max(0, Math.ceil(player.activeAbility.remaining))}s`;
      setCooldownRing(
        ui.abilityProgress,
        player.activeAbility.type === "blaster"
          ? 1 - player.shotCooldown / SHOT_COOLDOWN
          : clamp(
              player.activeAbility.remaining / player.activeAbility.duration,
              0,
              1,
            ),
      );
    } else if (storedDefinition) {
      ui.abilityText.textContent = storedDefinition.shortName;
      setCooldownRing(ui.abilityProgress, 0);
    } else {
      ui.abilityText.textContent = "需要道具";
      setCooldownRing(ui.abilityProgress, 0);
    }

    slots.stealth.classList.toggle("is-ready", stealthReady);
    slots.stealth.classList.toggle(
      "is-cooling",
      stealthCooldown > 0 || Boolean(casting),
    );
    slots.stealth.classList.toggle(
      "is-casting",
      casting?.skill === "stealth",
    );
    ui.stealthCount.textContent = String(stealthCharges);
    setCooldownRing(
      ui.stealthProgress,
      casting?.skill === "stealth"
        ? clamp(casting.elapsed / casting.duration, 0, 1)
        : stealthCooldown > 0
          ? 1 - stealthCooldown / STEALTH_COOLDOWN
          : player.score >= STEALTH_COST
            ? 1
            : 0,
    );
    ui.stealthText.textContent =
      casting?.skill === "stealth"
        ? "施法"
        : stealthCooldown > 0
          ? `60 · ${stealthCooldown.toFixed(1)}s`
          : player.stealthTimer > 0
            ? `隐身 ${player.stealthTimer.toFixed(1)}s`
            : "60 · 5秒";

    slots.shockwave.classList.toggle("is-ready", shockwaveReady);
    slots.shockwave.classList.toggle(
      "is-cooling",
      shockwaveCooldown > 0 || Boolean(casting),
    );
    slots.shockwave.classList.toggle(
      "is-casting",
      casting?.skill === "shockwave",
    );
    ui.shockwaveCount.textContent = String(shockwaveCharges);
    setCooldownRing(
      ui.shockwaveProgress,
      casting?.skill === "shockwave"
        ? clamp(casting.elapsed / casting.duration, 0, 1)
        : shockwaveCooldown > 0
          ? 1 - shockwaveCooldown / SHOCKWAVE_COOLDOWN
          : player.score >= SHOCKWAVE_COST
            ? 1
            : 0,
    );
    ui.shockwaveText.textContent =
      shockwaveCooldown > 0
        ? `180 · ${shockwaveCooldown.toFixed(1)}s`
        : "180 · 瞬发";
  }

  function updateSkillDock(force = false) {
    const signature = getPlayablePlayers()
      .map((player) =>
        [
          player.id,
          player.score,
          player.dashCooldown.toFixed(2),
          player.ability || "",
          player.activeAbility?.type || "",
          player.activeAbility?.remaining.toFixed(1) || "",
          player.casting?.skill || "",
          player.casting?.elapsed.toFixed(2) || "",
          player.skillCooldowns.stealth.toFixed(2),
          player.skillCooldowns.shockwave.toFixed(2),
          player.shotCooldown.toFixed(2),
          player.stealthTimer.toFixed(2),
        ].join(","),
      )
      .join("|");
    if (!force && signature === skillUiSignature) return;
    skillUiSignature = signature;
    updateSkillDockForPlayer(game.player, skillSlots, skillUi, force);
    skillDockP2.hidden = !game.player2;
    if (game.player2) {
      updateSkillDockForPlayer(
        game.player2,
        skillSlotsP2,
        skillUiP2,
        force,
      );
    }
  }

  function showToast(message, duration = 1200) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, duration);
  }

  function denySkill(message, inputCtl = input) {
    showToast(message, 1000);
    audio.bump();
    inputCtl.rumble(70, 0.035, 0.18);
  }

  function makePlayer(second = false) {
    return {
      id: second ? 2 : 1,
      name: second ? "小蓝" : "小狐狸",
      color: second ? "#9ed8e0" : COLORS.fox,
      scarfColor: second ? COLORS.gold : COLORS.mint,
      isSecond: second,
      x: WORLD_WIDTH * 0.5 + (second ? 72 : -72),
      y: WORLD_HEIGHT * 0.5,
      vx: 0,
      vy: 0,
      radius: PLAYER_BASE_RADIUS,
      score: 0,
      combo: 1,
      comboTimer: 0,
      facing: 0,
      tailPhase: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashX: 1,
      dashY: 0,
      stealthTimer: 0,
      ability: null,
      activeAbility: null,
      shotCooldown: 0,
      casting: null,
      skillCooldowns: {
        stealth: 0,
        shockwave: 0,
      },
      bumpCooldown: 0,
      spawnShieldTimer: 0,
      respawnTimer: 0,
    };
  }

  function getPlayablePlayers() {
    return game.player2 ? [game.player, game.player2] : [game.player];
  }

  function hasActiveAbility(type) {
    return getPlayablePlayers().some(
      (player) => player.activeAbility?.type === type,
    );
  }

  function inputForPlayer(player) {
    return player === game.player2 ? input2 : input;
  }

  function randomPoint(margin = 60) {
    return {
      x: randomBetween(margin, WORLD_WIDTH - margin),
      y: randomBetween(margin, WORLD_HEIGHT - margin),
    };
  }

  function isFarFromPlayer(point, minDistance) {
    if (!game.player) return true;
    const dx = point.x - game.player.x;
    const dy = point.y - game.player.y;
    return dx * dx + dy * dy >= minDistance * minDistance;
  }

  function circleOverlaps(a, b, padding = 0) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy < (a.radius + b.radius + padding) ** 2;
  }

  function isClearOfSolidObstacles(point, radius = 26) {
    const circle = { x: point.x, y: point.y, radius };
    for (const planet of game.planets) {
      if (circleOverlaps(circle, planet, 24)) return false;
    }
    for (const asteroid of game.asteroids) {
      if (circleOverlaps(circle, asteroid, 18)) return false;
    }
    return true;
  }

  function safePoint(minPlayerDistance = 180, edgeMargin = 56) {
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const point = randomPoint(edgeMargin);
      if (
        isFarFromPlayer(point, minPlayerDistance) &&
        isClearOfSolidObstacles(point)
      ) {
        return point;
      }
    }
    const fallbackX =
      game.player.x < WORLD_WIDTH / 2 ? WORLD_WIDTH - edgeMargin : edgeMargin;
    return { x: fallbackX, y: WORLD_HEIGHT * 0.5 };
  }

  function spawnStar() {
    const point = safePoint(100, 54);
    game.stars.push({
      x: point.x,
      y: point.y,
      radius: 16,
      phase: Math.random() * TAU,
    });
  }

  function spawnAbilityItem() {
    if (game.items.length >= ABILITY_ITEM_COUNT) return;
    const point = safePoint(130, 62);
    game.items.push({
      x: point.x,
      y: point.y,
      radius: 18,
      type: ABILITY_IDS[Math.floor(Math.random() * ABILITY_IDS.length)],
      phase: Math.random() * TAU,
    });
  }

  function spawnHazard(initial = false) {
    const point = safePoint(initial ? 210 : 220, 44);
    const radius = randomBetween(23, 29);
    game.hazards.push({
      x: point.x,
      y: point.y,
      radius,
      phase: Math.random() * TAU,
      speed: 48 + Math.random() * 14,
      turnBias: Math.random() > 0.5 ? 1 : -1,
      pulse: Math.random() * TAU,
      grazeReady: true,
      grazeReset: 0,
      flash: 0,
      knockVx: 0,
      knockVy: 0,
      stunTimer: 0,
    });
  }

  function respawnBot(bot) {
    const point = safePoint(280, 74);
    bot.x = point.x;
    bot.y = point.y;
    bot.vx = 0;
    bot.vy = 0;
    bot.knockVx = 0;
    bot.knockVy = 0;
    bot.stunTimer = 0;
    const profile = bot.profile || BOT_PROFILES[0];
    bot.radius = randomBetween(profile.minRadius, profile.maxRadius);
    bot.baseRadius = bot.radius;
    bot.starsEaten = 0;
    bot.facing = Math.random() * TAU;
    bot.wanderPhase = Math.random() * TAU;
    bot.respawnTimer = 0;
    bot.spawnShieldTimer = 2.2;
    bot.targetMode = "collect";
  }

  function createBots() {
    game.bots = BOT_NAMES.map((name, index) => {
      const profile = BOT_PROFILES[index % BOT_PROFILES.length];
      const bot = {
        id: index,
        name,
        color: BOT_COLORS[index % BOT_COLORS.length],
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: profile.minRadius,
        baseRadius: profile.minRadius,
        starsEaten: 0,
        aggression: profile.aggression,
        profile,
        facing: Math.random() * TAU,
        wanderPhase: Math.random() * TAU,
        phase: Math.random() * TAU,
        knockVx: 0,
        knockVy: 0,
        stunTimer: 0,
        respawnTimer: 0,
        spawnShieldTimer: 2.2,
        targetMode: "collect",
      };
      respawnBot(bot);
      return bot;
    });
    const closeSpawns = [
      { x: game.player.x + 285, y: game.player.y - 145 },
      { x: game.player.x - 310, y: game.player.y + 140 },
    ];
    for (let index = 0; index < closeSpawns.length; index += 1) {
      const point = closeSpawns[index];
      if (isClearOfSolidObstacles(point, 38)) {
        game.bots[index].x = point.x;
        game.bots[index].y = point.y;
      }
    }
    const giantSpawns = [
      { x: game.player.x + 760, y: game.player.y - 390 },
      { x: game.player.x - 880, y: game.player.y + 440 },
    ];
    for (let index = 0; index < giantSpawns.length; index += 1) {
      const bot = game.bots[9 + index];
      const point = giantSpawns[index];
      if (bot && isClearOfSolidObstacles(point, bot.radius + 30)) {
        bot.x = point.x;
        bot.y = point.y;
      }
    }
  }

  function seededRandom(seed) {
    let value = seed >>> 0;
    return () => {
      value = (value * 1664525 + 1013904223) >>> 0;
      return value / 4294967296;
    };
  }

  function generateWorldObstacles() {
    const random = seededRandom(81473);
    game.planets = [
      {
        x: 2670,
        y: 1320,
        radius: 126,
        ring: true,
        phase: 0.4,
        color: "#86c9b4",
        bandColor: "rgba(255, 241, 210, 0.16)",
      },
      {
        x: 820,
        y: 720,
        radius: 102,
        ring: false,
        phase: 1.7,
        color: "#bc8da0",
        bandColor: "rgba(255, 209, 138, 0.14)",
      },
      {
        x: 3500,
        y: 2200,
        radius: 148,
        ring: true,
        phase: 2.4,
        color: "#8ba6c8",
        bandColor: "rgba(123, 224, 195, 0.14)",
      },
      {
        x: 1130,
        y: 2200,
        radius: 92,
        ring: false,
        phase: 3.2,
        color: "#c3a46f",
        bandColor: "rgba(255, 241, 210, 0.13)",
      },
      {
        x: 2200,
        y: 2700,
        radius: 78,
        ring: true,
        phase: 4.8,
        color: "#a8a0c9",
        bandColor: "rgba(255, 229, 107, 0.12)",
      },
      {
        x: 3710,
        y: 820,
        radius: 118,
        ring: true,
        phase: 5.6,
        color: "#c7a0a9",
        bandColor: "rgba(123, 224, 195, 0.13)",
      },
      {
        x: 1840,
        y: 480,
        radius: 108,
        ring: false,
        phase: 6.1,
        color: "#86b7bf",
        bandColor: "rgba(255, 241, 210, 0.14)",
      },
      {
        x: 3860,
        y: 2660,
        radius: 88,
        ring: false,
        phase: 7.4,
        color: "#b3a06e",
        bandColor: "rgba(255, 229, 107, 0.12)",
      },
    ];

    game.asteroids = [];
    const clusters = [
      { x: 1180, y: 530 },
      { x: 2360, y: 1200 },
      { x: 470, y: 1040 },
      { x: 1430, y: 1740 },
      { x: 2820, y: 980 },
      { x: 2380, y: 2020 },
      { x: 310, y: 1900 },
      { x: 1820, y: 350 },
      { x: 3100, y: 760 },
      { x: 3740, y: 1600 },
      { x: 2500, y: 2480 },
      { x: 900, y: 2740 },
      { x: 4060, y: 2420 },
    ];
    for (const cluster of clusters) {
      const count = 4 + Math.floor(random() * 4);
      for (let index = 0; index < count; index += 1) {
        const angle = random() * TAU;
        const distance = 24 + random() * 110;
        const asteroid = {
          x: cluster.x + Math.cos(angle) * distance,
          y: cluster.y + Math.sin(angle) * distance,
          radius: 16 + random() * 15,
          phase: random() * TAU,
          vertices: 7 + Math.floor(random() * 4),
        };
        if (
          isFarFromPlayer(asteroid, 150) &&
          !game.planets.some((planet) => circleOverlaps(asteroid, planet, 26))
        ) {
          game.asteroids.push(asteroid);
        }
      }
    }

    game.nebulas = [
      { x: 1100, y: 1050, radius: 280, phase: 0.7, strength: 0.7 },
      { x: 2500, y: 1720, radius: 320, phase: 2.2, strength: 0.62 },
      { x: 620, y: 1470, radius: 240, phase: 3.8, strength: 0.66 },
      { x: 1950, y: 610, radius: 220, phase: 5.1, strength: 0.72 },
      { x: 3320, y: 2050, radius: 300, phase: 1.4, strength: 0.64 },
      { x: 2240, y: 2450, radius: 260, phase: 4.4, strength: 0.68 },
    ];
  }

  function resetCameraFor(
    player,
    camera,
    viewportWidth = VIEW_WIDTH,
    viewportHeight = VIEW_HEIGHT,
  ) {
    camera.zoom = 1;
    camera.manualScale = 1;
    const visibleWidth = viewportWidth / camera.zoom;
    const visibleHeight = viewportHeight / camera.zoom;
    camera.x = clamp(
      player.x - visibleWidth / 2,
      0,
      WORLD_WIDTH - visibleWidth,
    );
    camera.y = clamp(
      player.y - visibleHeight / 2,
      0,
      WORLD_HEIGHT - visibleHeight,
    );
  }

  function resetCamera() {
    const viewportWidth = game.splitScreen ? VIEW_WIDTH / 2 : VIEW_WIDTH;
    resetCameraFor(game.player, game.camera, viewportWidth);
    if (game.player2) {
      resetCameraFor(game.player2, game.camera2, viewportWidth);
    }
  }

  function resetRound() {
    game.score = 0;
    game.elapsed = 0;
    game.difficulty = 1;
    game.spawnTimer = 3.5;
    game.player = makePlayer();
    game.player2 = game.splitScreen ? makePlayer(true) : null;
    game.planets = [];
    game.asteroids = [];
    game.nebulas = [];
    generateWorldObstacles();
    resetCamera();
    createBots();
    game.stars = [];
    game.items = [];
    game.hazards = [];
    game.particles = [];
    game.ghosts = [];
    game.texts = [];
    game.shockwaveRings = [];
    game.bullets = [];
    game.itemSpawnTimer = 3.5;
    game.shake = 0;
    game.deathTimer = 0;
    updateSizeUi();
    for (let index = 0; index < STAR_COUNT; index += 1) spawnStar();
    for (let index = 0; index < ABILITY_ITEM_COUNT; index += 1) spawnAbilityItem();
    spawnHazard(true);
    spawnHazard(true);
    const firstGhostPoint = {
      x: game.player.x + 210,
      y: game.player.y + 170,
    };
    if (isClearOfSolidObstacles(firstGhostPoint, 36)) {
      game.hazards[0].x = firstGhostPoint.x;
      game.hazards[0].y = firstGhostPoint.y;
    }
    spawnHazard(true);
    spawnHazard(true);
    spawnHazard(true);
    spawnHazard(true);
    updatePlayerStatusUi();
    updateSkillDock(true);
    updateHudVisibility(true);
  }

  function updateHudVisibility(visible) {
    const hud = document.querySelector(".hud");
    if (hud) hud.style.visibility = visible ? "visible" : "hidden";
  }

  function startGame(splitMode = false) {
    audio.unlock();
    game.lobbyWaiting = false;
    game.lobbyP1Joined = false;
    game.lobbyP2Joined = false;
    game.splitScreen = Boolean(splitMode);
    resetRound();
    startOverlay.hidden = true;
    pauseOverlay.hidden = true;
    gameOverOverlay.hidden = true;
    game.mode = "playing";
    gameStatus.textContent =
      game.splitScreen
        ? "双人合作开始。两位玩家在同一片星光花园中收集、成长和重组。"
        : "游戏开始。吃星星长大，吞噬较小的光灵，躲开较大的光灵和白色幽灵。";
    canvas.focus({ preventScroll: true });
  }

  function setLobbySelection(index) {
    game.lobbySelected = clamp(index, 0, menuOptions.length - 1);
    menuOptions.forEach((option, optionIndex) => {
      option.classList.toggle("is-selected", optionIndex === game.lobbySelected);
    });
  }

  function updateLobbyStatus() {
    const p1Text = input.padConnected ? "P1 手柄已连接" : "P1 等待手柄";
    const p2Text = input2.padConnected ? "P2 手柄已连接" : "P2 等待手柄";
    if (game.lobbyWaiting) {
      const joined = [];
      if (game.lobbyP1Joined) joined.push("P1");
      if (game.lobbyP2Joined) joined.push("P2");
      const waiting = game.lobbyP1Joined ? "P2" : "P1";
      lobbyStatus.textContent = `${joined.join(" + ")} 已加入，等待 ${waiting} 按下 A；B 取消`;
    } else {
      lobbyStatus.textContent = `${p1Text} · ${p2Text} · 十字键选择，A 确认`;
    }
  }

  function joinSplitLobby(playerNumber) {
    game.lobbyWaiting = true;
    game.lobbySelected = 1;
    setLobbySelection(1);
    if (playerNumber === 1) game.lobbyP1Joined = true;
    if (playerNumber === 2) game.lobbyP2Joined = true;
    if (game.lobbyP1Joined && game.lobbyP2Joined) {
      startGame(true);
      return;
    }
    updateLobbyStatus();
  }

  function cancelSplitLobby() {
    game.lobbyWaiting = false;
    game.lobbyP1Joined = false;
    game.lobbyP2Joined = false;
    setLobbySelection(1);
    updateLobbyStatus();
    showToast("已取消双人加入", 900);
  }

  async function requestGameFullscreen() {
    if (document.fullscreenElement || !fullscreenRoot?.requestFullscreen) return;
    try {
      await fullscreenRoot.requestFullscreen({ navigationUI: "hide" });
    } catch {
      // Browsers can still require a direct click before granting fullscreen.
    }
  }

  function pauseGame() {
    if (game.mode !== "playing") return;
    game.mode = "paused";
    pauseOverlay.hidden = false;
    gameStatus.textContent = "游戏已暂停。";
    resumeButton.focus({ preventScroll: true });
  }

  function resumeGame() {
    if (game.mode !== "paused") return;
    game.mode = "playing";
    pauseOverlay.hidden = true;
    game.lastTimestamp = performance.now();
    gameStatus.textContent = "继续游戏。";
    canvas.focus({ preventScroll: true });
  }

  function togglePause() {
    if (game.mode === "playing") pauseGame();
    else if (game.mode === "paused") resumeGame();
  }

  function showGameOver() {
    pauseOverlay.hidden = true;
    gameOverOverlay.hidden = false;
    finalScore.textContent = String(game.score);
    bestScore.textContent = String(game.best);
    resultMessage.textContent =
      game.score >= 150
        ? "这条星光路线很漂亮！下一次试试更高的连击。"
        : "再试一次，吃下发光道具后按 A，能打开新的星光路线。";
    gameStatus.textContent = `游戏结束，得分 ${game.score}，最高分 ${game.best}。`;
    restartButton.focus({ preventScroll: true });
  }

  function endGame() {
    if (game.mode !== "playing") return;
    game.mode = "dying";
    game.deathTimer = 0;
    game.shake = 0.4;
    audio.gameOver();
    input.rumble(900, 0.95, 0.78);
    burst(game.player.x, game.player.y, COLORS.coral, 18, 170);
    if (game.score > game.best) {
      game.best = game.score;
      saveBestScore(game.best);
    }
    window.setTimeout(() => {
      if (game.mode === "dying" || game.mode === "gameover") {
        game.mode = "gameover";
        showGameOver();
      }
    }, 520);
  }

  function burst(x, y, color, count, speed) {
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * TAU;
      const velocity = randomBetween(speed * 0.28, speed);
      game.particles.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        life: randomBetween(0.35, 0.7),
        maxLife: 0.7,
        size: randomBetween(2, 5),
        color,
        drag: 4.2,
      });
    }
  }

  function addFloatingText(x, y, text, color = COLORS.gold) {
    game.texts.push({
      x,
      y,
      text,
      color,
      life: 0.9,
      maxLife: 0.9,
    });
  }

  function updateSizeUi() {
    sizeValue.textContent = game.player2
      ? `${Math.round(game.player.radius)}/${Math.round(game.player2.radius)}`
      : String(Math.round(game.player.radius));
  }

  function growPlayer(player, amount) {
    player.radius += amount;
    updateSizeUi();
  }

  function collectStar(index, player) {
    const star = game.stars[index];
    game.stars.splice(index, 1);
    player.combo =
      player.comboTimer > 0 ? Math.min(5, player.combo + 1) : 1;
    player.comboTimer = 2.4;
    const earned = 10 * player.combo;
    setScore(player, player.score + earned);
    growPlayer(player, STAR_GROWTH);
    audio.score(player.combo);
    inputForPlayer(player).rumble(35, 0.04, 0.14);
    burst(star.x, star.y, COLORS.gold, 13, 115);
    addFloatingText(star.x, star.y - 20, `+${earned}`);
    if (player.combo > 1) showToast(`星光连击 ×${player.combo}`, 900);
    spawnStar();
  }

  function collectBotStar(bot, index) {
    const star = game.stars[index];
    game.stars.splice(index, 1);
    bot.radius += STAR_GROWTH * 0.78;
    bot.starsEaten = (bot.starsEaten || 0) + 1;
    burst(star.x, star.y, bot.color, 5, 58);
    spawnStar();
  }

  function braveBonus(hazard, player = game.player) {
    hazard.grazeReady = false;
    hazard.grazeReset = 1.5;
    hazard.flash = 0.25;
    const earned = 25 * player.combo;
    setScore(player, player.score + earned);
    audio.brave();
    inputForPlayer(player).rumble(80, 0.08, 0.28);
    burst(hazard.x, hazard.y, COLORS.mint, 16, 135);
    addFloatingText(hazard.x, hazard.y - hazard.radius - 10, `勇敢 +${earned}`, COLORS.mint);
  }

  function collectAbilityItem(index, player) {
    const item = game.items[index];
    game.items.splice(index, 1);
    player.ability = item.type;
    game.itemSpawnTimer = 3.5;
    updateSkillDock(true);
    audio.abilityPickup();
    inputForPlayer(player).rumble(130, 0.16, 0.5);
    burst(item.x, item.y, COLORS.gold, 15, 120);
    addFloatingText(
      item.x,
      item.y - 24,
      ABILITY_TYPES[item.type].name,
      COLORS.cream,
    );
    showToast(`吃到 ${ABILITY_TYPES[item.type].name}，按 A 发动`, 1500);
  }

  function fireBlaster(caster, inputCtl) {
    if (caster.shotCooldown > 0) return;
    const facing = caster.facing || 0;
    const startDistance = caster.radius + 22;
    game.bullets.push({
      owner: caster,
      x: caster.x + Math.cos(facing) * startDistance,
      y: caster.y + Math.sin(facing) * startDistance,
      vx: Math.cos(facing) * BULLET_SPEED,
      vy: Math.sin(facing) * BULLET_SPEED,
      life: BULLET_LIFE,
      radius: 5,
    });
    caster.shotCooldown = SHOT_COOLDOWN;
    audio.shoot();
    inputCtl.rumble(45, 0.08, 0.18);
    burst(
      caster.x + Math.cos(facing) * startDistance,
      caster.y + Math.sin(facing) * startDistance,
      COLORS.gold,
      4,
      70,
    );
  }

  function activateAbility(caster = game.player, inputCtl = input) {
    if (caster.casting) {
      denySkill("当前动作还没完成", inputCtl);
      return;
    }
    if (caster.activeAbility?.type === "blaster") {
      fireBlaster(caster, inputCtl);
      return;
    }
    if (!caster.ability) {
      denySkill("先吃下发光道具，再按 A 发动能力", inputCtl);
      return;
    }
    const type = caster.ability;
    const definition = ABILITY_TYPES[type];
    caster.ability = null;
    caster.casting = {
      skill: "ability",
      type,
      caster,
      duration: ABILITY_CAST_TIME,
      elapsed: 0,
    };
    updateSkillDock(true);
    audio.cast();
    inputCtl.rumble(95, 0.12, 0.32);
    showToast(`${definition.name} 准备中，小狐狸仍可移动`, 900);
  }

  function useStealth(caster = game.player, inputCtl = input) {
    if (caster.casting) {
      denySkill("当前动作还没完成", inputCtl);
      return;
    }
    if (caster.skillCooldowns.stealth > 0) {
      denySkill(`隐身冷却 ${caster.skillCooldowns.stealth.toFixed(1)} 秒`, inputCtl);
      return;
    }
    if (caster.score < STEALTH_COST) {
      denySkill(`隐身需要 ${STEALTH_COST} 积分`, inputCtl);
      return;
    }
    setScore(caster, caster.score - STEALTH_COST);
    caster.skillCooldowns.stealth = STEALTH_COOLDOWN;
    caster.casting = {
      skill: "stealth",
      caster,
      duration: STEALTH_CAST_TIME,
      elapsed: 0,
    };
    updateSkillDock(true);
    audio.cast();
    inputCtl.rumble(90, 0.1, 0.28);
    showToast("隐身术准备中，小狐狸停下脚步", 900);
  }

  function useShockwave(caster = game.player, inputCtl = input) {
    if (caster.casting) {
      denySkill("当前动作还没完成", inputCtl);
      return;
    }
    if (caster.skillCooldowns.shockwave > 0) {
      denySkill(
        `震退冷却 ${caster.skillCooldowns.shockwave.toFixed(1)} 秒`,
        inputCtl,
      );
      return;
    }
    if (caster.score < SHOCKWAVE_COST) {
      denySkill(`震退需要 ${SHOCKWAVE_COST} 积分`, inputCtl);
      return;
    }

    setScore(caster, caster.score - SHOCKWAVE_COST);
    caster.skillCooldowns.shockwave = SHOCKWAVE_COOLDOWN;
    updateSkillDock(true);
    executeShockwave(caster, inputCtl);
    showToast("强力星光震退！", 850);
  }

  function executeStealth(player = game.player, inputCtl = input) {
    player.stealthTimer = 5;
    audio.stealth();
    inputCtl.rumble(360, 0.52, 0.62);
    burst(player.x, player.y, COLORS.cream, 16, 95);
    addFloatingText(
      player.x,
      player.y - 30,
      `隐身 -${STEALTH_COST}`,
      COLORS.cream,
    );
    showToast("隐身 5 秒：可以穿过所有障碍", 1200);
  }

  function executeShockwave(player = game.player, inputCtl = input) {
    let pushed = 0;
    for (const hazard of game.hazards) {
      const dx = hazard.x - player.x;
      const dy = hazard.y - player.y;
      const distance = Math.hypot(dx, dy);
      if (distance > SHOCKWAVE_RADIUS) continue;
      const safeDistance = Math.max(1, distance);
      const force = 980 * (1 - safeDistance / (SHOCKWAVE_RADIUS * 1.12)) + 380;
      hazard.knockVx += (dx / safeDistance) * force;
      hazard.knockVy += (dy / safeDistance) * force;
      hazard.flash = 0.32;
      hazard.grazeReady = true;
      hazard.stunTimer = 1.8;
      pushed += 1;
    }
    for (const bot of game.bots) {
      if (bot.respawnTimer > 0) continue;
      const dx = bot.x - player.x;
      const dy = bot.y - player.y;
      const distance = Math.hypot(dx, dy);
      if (distance > SHOCKWAVE_RADIUS) continue;
      const safeDistance = Math.max(1, distance);
      const force = 860 * (1 - safeDistance / (SHOCKWAVE_RADIUS * 1.15)) + 340;
      bot.knockVx += (dx / safeDistance) * force;
      bot.knockVy += (dy / safeDistance) * force;
      bot.stunTimer = 1.8;
      pushed += 1;
    }

    game.shockwaveRings.push({
      x: player.x,
      y: player.y,
      radius: 22,
      life: 0.82,
      maxLife: 0.82,
    });
    game.shake = 0.34;
    audio.shockwave();
    inputCtl.rumble(600, 0.92, 0.72);
    burst(player.x, player.y, COLORS.coral, 24, 210);
    addFloatingText(
      player.x,
      player.y - 34,
      `强力震退 ${pushed} 个目标 -${SHOCKWAVE_COST}`,
      COLORS.coral,
    );
  }

  function executeAbility(type, caster = game.player, inputCtl = input) {
    const definition = ABILITY_TYPES[type];
    caster.activeAbility = {
      type,
      remaining: definition.duration,
      duration: definition.duration,
    };
    updateSkillDock(true);
    audio.abilityActivate();
    inputCtl.rumble(280, 0.42, 0.58);
    burst(caster.x, caster.y, COLORS.mint, 20, 155);
    addFloatingText(
      caster.x,
      caster.y - 30,
      definition.name,
      COLORS.mint,
    );
    showToast(`${definition.name} 发动！`, 1200);
  }

  function updateCasting(player, dt) {
    if (!player.casting) return;
    player.casting.elapsed += dt;
    if (player.casting.elapsed < player.casting.duration) return;
    const completed = player.casting;
    player.casting = null;
    const caster = completed.caster || player;
    const inputCtl = inputForPlayer(caster);
    if (completed.skill === "stealth") executeStealth(caster, inputCtl);
    else if (completed.skill === "shockwave") executeShockwave(caster, inputCtl);
    else if (completed.skill === "ability") {
      executeAbility(completed.type, caster, inputCtl);
    }
    updateSkillDock(true);
  }

  function beginDash(player, inputCtl) {
    const magnitude = Math.hypot(inputCtl.current.x, inputCtl.current.y);
    if (magnitude < 0.2) {
      denySkill("先推动摇杆，再按 X 冲刺", inputCtl);
      return;
    }
    player.dashX = inputCtl.current.x / magnitude;
    player.dashY = inputCtl.current.y / magnitude;
    player.dashTimer = 0.2;
    player.dashCooldown = 1.2;
    audio.dash();
    inputCtl.rumble(75, 0.12, 0.42);
    burst(player.x, player.y, COLORS.mint, 8, 95);
  }

  function updateAbility(player, dt) {
    if (!player.activeAbility) return;
    player.activeAbility.remaining = Math.max(0, player.activeAbility.remaining - dt);
    if (player.activeAbility.remaining === 0) {
      const expiredName = ABILITY_TYPES[player.activeAbility.type].name;
      player.activeAbility = null;
      showToast(`${expiredName} 结束了`, 850);
    }
    updateSkillDock(true);
  }

  function nebulaSlowMultiplier(x, y) {
    let multiplier = 1;
    for (const nebula of game.nebulas) {
      const dx = x - nebula.x;
      const dy = y - nebula.y;
      if (dx * dx + dy * dy < nebula.radius * nebula.radius) {
        multiplier = Math.min(multiplier, nebula.strength);
      }
    }
    return multiplier;
  }

  function resolveSolidObstacleCollisions(entity) {
    const solids = [...game.planets, ...game.asteroids];
    for (const solid of solids) {
      const dx = entity.x - solid.x;
      const dy = entity.y - solid.y;
      const minimumDistance = entity.radius + solid.radius + 2;
      const distance = Math.hypot(dx, dy);
      if (distance >= minimumDistance) continue;
      const nx = distance > 0.001 ? dx / distance : 1;
      const ny = distance > 0.001 ? dy / distance : 0;
      entity.x = solid.x + nx * minimumDistance;
      entity.y = solid.y + ny * minimumDistance;
      if (typeof entity.vx === "number") {
        const outwardSpeed = entity.vx * nx + entity.vy * ny;
        if (outwardSpeed < 0) {
          entity.vx -= outwardSpeed * nx * 1.35;
          entity.vy -= outwardSpeed * ny * 1.35;
        }
      }
      if (typeof entity.knockVx === "number") {
        const outwardSpeed = entity.knockVx * nx + entity.knockVy * ny;
        if (outwardSpeed < 0) {
          entity.knockVx -= outwardSpeed * nx * 1.25;
          entity.knockVy -= outwardSpeed * ny * 1.25;
        }
        entity.turnBias *= -1;
      }
      if (
        (entity === game.player || entity === game.player2) &&
        entity.bumpCooldown <= 0
      ) {
        entity.bumpCooldown = 0.2;
        game.shake = Math.max(game.shake, 0.07);
        audio.bump();
        inputForPlayer(entity).rumble(55, 0.06, 0.2);
        burst(entity.x, entity.y, COLORS.cream, 5, 48);
      }
    }
  }

  function updateCamera(
    player,
    camera,
    viewportWidth = VIEW_WIDTH,
    viewportHeight = VIEW_HEIGHT,
    inputCtl = null,
    dt = 0,
  ) {
    if (!player) return;
    if (inputCtl?.current.viewUp) {
      camera.manualScale = clamp(camera.manualScale - dt * 0.55, 0.11, 1.35);
    } else if (inputCtl?.current.viewDown) {
      camera.manualScale = clamp(camera.manualScale + dt * 0.55, 0.11, 1.35);
    }
    const automaticZoom = clamp(
      0.84 *
        Math.pow(
          PLAYER_BASE_RADIUS / Math.max(PLAYER_BASE_RADIUS, player.radius),
          0.72,
        ),
      0.035,
      0.86,
    );
    const targetZoom = clamp(automaticZoom * camera.manualScale, 0.025, 1.35);
    camera.zoom += (targetZoom - camera.zoom) * (1 - Math.exp(-dt * 4.2));
    const visibleWidth = viewportWidth / camera.zoom;
    const visibleHeight = viewportHeight / camera.zoom;
    const lookAheadX = clamp(player.vx * 0.2, -85, 85);
    const lookAheadY = clamp(player.vy * 0.2, -60, 60);
    const targetX = clamp(
      player.x + lookAheadX - visibleWidth / 2,
      0,
      WORLD_WIDTH - visibleWidth,
    );
    const targetY = clamp(
      player.y + lookAheadY - visibleHeight / 2,
      0,
      WORLD_HEIGHT - visibleHeight,
    );
    const response = 1 - Math.exp(-dt * 7);
    camera.x += (targetX - camera.x) * response;
    camera.y += (targetY - camera.y) * response;
  }

  function updatePlayer(player, inputCtl, dt) {
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
    player.stealthTimer = Math.max(0, player.stealthTimer - dt);
    player.skillCooldowns.stealth = Math.max(
      0,
      player.skillCooldowns.stealth - dt,
    );
    player.skillCooldowns.shockwave = Math.max(
      0,
      player.skillCooldowns.shockwave - dt,
    );
    player.shotCooldown = Math.max(0, player.shotCooldown - dt);
    player.spawnShieldTimer = Math.max(0, player.spawnShieldTimer - dt);
    player.bumpCooldown = Math.max(0, player.bumpCooldown - dt);
    player.tailPhase += dt * (2.4 + Math.hypot(player.vx, player.vy) * 0.012);
    game.ghosts.forEach((ghost) => {
      ghost.life -= dt;
    });
    game.ghosts = game.ghosts.filter((ghost) => ghost.life > 0);

    if (player.respawnTimer > 0) {
      player.respawnTimer = Math.max(0, player.respawnTimer - dt);
      player.vx = 0;
      player.vy = 0;
      if (player.respawnTimer === 0) {
        const point = safePoint(340, 100);
        player.x = point.x;
        player.y = point.y;
        player.radius = Math.max(13, player.radius * 0.7);
        player.spawnShieldTimer = 2.3;
        resetCameraFor(
          player,
          player.isSecond ? game.camera2 : game.camera,
          game.splitScreen ? VIEW_WIDTH / 2 : VIEW_WIDTH,
        );
        updateSizeUi();
        showToast("星光重组完成，短暂无敌", 1200);
      }
      return;
    }

    const magnitude = Math.hypot(inputCtl.current.x, inputCtl.current.y);
    if (inputCtl.justPressed.dash) {
      if (player.casting) {
        denySkill("当前动作还没完成", inputCtl);
      } else if (player.dashCooldown > 0) {
        denySkill(`冲刺冷却 ${player.dashCooldown.toFixed(1)} 秒`, inputCtl);
      } else {
        beginDash(player, inputCtl);
      }
    }
    if (inputCtl.justPressed.ability) activateAbility(player, inputCtl);
    if (inputCtl.justPressed.stealth) useStealth(player, inputCtl);
    if (inputCtl.justPressed.shockwave) useShockwave(player, inputCtl);

    let targetVx = 0;
    let targetVy = 0;
    const rootedForCast =
      player.casting?.caster === player &&
      (player.casting.skill === "stealth" ||
        player.casting.skill === "shockwave");
    if (rootedForCast) {
      player.vx *= Math.exp(-dt * 18);
      player.vy *= Math.exp(-dt * 18);
    } else if (player.dashTimer > 0) {
      targetVx = player.dashX * DASH_SPEED;
      targetVy = player.dashY * DASH_SPEED;
      if (Math.random() < dt * 28) {
        game.ghosts.push({
          x: player.x,
          y: player.y,
          facing: player.facing,
          tailPhase: player.tailPhase,
          life: 0.22,
          maxLife: 0.22,
        });
      }
    } else if (magnitude > 0.08) {
      const directionX = inputCtl.current.x / Math.max(1, magnitude);
      const directionY = inputCtl.current.y / Math.max(1, magnitude);
      const throttle = clamp(inputCtl.current.accelerate || 0, 0, 1);
      const nebulaMultiplier = nebulaSlowMultiplier(player.x, player.y);
      const sizeSpeed = clamp(
        Math.sqrt(PLAYER_BASE_RADIUS / player.radius),
        0.72,
        1.08,
      );
      const speed =
        224 * (1 + throttle * 1.05) * nebulaMultiplier * sizeSpeed;
      targetVx = directionX * speed * Math.min(1, magnitude * 1.3);
      targetVy = directionY * speed * Math.min(1, magnitude * 1.3);
      player.facing = Math.atan2(directionY, directionX);
    }

    const response = 1 - Math.exp(-dt * 14);
    player.vx += (targetVx - player.vx) * response;
    player.vy += (targetVy - player.vy) * response;
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    const margin = 24;
    if (player.x < margin || player.x > WORLD_WIDTH - margin) {
      player.x = clamp(player.x, margin, WORLD_WIDTH - margin);
      player.vx *= -0.18;
    }
    if (player.y < margin || player.y > WORLD_HEIGHT - margin) {
      player.y = clamp(player.y, margin, WORLD_HEIGHT - margin);
      player.vy *= -0.18;
    }
    if (player.stealthTimer <= 0) {
      resolveSolidObstacleCollisions(player);
    }
  }

  function updateStars(dt) {
    const playablePlayers = getPlayablePlayers();
    for (let index = game.stars.length - 1; index >= 0; index -= 1) {
      const star = game.stars[index];
      star.phase += dt * 1.6;
      const magnetPlayers = playablePlayers.filter(
        (player) =>
          player.respawnTimer <= 0 &&
          player.activeAbility?.type === "magnet",
      );
      if (magnetPlayers.length > 0) {
        let nearestPlayer = null;
        let nearestDistance = Infinity;
        for (const player of magnetPlayers) {
          const distance = Math.hypot(
            star.x - player.x,
            star.y - player.y,
          );
          if (distance < nearestDistance) {
            nearestDistance = distance;
            nearestPlayer = player;
          }
        }
        if (nearestPlayer) {
          const dx = star.x - nearestPlayer.x;
          const dy = star.y - nearestPlayer.y;
          const distance = Math.max(1, Math.hypot(dx, dy));
          const pullSpeed = 260;
          star.x -= (dx / distance) * pullSpeed * dt;
          star.y -= (dy / distance) * pullSpeed * dt;
        }
      }
      let collected = false;
      for (const player of playablePlayers) {
        if (player.respawnTimer > 0) continue;
        const dx = star.x - player.x;
        const dy = star.y - player.y;
        const collectionRadius = player.radius + star.radius + 6;
        if (dx * dx + dy * dy < collectionRadius * collectionRadius) {
          collectStar(index, player);
          collected = true;
          break;
        }
      }
      if (collected) continue;

      for (const bot of game.bots) {
        if (bot.respawnTimer > 0) continue;
        const dx = star.x - bot.x;
        const dy = star.y - bot.y;
        const collectionRadius = bot.radius + star.radius + 4;
        if (dx * dx + dy * dy < collectionRadius * collectionRadius) {
          collectBotStar(bot, index);
          break;
        }
      }
    }
  }

  function canConsume(big, small) {
    return big.radius >= small.radius * EAT_SIZE_RATIO;
  }

  function actorsOverlapForConsume(big, small) {
    const dx = big.x - small.x;
    const dy = big.y - small.y;
    const threshold = Math.max(2, big.radius - small.radius * 0.2);
    return dx * dx + dy * dy < threshold * threshold;
  }

  function botIsAvailable(bot) {
    return bot.respawnTimer <= 0 && bot.spawnShieldTimer <= 0;
  }

  function playerCanBeEaten(player) {
    return (
      player.respawnTimer <= 0 &&
      player.spawnShieldTimer <= 0 &&
      player.dashTimer <= 0 &&
      player.stealthTimer <= 0 &&
      !game.testInvincible &&
      !(
        player.casting?.caster === player &&
        (player.casting.skill === "stealth" ||
          player.casting.skill === "shockwave")
      )
    );
  }

  function consumeBotByPlayer(bot, player) {
    const growth = Math.min(3.2, bot.radius * 0.18);
    growPlayer(player, growth);
    const earned = 55 + Math.round(bot.radius * 2.2);
    setScore(player, player.score + earned);
    player.combo = Math.min(5, player.combo + 1);
    player.comboTimer = 2.4;
    bot.respawnTimer = 2.6;
    bot.spawnShieldTimer = 0;
    audio.brave();
    inputForPlayer(player).rumble(360, 0.5, 0.52);
    burst(bot.x, bot.y, bot.color, 22, 180);
    addFloatingText(bot.x, bot.y - 28, `吃掉 ${bot.name} +${earned}`, COLORS.mint);
    showToast(`吃掉 ${bot.name}！体型变大了`, 1000);
  }

  function consumeBotByBot(big, small) {
    big.radius = Math.sqrt(big.radius ** 2 + small.radius ** 2 * 0.16);
    small.respawnTimer = 2.6;
    small.spawnShieldTimer = 0;
    burst(small.x, small.y, small.color, 13, 120);
  }

  function beginPlayerRespawn(player = game.player) {
    if (player.respawnTimer > 0) return;
    player.respawnTimer = 2.25;
    player.vx = 0;
    player.vy = 0;
    player.dashTimer = 0;
    if (player.casting?.caster === player) player.casting = null;
    updateSkillDock(true);
    game.shake = 0.34;
    audio.gameOver();
    inputForPlayer(player).rumble(720, 0.7, 0.55);
    burst(player.x, player.y, COLORS.gold, 30, 210);
    showToast("被吃掉了！星光会在 2 秒后重组", 1800);
  }

  function updateActorEating() {
    for (const player of getPlayablePlayers()) {
      if (player.respawnTimer > 0) continue;
      for (const bot of game.bots) {
        if (bot.respawnTimer > 0) continue;
        if (
          botIsAvailable(bot) &&
          canConsume(player, bot) &&
          actorsOverlapForConsume(player, bot)
        ) {
          consumeBotByPlayer(bot, player);
          continue;
        }
        if (
          botIsAvailable(bot) &&
          playerCanBeEaten(player) &&
          canConsume(bot, player) &&
          actorsOverlapForConsume(bot, player)
        ) {
          if (player.activeAbility?.type === "shield") {
            player.activeAbility = null;
            updateSkillDock(true);
            const dx = bot.x - player.x;
            const dy = bot.y - player.y;
            const distance = Math.max(1, Math.hypot(dx, dy));
            bot.knockVx += (dx / distance) * 520;
            bot.knockVy += (dy / distance) * 520;
            audio.shieldBreak();
            inputForPlayer(player).rumble(320, 0.5, 0.45);
            burst(player.x, player.y, COLORS.mint, 20, 175);
            showToast("保护泡泡弹开了大光灵", 1100);
          } else {
            beginPlayerRespawn(player);
          }
        }
      }
    }

    for (let left = 0; left < game.bots.length; left += 1) {
      for (let right = left + 1; right < game.bots.length; right += 1) {
        const a = game.bots[left];
        const b = game.bots[right];
        if (!botIsAvailable(a) || !botIsAvailable(b)) continue;
        const big = a.radius >= b.radius ? a : b;
        const small = big === a ? b : a;
        if (canConsume(big, small) && actorsOverlapForConsume(big, small)) {
          consumeBotByBot(big, small);
        }
      }
    }
  }

  function nearestCollectibleForBot(bot) {
    let nearest = null;
    let nearestDistance = Infinity;
    for (const star of game.stars) {
      const dx = star.x - bot.x;
      const dy = star.y - bot.y;
      const distance = dx * dx + dy * dy;
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = star;
      }
    }
    return nearest;
  }

  function updateBots(dt) {
    for (const bot of game.bots) {
      bot.phase += dt * 1.4;
      if (bot.respawnTimer > 0) {
        bot.respawnTimer = Math.max(0, bot.respawnTimer - dt);
        if (bot.respawnTimer === 0) respawnBot(bot);
        continue;
      }
      bot.spawnShieldTimer = Math.max(0, bot.spawnShieldTimer - dt);
      bot.stunTimer = Math.max(0, bot.stunTimer - dt);
      if (bot.stunTimer > 0) {
        bot.targetMode = "stunned";
        bot.x += bot.knockVx * dt;
        bot.y += bot.knockVy * dt;
        const damping = Math.exp(-5.2 * dt);
        bot.knockVx *= damping;
        bot.knockVy *= damping;
        resolveSolidObstacleCollisions(bot);
        continue;
      }

      let threat = null;
      let threatDistance = Infinity;
      let prey = null;
      let preyDistance = Infinity;
      const actors = [...getPlayablePlayers(), ...game.bots];
      for (const other of actors) {
        if (other === bot) continue;
        if (other === game.player || other === game.player2) {
          if (
            other.respawnTimer > 0 ||
            other.stealthTimer > 0
          ) {
            continue;
          }
        } else if (!botIsAvailable(other)) {
          continue;
        }
        const dx = other.x - bot.x;
        const dy = other.y - bot.y;
        const distance = Math.hypot(dx, dy);
        if (canConsume(other, bot) && distance < threatDistance) {
          threat = other;
          threatDistance = distance;
        }
        if (canConsume(bot, other) && distance < preyDistance) {
          prey = other;
          preyDistance = distance;
        }
      }

      let targetX = null;
      let targetY = null;
      let mode = "wander";
      const baseAggression = bot.profile?.aggression || 1;
      const sizeRatio = bot.radius / Math.max(1, bot.baseRadius || bot.radius);
      const sizeAggression = Math.log2(Math.max(1, sizeRatio) + 1) * 0.5;
      const aggression = clamp(baseAggression + sizeAggression, 1, 2.8);
      bot.aggression = aggression;
      const difficultyPressure = Math.min(1.8, Math.sqrt(game.difficulty));
      const fleeRange = 210 + aggression * 30;
      const sizeReach = Math.max(0, bot.radius - PLAYER_BASE_RADIUS) * 2.2;
      const huntRange = Math.min(
        1150,
        (340 + aggression * 72) * difficultyPressure + sizeReach,
      );
      if (threat && threatDistance < fleeRange) {
        targetX = bot.x - (threat.x - bot.x);
        targetY = bot.y - (threat.y - bot.y);
        mode = "flee";
      } else if (prey && preyDistance < huntRange) {
        targetX = prey.x;
        targetY = prey.y;
        mode = "chase";
      } else {
        const star = nearestCollectibleForBot(bot);
        if (star) {
          targetX = star.x;
          targetY = star.y;
          mode = "collect";
        }
      }
      bot.targetMode = mode;

      let directionX = Math.cos(bot.wanderPhase);
      let directionY = Math.sin(bot.wanderPhase);
      if (targetX !== null) {
        const dx = targetX - bot.x;
        const dy = targetY - bot.y;
        const distance = Math.max(1, Math.hypot(dx, dy));
        directionX = dx / distance;
        directionY = dy / distance;
      }
      const wander = Math.sin(game.elapsed * 1.3 + bot.wanderPhase) * 0.22;
      directionX += -directionY * wander;
      directionY += directionX * wander;
      const directionLength = Math.max(1, Math.hypot(directionX, directionY));
      directionX /= directionLength;
      directionY /= directionLength;

      const sizeSpeed = clamp(
        Math.sqrt(PLAYER_BASE_RADIUS / bot.radius),
        0.68,
        1.24,
      );
      const slowMultiplier = hasActiveAbility("slow") ? 0 : 1;
      const speed =
        (112 + bot.id * 3.2) *
        sizeSpeed *
        (bot.profile?.speed || 1) *
        Math.min(1.55, Math.sqrt(game.difficulty)) *
        nebulaSlowMultiplier(bot.x, bot.y) *
        slowMultiplier;

      if (Math.hypot(bot.knockVx, bot.knockVy) > 5) {
        bot.x += bot.knockVx * dt;
        bot.y += bot.knockVy * dt;
        const damping = Math.exp(-5.2 * dt);
        bot.knockVx *= damping;
        bot.knockVy *= damping;
      } else {
        bot.knockVx = 0;
        bot.knockVy = 0;
        const response = 1 - Math.exp(-dt * (5.5 + aggression * 0.8));
        bot.vx += (directionX * speed - bot.vx) * response;
        bot.vy += (directionY * speed - bot.vy) * response;
        bot.x += bot.vx * dt;
        bot.y += bot.vy * dt;
      }
      bot.facing = Math.atan2(directionY, directionX);

      const margin = bot.radius + 28;
      if (bot.x < margin || bot.x > WORLD_WIDTH - margin) {
        bot.x = clamp(bot.x, margin, WORLD_WIDTH - margin);
        bot.vx *= -0.35;
        bot.wanderPhase += Math.PI * 0.75;
      }
      if (bot.y < margin || bot.y > WORLD_HEIGHT - margin) {
        bot.y = clamp(bot.y, margin, WORLD_HEIGHT - margin);
        bot.vy *= -0.35;
        bot.wanderPhase += Math.PI * 0.75;
      }
      resolveSolidObstacleCollisions(bot);
    }
  }

  function updateItems(dt) {
    for (let index = game.items.length - 1; index >= 0; index -= 1) {
      const item = game.items[index];
      item.phase += dt * 1.8;
      for (const player of getPlayablePlayers()) {
        if (player.respawnTimer > 0) continue;
        const dx = item.x - player.x;
        const dy = item.y - player.y;
        const collectionRadius = player.radius + item.radius + 8;
        if (dx * dx + dy * dy < collectionRadius * collectionRadius) {
          collectAbilityItem(index, player);
          break;
        }
      }
    }
  }

  function updateHazards(dt) {
    const players = getPlayablePlayers();
    for (const hazard of game.hazards) {
      hazard.phase += dt * 1.4;
      hazard.pulse += dt * 3.2;
      hazard.flash = Math.max(0, hazard.flash - dt);
      hazard.stunTimer = Math.max(0, hazard.stunTimer - dt);
      hazard.grazeReset = Math.max(0, hazard.grazeReset - dt);
      if (!hazard.grazeReady && hazard.grazeReset <= 0) hazard.grazeReady = true;

      let target = null;
      let targetDistance = Infinity;
      for (const player of players) {
        if (player.respawnTimer > 0 || player.stealthTimer > 0) continue;
        const distance = Math.hypot(player.x - hazard.x, player.y - hazard.y);
        if (distance < targetDistance) {
          targetDistance = distance;
          target = player;
        }
      }
      const wanderAngle = game.elapsed * 0.45 + hazard.phase;
      const dx = target
        ? target.x - hazard.x
        : Math.cos(wanderAngle) * 80;
      const dy = target
        ? target.y - hazard.y
        : Math.sin(wanderAngle) * 80;
      const distance = Math.max(1, Math.hypot(dx, dy));
      const perpendicularX = (-dy / distance) * hazard.turnBias;
      const perpendicularY = (dx / distance) * hazard.turnBias;
      const wobble = Math.sin(game.elapsed * 1.6 + hazard.phase) * 0.22;
      const slowMultiplier = hasActiveAbility("slow") ? 0 : 1;
      const nebulaMultiplier = nebulaSlowMultiplier(hazard.x, hazard.y);
      const speed =
        Math.min(180, hazard.speed * Math.sqrt(game.difficulty)) *
        slowMultiplier *
        nebulaMultiplier;
      if (Math.hypot(hazard.knockVx, hazard.knockVy) > 6) {
        hazard.x += hazard.knockVx * dt;
        hazard.y += hazard.knockVy * dt;
        const damping = Math.exp(-5.5 * dt);
        hazard.knockVx *= damping;
        hazard.knockVy *= damping;
      } else if (hazard.stunTimer <= 0) {
        hazard.knockVx = 0;
        hazard.knockVy = 0;
        hazard.x += ((dx / distance) + perpendicularX * wobble) * speed * dt;
        hazard.y += ((dy / distance) + perpendicularY * wobble) * speed * dt;
      } else {
        hazard.knockVx = 0;
        hazard.knockVy = 0;
      }

      const margin = hazard.radius + 18;
      if (hazard.x < margin || hazard.x > WORLD_WIDTH - margin) {
        hazard.x = clamp(hazard.x, margin, WORLD_WIDTH - margin);
        hazard.turnBias *= -1;
      }
      if (hazard.y < margin || hazard.y > WORLD_HEIGHT - margin) {
        hazard.y = clamp(hazard.y, margin, WORLD_HEIGHT - margin);
        hazard.turnBias *= -1;
      }
      resolveSolidObstacleCollisions(hazard);

      for (const player of players) {
        const collisionDistance = player.radius + hazard.radius - 4;
        const hazardDistance = Math.hypot(
          player.x - hazard.x,
          player.y - hazard.y,
        );
        const isDashing = player.dashTimer > 0;
        const isStealthed = player.stealthTimer > 0;
        const isProtectedByCast =
          player.casting?.caster === player &&
          (player.casting.skill === "stealth" ||
            player.casting.skill === "shockwave");
        if (
          hazardDistance < collisionDistance + 15 &&
          isDashing &&
          hazard.grazeReady
        ) {
          braveBonus(hazard, player);
        }
        if (
          hazardDistance < collisionDistance &&
          !isDashing &&
          !isStealthed &&
          !isProtectedByCast &&
          hazard.stunTimer <= 0 &&
          player.respawnTimer <= 0 &&
          player.spawnShieldTimer <= 0 &&
          !game.testInvincible
        ) {
          if (player.activeAbility?.type === "shield") {
            player.activeAbility = null;
            updateSkillDock(true);
            const pushDistance = Math.max(1, hazardDistance);
            hazard.knockVx += ((hazard.x - player.x) / pushDistance) * 430;
            hazard.knockVy += ((hazard.y - player.y) / pushDistance) * 430;
            hazard.flash = 0.35;
            game.shake = 0.22;
            audio.shieldBreak();
            inputForPlayer(player).rumble(220, 0.5, 0.42);
            burst(player.x, player.y, COLORS.mint, 18, 170);
            showToast("保护泡泡挡住了一次碰撞", 1150);
          } else if (game.splitScreen) {
            beginPlayerRespawn(player);
            continue;
          } else {
            endGame();
            return;
          }
        }
      }
    }
  }

  function updateBullets(dt) {
    for (let index = game.bullets.length - 1; index >= 0; index -= 1) {
      const bullet = game.bullets[index];
      bullet.life -= dt;
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      let removed = bullet.life <= 0;

      if (!removed) {
        for (
          let hazardIndex = game.hazards.length - 1;
          hazardIndex >= 0;
          hazardIndex -= 1
        ) {
          const hazard = game.hazards[hazardIndex];
          const dx = hazard.x - bullet.x;
          const dy = hazard.y - bullet.y;
          const hitRadius = hazard.radius + bullet.radius;
          if (dx * dx + dy * dy > hitRadius * hitRadius) continue;
          game.hazards.splice(hazardIndex, 1);
          burst(hazard.x, hazard.y, COLORS.ghost, 22, 180);
          addFloatingText(
            hazard.x,
            hazard.y - hazard.radius,
            "幽灵消灭 +20",
            COLORS.gold,
          );
          if (bullet.owner) {
            setScore(bullet.owner, bullet.owner.score + 20);
            inputForPlayer(bullet.owner).rumble(80, 0.18, 0.28);
          }
          audio.ghostPop();
          spawnHazard(false);
          removed = true;
          break;
        }
      }
      if (removed) game.bullets.splice(index, 1);
    }
  }

  function updateParticles(dt) {
    for (const particle of game.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= Math.max(0, 1 - particle.drag * dt);
      particle.vy *= Math.max(0, 1 - particle.drag * dt);
      particle.vy += 30 * dt;
    }
    game.particles = game.particles.filter((particle) => particle.life > 0);

    for (const text of game.texts) {
      text.life -= dt;
      text.y -= 22 * dt;
    }
    game.texts = game.texts.filter((text) => text.life > 0);

    for (const ring of game.shockwaveRings) {
      ring.life -= dt;
      ring.radius += dt * 720;
    }
    game.shockwaveRings = game.shockwaveRings.filter((ring) => ring.life > 0);
  }

  function updateDifficulty(dt) {
    game.difficulty = 1 + game.elapsed / 22;
    game.spawnTimer -= dt;
    game.itemSpawnTimer -= dt;
    const maxHazards = Math.min(18, 5 + Math.floor(game.difficulty * 2.2));
    if (game.spawnTimer <= 0 && game.hazards.length < maxHazards) {
      spawnHazard(false);
      game.spawnTimer = Math.max(2.2, 6.5 / Math.sqrt(game.difficulty));
    }
    if (
      game.itemSpawnTimer <= 0 &&
      game.items.length < ABILITY_ITEM_COUNT
    ) {
      spawnAbilityItem();
      game.itemSpawnTimer = 3.5;
    }
  }

  function update(dt) {
    input.sample();
    input2.sample();

    if (game.mode === "title") {
      updateLobbyStatus();
      if (game.lobbyWaiting) {
        if (input.justPressed.ability && !game.lobbyP1Joined) {
          void requestGameFullscreen();
          joinSplitLobby(1);
        } else if (input2.justPressed.ability && !game.lobbyP2Joined) {
          void requestGameFullscreen();
          joinSplitLobby(2);
        } else if (
          input.justPressed.stealth ||
          input2.justPressed.stealth
        ) {
          cancelSplitLobby();
        }
        return;
      }
      if (input.justPressed.menuDown || input2.justPressed.menuDown) {
        setLobbySelection(Math.min(1, game.lobbySelected + 1));
      } else if (input.justPressed.menuUp || input2.justPressed.menuUp) {
        setLobbySelection(Math.max(0, game.lobbySelected - 1));
      }
      if (input.justPressed.ability) {
        void requestGameFullscreen();
        if (game.lobbySelected === 0) startGame(false);
        else joinSplitLobby(1);
      } else if (input2.justPressed.ability) {
        void requestGameFullscreen();
        joinSplitLobby(2);
      }
      return;
    }
    if (game.mode === "paused") {
      if (
        input.justPressed.ability ||
        input.justPressed.pause ||
        input2.justPressed.ability ||
        input2.justPressed.pause
      ) {
        resumeGame();
      }
      return;
    }
    if (
      game.mode === "gameover" &&
      (input.justPressed.ability || input2.justPressed.ability)
    ) {
      void requestGameFullscreen();
      startGame(game.splitScreen);
      return;
    }
    if (
      (input.justPressed.pause || input2.justPressed.pause) &&
      game.mode === "playing"
    ) {
      pauseGame();
      return;
    }
    if (game.mode === "dying") {
      game.deathTimer += dt;
      game.shake = Math.max(0, game.shake - dt * 0.7);
      updateParticles(dt);
      return;
    }
    if (game.mode !== "playing") {
      game.player.tailPhase += dt;
      return;
    }

    game.elapsed += dt;
    game.shake = Math.max(0, game.shake - dt * 2.5);
    for (const player of getPlayablePlayers()) {
      if (player.comboTimer > 0) {
        player.comboTimer = Math.max(0, player.comboTimer - dt);
        if (player.comboTimer === 0) player.combo = 1;
      }
    }
    updatePlayerStatusUi();

    updatePlayer(game.player, input, dt);
    if (game.player2) updatePlayer(game.player2, input2, dt);
    const cameraViewportWidth = game.splitScreen ? VIEW_WIDTH / 2 : VIEW_WIDTH;
    updateCamera(
      game.player,
      game.camera,
      cameraViewportWidth,
      VIEW_HEIGHT,
      input,
      dt,
    );
    if (game.player2 && game.camera2) {
      updateCamera(
        game.player2,
        game.camera2,
        cameraViewportWidth,
        VIEW_HEIGHT,
        input2,
        dt,
      );
    }
    for (const player of getPlayablePlayers()) {
      updateCasting(player, dt);
      updateAbility(player, dt);
    }
    updateBots(dt);
    updateStars(dt);
    updateActorEating();
    updateItems(dt);
    updateHazards(dt);
    updateBullets(dt);
    updateParticles(dt);
    if (game.mode === "playing") updateDifficulty(dt);
    updateSkillDock();
  }

  function drawScreenBackground(
    time,
    camera = game.camera,
    viewportX = 0,
    viewportY = 0,
    viewportWidth = VIEW_WIDTH,
    viewportHeight = VIEW_HEIGHT,
  ) {
    const gradient = ctx.createLinearGradient(
      viewportX,
      viewportY,
      viewportX + viewportWidth,
      viewportY + viewportHeight,
    );
    gradient.addColorStop(0, "#0b2a34");
    gradient.addColorStop(0.52, COLORS.night);
    gradient.addColorStop(1, COLORS.nightDeep);
    ctx.fillStyle = gradient;
    ctx.fillRect(viewportX, viewportY, viewportWidth, viewportHeight);

    const parallaxX = camera.x * 0.045;
    const parallaxY = camera.y * 0.035;
    const glowX = viewportX + viewportWidth * 0.73 - parallaxX;
    const glowY = viewportY + viewportHeight * 0.18 - parallaxY;
    const moonGlow = ctx.createRadialGradient(glowX, glowY, 8, glowX, glowY, 280);
    moonGlow.addColorStop(0, "rgba(255, 229, 107, 0.11)");
    moonGlow.addColorStop(0.4, "rgba(255, 209, 138, 0.035)");
    moonGlow.addColorStop(1, "rgba(255, 229, 107, 0)");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(viewportX, viewportY, viewportWidth, viewportHeight);

    ctx.save();
    ctx.strokeStyle = "rgba(123, 224, 195, 0.045)";
    ctx.lineWidth = 2;
    for (let ring = 0; ring < 4; ring += 1) {
      ctx.beginPath();
      ctx.arc(
        viewportX + viewportWidth * 0.49 - parallaxX * 0.5 + Math.sin(time * 0.1 + ring) * 12,
        viewportY + viewportHeight * 0.52,
        190 + ring * 72,
        Math.PI * 1.08,
        Math.PI * 1.7,
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawNebula(nebula, time) {
    const pulse = 1 + Math.sin(time * 0.5 + nebula.phase) * 0.035;
    ctx.save();
    ctx.translate(nebula.x, nebula.y);
    ctx.scale(pulse, pulse);
    const gradient = ctx.createRadialGradient(0, 0, 12, 0, 0, nebula.radius);
    gradient.addColorStop(0, "rgba(123, 224, 195, 0.09)");
    gradient.addColorStop(0.45, "rgba(139, 166, 200, 0.065)");
    gradient.addColorStop(0.8, "rgba(168, 160, 201, 0.035)");
    gradient.addColorStop(1, "rgba(4, 16, 22, 0)");
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, nebula.radius, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "rgba(123, 224, 195, 0.08)";
    ctx.setLineDash([8, 14]);
    ctx.lineDashOffset = -time * 9;
    ctx.beginPath();
    ctx.arc(0, 0, nebula.radius * 0.78, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawPlanet(planet, time) {
    ctx.save();
    ctx.translate(planet.x, planet.y);
    if (planet.ring) {
      ctx.save();
      ctx.rotate(-0.24);
      ctx.strokeStyle = "rgba(255, 241, 210, 0.2)";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.ellipse(0, 0, planet.radius * 1.42, planet.radius * 0.36, 0, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = "rgba(123, 224, 195, 0.14)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, planet.radius * 1.55, planet.radius * 0.42, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    ctx.shadowColor = planet.color;
    ctx.shadowBlur = 24;
    const bodyGradient = ctx.createRadialGradient(
      -planet.radius * 0.34,
      -planet.radius * 0.4,
      planet.radius * 0.12,
      0,
      0,
      planet.radius,
    );
    bodyGradient.addColorStop(0, "rgba(255, 241, 210, 0.88)");
    bodyGradient.addColorStop(0.38, planet.color);
    bodyGradient.addColorStop(1, "#23343d");
    ctx.fillStyle = bodyGradient;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, planet.radius, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, planet.radius - 3, 0, TAU);
    ctx.clip();
    ctx.strokeStyle = planet.bandColor;
    ctx.lineWidth = 11;
    for (let band = -2; band <= 2; band += 1) {
      ctx.beginPath();
      ctx.ellipse(
        Math.sin(planet.phase + band) * 13,
        band * planet.radius * 0.22,
        planet.radius * 0.9,
        planet.radius * 0.12,
        -0.08,
        0,
        TAU,
      );
      ctx.stroke();
    }
    for (let crater = 0; crater < 4; crater += 1) {
      const angle = planet.phase + crater * 1.7;
      const radius = planet.radius * (0.18 + (crater % 3) * 0.11);
      ctx.fillStyle = "rgba(4, 16, 22, 0.18)";
      ctx.beginPath();
      ctx.arc(
        Math.cos(angle) * planet.radius * 0.56,
        Math.sin(angle) * planet.radius * 0.45,
        radius,
        0,
        TAU,
      );
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = "rgba(255, 241, 210, 0.78)";
    ctx.font = `800 ${Math.max(12, planet.radius * 0.13)}px 'Microsoft YaHei UI', sans-serif`;
    ctx.textAlign = "center";
    ctx.globalAlpha = 0.55 + Math.sin(time * 1.2 + planet.phase) * 0.1;
    ctx.fillText(planet.ring ? "环星" : "月岩", 0, planet.radius + 24);
    ctx.restore();
  }

  function drawAsteroid(asteroid, time) {
    ctx.save();
    ctx.translate(asteroid.x, asteroid.y);
    ctx.rotate(Math.sin(time * 0.35 + asteroid.phase) * 0.14);
    ctx.fillStyle = "#30434b";
    ctx.strokeStyle = "#789198";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let point = 0; point < asteroid.vertices; point += 1) {
      const angle = (point / asteroid.vertices) * TAU;
      const radius =
        asteroid.radius *
        (0.82 + Math.sin(asteroid.phase + point * 2.2) * 0.16);
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (point === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "rgba(123, 224, 195, 0.34)";
    ctx.beginPath();
    ctx.arc(-asteroid.radius * 0.2, -asteroid.radius * 0.2, 3.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawWorldBackdrop(time) {
    for (const nebula of game.nebulas) drawNebula(nebula, time);

    ctx.save();
    ctx.strokeStyle = "rgba(255, 241, 210, 0.09)";
    ctx.lineWidth = 8;
    ctx.setLineDash([20, 18]);
    ctx.strokeRect(22, 22, WORLD_WIDTH - 44, WORLD_HEIGHT - 44);
    ctx.restore();

    for (const mote of decorativeMotes) {
      const twinkle = 0.18 + (Math.sin(time * 1.1 + mote.phase) + 1) * 0.12;
      ctx.fillStyle = `rgba(255, 241, 210, ${twinkle})`;
      ctx.beginPath();
      ctx.arc(
        mote.x + Math.sin(time * 0.24 + mote.phase) * 7,
        mote.y + Math.cos(time * 0.18 + mote.phase) * 5,
        mote.radius,
        0,
        TAU,
      );
      ctx.fill();
    }
  }

  function drawDangerVignette(
    player = game.player,
    viewportX = 0,
    viewportY = 0,
    viewportWidth = VIEW_WIDTH,
    viewportHeight = VIEW_HEIGHT,
    time = 0,
  ) {
    if (!player || game.mode === "title") return;
    let closest = Infinity;
    for (const hazard of game.hazards) {
      closest = Math.min(closest, Math.sqrt(distanceSquared(player, hazard)));
    }
    if (!Number.isFinite(closest) || closest > 300) return;
    const proximity = clamp(1 - closest / 300, 0, 1);
    const pulse = 0.55 + (Math.sin(time * 11) + 1) * 0.225;
    const strength = proximity * pulse * 0.62;
    const centerX = viewportX + viewportWidth / 2;
    const centerY = viewportY + viewportHeight / 2;
    const vignette = ctx.createRadialGradient(
      centerX,
      centerY,
      160,
      centerX,
      centerY,
      560,
    );
    vignette.addColorStop(0, "rgba(255, 229, 107, 0)");
    vignette.addColorStop(0.58, `rgba(255, 229, 107, ${strength * 0.06})`);
    vignette.addColorStop(0.82, `rgba(255, 229, 107, ${strength * 0.52})`);
    vignette.addColorStop(1, `rgba(255, 229, 107, ${strength})`);
    ctx.fillStyle = vignette;
    ctx.shadowColor = COLORS.gold;
    ctx.shadowBlur = 26;
    ctx.fillRect(viewportX, viewportY, viewportWidth, viewportHeight);
    ctx.strokeStyle = `rgba(255, 229, 107, ${clamp(strength * 1.35, 0.08, 0.68)})`;
    ctx.lineWidth = 3 + proximity * 7;
    ctx.strokeRect(
      viewportX + 2,
      viewportY + 2,
      viewportWidth - 4,
      viewportHeight - 4,
    );
    ctx.shadowBlur = 0;
  }

  function drawMinimap(time) {
    const width = minimapCanvas.width;
    const height = minimapCanvas.height;
    const scaleX = width / WORLD_WIDTH;
    const scaleY = height / WORLD_HEIGHT;
    minimapCtx.clearRect(0, 0, width, height);
    minimapCtx.fillStyle = "rgba(4, 16, 22, 0.82)";
    minimapCtx.fillRect(0, 0, width, height);

    for (const nebula of game.nebulas) {
      minimapCtx.fillStyle = "rgba(123, 224, 195, 0.08)";
      minimapCtx.beginPath();
      minimapCtx.arc(
        nebula.x * scaleX,
        nebula.y * scaleY,
        Math.max(5, nebula.radius * scaleX),
        0,
        TAU,
      );
      minimapCtx.fill();
    }
    for (const asteroid of game.asteroids) {
      minimapCtx.fillStyle = "rgba(151, 174, 178, 0.7)";
      minimapCtx.fillRect(
        asteroid.x * scaleX - 1,
        asteroid.y * scaleY - 1,
        2,
        2,
      );
    }
    for (const planet of game.planets) {
      minimapCtx.fillStyle = planet.color;
      minimapCtx.beginPath();
      minimapCtx.arc(
        planet.x * scaleX,
        planet.y * scaleY,
        Math.max(3, planet.radius * scaleX),
        0,
        TAU,
      );
      minimapCtx.fill();
    }
    for (const star of game.stars) {
      minimapCtx.fillStyle = "rgba(255, 229, 107, 0.72)";
      minimapCtx.fillRect(star.x * scaleX, star.y * scaleY, 1.5, 1.5);
    }
    for (const item of game.items) {
      minimapCtx.fillStyle = COLORS.mint;
      minimapCtx.fillRect(item.x * scaleX - 1, item.y * scaleY - 1, 2.5, 2.5);
    }
    for (const hazard of game.hazards) {
      minimapCtx.fillStyle = COLORS.coral;
      minimapCtx.beginPath();
      minimapCtx.arc(hazard.x * scaleX, hazard.y * scaleY, 2.2, 0, TAU);
      minimapCtx.fill();
    }
    for (const bot of game.bots) {
      if (bot.respawnTimer > 0) continue;
      minimapCtx.fillStyle = bot.color;
      minimapCtx.beginPath();
      minimapCtx.arc(
        bot.x * scaleX,
        bot.y * scaleY,
        Math.max(2, 1.5 + bot.radius * scaleX * 0.9),
        0,
        TAU,
      );
      minimapCtx.fill();
    }

    const viewportWidth = game.splitScreen ? VIEW_WIDTH / 2 : VIEW_WIDTH;
    const cameras = game.player2
      ? [
          { camera: game.camera, player: game.player },
          { camera: game.camera2, player: game.player2 },
        ]
      : [{ camera: game.camera, player: game.player }];
    for (const entry of cameras) {
      minimapCtx.strokeStyle = entry.player.isSecond
        ? "rgba(158, 216, 224, 0.5)"
        : "rgba(255, 241, 210, 0.28)";
      minimapCtx.lineWidth = 1;
      minimapCtx.strokeRect(
        entry.camera.x * scaleX,
        entry.camera.y * scaleY,
        (viewportWidth / entry.camera.zoom) * scaleX,
        (VIEW_HEIGHT / entry.camera.zoom) * scaleY,
      );
    }
    for (const entry of cameras) {
      const player = entry.player;
      if (!player) continue;
      minimapCtx.fillStyle = player.color || COLORS.gold;
      minimapCtx.shadowColor = player.color || COLORS.gold;
      minimapCtx.shadowBlur = 8;
      minimapCtx.beginPath();
      minimapCtx.arc(
        player.x * scaleX,
        player.y * scaleY,
        3 + Math.sin(time * 5),
        0,
        TAU,
      );
      minimapCtx.fill();
      minimapCtx.shadowBlur = 0;
    }
  }

  function drawStar(star, time) {
    const pulse = 1 + Math.sin(star.phase + time * 1.5) * 0.08;
    ctx.save();
    ctx.translate(star.x, star.y);
    ctx.rotate(star.phase * 0.2);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = COLORS.gold;
    ctx.shadowBlur = 20;
    ctx.fillStyle = COLORS.gold;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let point = 0; point < 8; point += 1) {
      const angle = -Math.PI / 2 + (point * Math.PI) / 4;
      const radius = point % 2 === 0 ? 16 : 6.4;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (point === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
    ctx.beginPath();
    ctx.arc(-2.5, -4, 2.2, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawBullet(bullet, time) {
    ctx.save();
    ctx.translate(bullet.x, bullet.y);
    ctx.rotate(Math.atan2(bullet.vy, bullet.vx));
    ctx.shadowColor = COLORS.gold;
    ctx.shadowBlur = 16;
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, -4);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  function drawAbilityItem(item, time) {
    const definition = ABILITY_TYPES[item.type];
    const pulse = 1 + Math.sin(item.phase + time * 1.8) * 0.1;
    const itemColor =
      item.type === "magnet"
        ? COLORS.gold
        : item.type === "shield"
          ? COLORS.mint
          : item.type === "blaster"
            ? COLORS.coral
            : COLORS.cream;
    ctx.save();
    ctx.translate(item.x, item.y + Math.sin(item.phase * 1.2) * 4);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = itemColor;
    ctx.shadowBlur = 22;
    ctx.fillStyle = "rgba(255, 241, 210, 0.08)";
    ctx.strokeStyle = itemColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = itemColor;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2;
    if (item.type === "magnet") {
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 10);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (item.type === "shield") {
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COLORS.nightSoft;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, TAU);
      ctx.fill();
    } else if (item.type === "blaster") {
      ctx.beginPath();
      ctx.moveTo(-10, -5);
      ctx.lineTo(5, -5);
      ctx.lineTo(11, 0);
      ctx.lineTo(5, 5);
      ctx.lineTo(-10, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.quadraticCurveTo(10, 1, 0, 11);
      ctx.quadraticCurveTo(-10, 1, 0, -11);
      ctx.fill();
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.ink;
    ctx.font = "800 8px 'Segoe UI', 'Microsoft YaHei UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(definition.shortName, 0, 34);
    ctx.restore();
  }

  function drawHazard(hazard, time) {
    const breathe = 1 + Math.sin(hazard.pulse + time * 0.7) * 0.06;
    ctx.save();
    ctx.translate(
      hazard.x,
      hazard.y + Math.sin(time * 2.1 + hazard.phase) * 5,
    );
    ctx.scale(breathe, breathe);
    const radius = hazard.radius;
    const width = radius * 0.82;
    const top = -radius * 0.18;
    const bottom = radius * 0.62;

    ctx.strokeStyle = `rgba(185, 228, 230, ${0.3 + Math.sin(hazard.pulse) * 0.12})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.28, 0, TAU);
    ctx.stroke();

    ctx.shadowColor = COLORS.ghostGlow;
    ctx.shadowBlur = hazard.flash > 0 ? 28 : 18;
    ctx.fillStyle =
      hazard.flash > 0
        ? "rgba(123, 224, 195, 0.9)"
        : "rgba(238, 248, 244, 0.9)";
    ctx.strokeStyle = hazard.flash > 0 ? COLORS.mint : COLORS.ghost;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-width, bottom);
    ctx.lineTo(-width, top);
    ctx.arc(0, top, width, Math.PI, 0);
    ctx.lineTo(width, bottom);
    const waveWidth = (width * 2) / 4;
    for (let wave = 0; wave < 4; wave += 1) {
      const startX = width - wave * waveWidth;
      const endX = startX - waveWidth;
      const direction = wave % 2 === 0 ? 1 : -1;
      ctx.quadraticCurveTo(
        (startX + endX) / 2,
        bottom + radius * 0.23 * direction,
        endX,
        bottom,
      );
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.ellipse(-width * 0.34, -radius * 0.08, radius * 0.1, radius * 0.16, 0, 0, TAU);
    ctx.ellipse(width * 0.34, -radius * 0.08, radius * 0.1, radius * 0.16, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(0, radius * 0.16, radius * 0.16, 0.18, Math.PI - 0.18);
    ctx.stroke();
    ctx.restore();
  }

  function drawBot(bot, time) {
    if (bot.respawnTimer > 0) return;
    const pulse = 1 + Math.sin(bot.phase + time * 2.1) * 0.045;
    ctx.save();
    ctx.translate(bot.x, bot.y);
    ctx.scale(pulse, pulse);
    if (bot.spawnShieldTimer > 0) {
      ctx.strokeStyle = `rgba(255, 241, 210, ${0.42 + Math.sin(time * 8) * 0.2})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, bot.radius + 8, 0, TAU);
      ctx.stroke();
    }

    ctx.shadowColor = bot.color;
    ctx.shadowBlur = 15;
    const gradient = ctx.createRadialGradient(
      -bot.radius * 0.35,
      -bot.radius * 0.4,
      2,
      0,
      0,
      bot.radius,
    );
    gradient.addColorStop(0, "rgba(255, 255, 255, 0.78)");
    gradient.addColorStop(0.45, bot.color);
    gradient.addColorStop(1, "#364653");
    ctx.fillStyle = gradient;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, bot.radius, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.arc(-bot.radius * 0.28, -2, Math.max(1.7, bot.radius * 0.09), 0, TAU);
    ctx.arc(bot.radius * 0.28, -2, Math.max(1.7, bot.radius * 0.09), 0, TAU);
    ctx.fill();
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, bot.radius * 0.18, bot.radius * 0.17, 0.15, Math.PI - 0.15);
    ctx.stroke();

    if (bot.stunTimer > 0) {
      ctx.fillStyle = COLORS.gold;
      ctx.font = "900 13px 'Microsoft YaHei UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("眩晕", 0, -bot.radius - 12);
    } else if (bot.targetMode === "flee") {
      ctx.fillStyle = COLORS.cream;
      ctx.font = "900 13px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("!", 0, -bot.radius - 12);
    } else if (bot.targetMode === "chase") {
      ctx.fillStyle = COLORS.coral;
      ctx.font = "900 12px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("›", 0, -bot.radius - 10);
    }

    ctx.fillStyle = "rgba(255, 241, 210, 0.72)";
    ctx.font = "700 10px 'Microsoft YaHei UI', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      bot.radius > 78 ? `巨无霸 · ${bot.name}` : bot.name,
      0,
      bot.radius + 15,
    );
    ctx.restore();
  }

  function drawFoxAt(
    x,
    y,
    facing,
    tailPhase,
    alpha = 1,
    dashing = false,
    bodyPalette = COLORS.fox,
    scarfPalette = COLORS.mint,
  ) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(facing);
    const bodyColor = dashing ? COLORS.mint : bodyPalette;

    ctx.save();
    ctx.rotate(Math.sin(tailPhase) * 0.08);
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 13;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-11, 5);
    ctx.quadraticCurveTo(-37, 20 + Math.sin(tailPhase * 1.2) * 10, -52, 1);
    ctx.stroke();
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(-3, 3, 22, 16, -0.08, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(1, -9);
    ctx.lineTo(8, -27);
    ctx.lineTo(17, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(13, -9);
    ctx.lineTo(20, -25);
    ctx.lineTo(27, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(14, 0, 17, 14, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = scarfPalette;
    ctx.beginPath();
    ctx.moveTo(1, 3);
    ctx.quadraticCurveTo(11, 10, 20, 4);
    ctx.lineTo(18, -2);
    ctx.quadraticCurveTo(9, 3, 0, -3);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.arc(18, -3, 1.8, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(24, 1, 1.6, 0, TAU);
    ctx.fill();

    ctx.fillStyle = COLORS.ink;
    ctx.beginPath();
    ctx.ellipse(-6, 15, 7, 4, -0.2, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(8, 15, 7, 4, 0.2, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawCastAura(player, time) {
    const cast = player.casting?.caster === player ? player.casting : null;
    if (!cast || (cast.caster && cast.caster !== player)) return;
    const progress = clamp(cast.elapsed / cast.duration, 0, 1);
    const pulse = Math.sin(progress * Math.PI);
    ctx.save();
    ctx.translate(player.x, player.y);

    if (cast.skill === "stealth") {
      ctx.strokeStyle = `rgba(255, 241, 210, ${0.48 + pulse * 0.28})`;
      ctx.lineWidth = 2.5;
      for (let ring = 0; ring < 3; ring += 1) {
        const radius = 48 - progress * 30 - ring * 7;
        ctx.globalAlpha = 0.32 + ring * 0.16;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(13, radius), 0, TAU);
        ctx.stroke();
      }
    } else if (cast.skill === "shockwave") {
      ctx.strokeStyle = `rgba(240, 106, 138, ${0.48 + pulse * 0.35})`;
      ctx.shadowColor = COLORS.coral;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 4;
      const radius = 22 + progress * 36;
      ctx.beginPath();
      ctx.arc(0, 0, radius, -Math.PI / 2, -Math.PI / 2 + TAU * (0.55 + progress * 0.45));
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 229, 107, 0.52)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 9 + Math.sin(time * 7) * 3, 0, TAU);
      ctx.stroke();
    } else {
      ctx.strokeStyle = `rgba(123, 224, 195, ${0.42 + pulse * 0.28})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.lineDashOffset = -time * 38;
      ctx.beginPath();
      ctx.arc(0, 0, 34 + progress * 16, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let spark = 0; spark < 5; spark += 1) {
        const angle = time * 1.8 + (spark / 5) * TAU;
        const radius = 35 + Math.sin(time * 4 + spark) * 5;
        ctx.fillStyle = COLORS.mint;
        ctx.beginPath();
        ctx.arc(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          2.2,
          0,
          TAU,
        );
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawPlayer(time, player = game.player) {
    if (!player) return;

    if (player.respawnTimer > 0) {
      ctx.save();
      ctx.translate(player.x, player.y);
      const progress = 1 - player.respawnTimer / 2.25;
      ctx.strokeStyle = `rgba(255, 229, 107, ${0.35 + progress * 0.45})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 18 + progress * 28, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = COLORS.cream;
      ctx.font = "800 15px 'Microsoft YaHei UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`星光重组 ${player.respawnTimer.toFixed(1)}s`, 0, -40);
      ctx.restore();
      return;
    }

    const growthScale = Math.max(1, player.radius / PLAYER_BASE_RADIUS);
    const throttle = clamp(
      inputForPlayer(player).current.accelerate || 0,
      0,
      1,
    );
    if (throttle > 0.06 && Math.hypot(player.vx, player.vy) > 25) {
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.rotate(player.facing);
      ctx.strokeStyle = `rgba(123, 224, 195, ${0.12 + throttle * 0.4})`;
      ctx.lineCap = "round";
      ctx.lineWidth = 2;
      for (let streak = 0; streak < 4; streak += 1) {
        const offset = (streak - 1.5) * 8;
        const length = 16 + throttle * 26 + Math.sin(time * 9 + streak) * 5;
        ctx.beginPath();
        ctx.moveTo(-22, offset);
        ctx.lineTo(-22 - length, offset);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawCastAura(player, time);

    const cooldownProgress = 1 - player.dashCooldown / 1.2;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.strokeStyle = "rgba(255, 241, 210, 0.12)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 27 * growthScale, 0, TAU);
    ctx.stroke();
    if (player.dashCooldown > 0) {
      ctx.strokeStyle = "rgba(123, 224, 195, 0.72)";
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(
        0,
        0,
        27 * growthScale,
        -Math.PI / 2,
        -Math.PI / 2 + TAU * cooldownProgress,
      );
      ctx.stroke();
    } else {
      ctx.globalAlpha = 0.6 + Math.sin(time * 5) * 0.2;
      ctx.strokeStyle = COLORS.mint;
      ctx.beginPath();
      ctx.arc(0, 0, 29 * growthScale, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();

    if (player.activeAbility?.type === "shield") {
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.strokeStyle = `rgba(123, 224, 195, ${0.5 + Math.sin(time * 5) * 0.16})`;
      ctx.fillStyle = "rgba(123, 224, 195, 0.055)";
      ctx.lineWidth = 3;
      ctx.shadowColor = COLORS.mint;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(
        0,
        0,
        34 + growthScale * 7 + Math.sin(time * 4) * 1.5,
        0,
        TAU,
      );
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (player.activeAbility?.type === "magnet") {
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.strokeStyle = "rgba(255, 229, 107, 0.3)";
      ctx.setLineDash([5, 8]);
      ctx.lineDashOffset = -time * 24;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 42 + growthScale * 6, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    if (player.spawnShieldTimer > 0) {
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.strokeStyle = `rgba(255, 241, 210, ${0.4 + Math.sin(time * 9) * 0.22})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, (player.radius + 13) * growthScale, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    for (const ghost of game.ghosts) {
      drawFoxAt(
        ghost.x,
        ghost.y,
        ghost.facing,
        ghost.tailPhase,
        (ghost.life / ghost.maxLife) * 0.2,
        true,
      );
    }

    const deathScale =
      game.mode === "dying" ? Math.max(0.65, 1 - game.deathTimer * 0.55) : 1;
    const stealthAlpha =
      player.stealthTimer > 0 ? 0.26 + Math.sin(time * 22) * 0.08 : 1;
    const cast = player.casting?.caster === player ? player.casting : null;
    const castProgress = cast ? clamp(cast.elapsed / cast.duration, 0, 1) : 0;
    const castPulse = Math.sin(castProgress * Math.PI);
    let castScaleX = 1;
    let castScaleY = 1;
    let castLift = 0;
    let castTurn = 0;
    if (cast?.skill === "stealth") {
      castScaleX = 1 + castPulse * 0.08;
      castScaleY = 1 - castPulse * 0.13;
      castTurn = Math.sin(castProgress * TAU) * 0.38;
    } else if (cast?.skill === "shockwave") {
      castScaleX = 1 + castPulse * 0.12;
      castScaleY = 1 + castPulse * 0.08;
      castLift = -castPulse * 8;
    } else if (cast?.skill === "ability") {
      castScaleY = 1 + castPulse * 0.1;
      castLift = -Math.abs(Math.sin(castProgress * Math.PI * 2)) * 4;
    }
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.scale(
      deathScale * castScaleX * growthScale,
      deathScale * castScaleY * growthScale,
    );
    ctx.translate(-player.x, -player.y);
    drawFoxAt(
      player.x,
      player.y + castLift,
      player.facing + castTurn,
      player.tailPhase,
      stealthAlpha,
      player.dashTimer > 0,
      player.color,
      player.scarfColor,
    );
    ctx.restore();

    if (player.combo > 1) {
      ctx.save();
      ctx.fillStyle = COLORS.gold;
      ctx.shadowColor = COLORS.gold;
      ctx.shadowBlur = 12;
      ctx.font = "800 14px 'Segoe UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`×${player.combo}`, player.x, player.y - 27);
      ctx.restore();
    }
  }

  function drawEffects() {
    for (const ring of game.shockwaveRings) {
      const progress = ring.life / ring.maxLife;
      ctx.save();
      ctx.globalAlpha = clamp(progress, 0, 1);
      ctx.strokeStyle = COLORS.coral;
      ctx.lineWidth = 5 * progress + 1;
      ctx.shadowColor = COLORS.coral;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = COLORS.cream;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, Math.max(0, ring.radius - 12), 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    for (const particle of game.particles) {
      const alpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * alpha, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    for (const text of game.texts) {
      const progress = text.life / text.maxLife;
      ctx.save();
      ctx.globalAlpha = clamp(progress * 1.4, 0, 1);
      ctx.fillStyle = text.color;
      ctx.font = "800 18px 'Segoe UI', 'Microsoft YaHei UI', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(text.text, text.x, text.y);
      ctx.restore();
    }
  }

  function drawWorldView(time, camera, player, viewportX, viewportY, viewportWidth, viewportHeight) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(viewportX, viewportY, viewportWidth, viewportHeight);
    ctx.clip();
    drawScreenBackground(
      time,
      camera,
      viewportX,
      viewportY,
      viewportWidth,
      viewportHeight,
    );

    ctx.save();
    ctx.translate(viewportX, viewportY);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);
    drawWorldBackdrop(time);
    for (const planet of game.planets) drawPlanet(planet, time);
    for (const asteroid of game.asteroids) drawAsteroid(asteroid, time);
    for (const star of game.stars) drawStar(star, time);
    for (const item of game.items) drawAbilityItem(item, time);
    for (const hazard of game.hazards) drawHazard(hazard, time);
    for (const bullet of game.bullets) drawBullet(bullet, time);
    for (const bot of game.bots) drawBot(bot, time);
    for (const playable of getPlayablePlayers()) drawPlayer(time, playable);
    drawEffects();
    ctx.restore();

    drawDangerVignette(
      player,
      viewportX,
      viewportY,
      viewportWidth,
      viewportHeight,
      time,
    );

    ctx.fillStyle = "rgba(255, 241, 210, 0.62)";
    ctx.font = "800 12px 'Segoe UI', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(
      player.isSecond ? "P2" : "P1",
      viewportX + 18,
      viewportY + viewportHeight - 18,
    );
    ctx.restore();
  }

  function draw(time) {
    const shakeStrength = reducedMotion ? 0 : game.shake * 18;
    const shakeX = Math.sin(time * 77) * shakeStrength;
    const shakeY = Math.cos(time * 91) * shakeStrength;
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.save();
    ctx.translate(shakeX, shakeY);
    if (game.splitScreen && game.player2) {
      const halfWidth = VIEW_WIDTH / 2;
      drawWorldView(
        time,
        game.camera,
        game.player,
        0,
        0,
        halfWidth,
        VIEW_HEIGHT,
      );
      drawWorldView(
        time,
        game.camera2,
        game.player2,
        halfWidth,
        0,
        halfWidth,
        VIEW_HEIGHT,
      );
      ctx.strokeStyle = "rgba(255, 241, 210, 0.28)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(halfWidth, 0);
      ctx.lineTo(halfWidth, VIEW_HEIGHT);
      ctx.stroke();
    } else {
      drawWorldView(
        time,
        game.camera,
        game.player,
        0,
        0,
        VIEW_WIDTH,
        VIEW_HEIGHT,
      );
    }

    if (game.mode === "dying") {
      const fade = clamp(game.deathTimer / 0.52, 0, 0.55);
      ctx.fillStyle = `rgba(4, 16, 22, ${fade})`;
      ctx.fillRect(-40, -40, VIEW_WIDTH + 80, VIEW_HEIGHT + 80);
    }
    ctx.restore();
    drawMinimap(time);
  }

  function frame(timestamp) {
    const rawDelta = (timestamp - game.lastTimestamp) / 1000;
    const dt = Math.min(0.033, Math.max(0, rawDelta));
    game.lastTimestamp = timestamp;
    update(dt);
    draw(timestamp / 1000);
    requestAnimationFrame(frame);
  }

  startButton.addEventListener("click", () => {
    void requestGameFullscreen();
    startGame(false);
  });
  splitStartButton.addEventListener("click", () => {
    void requestGameFullscreen();
    joinSplitLobby(1);
  });
  restartButton.addEventListener("click", () => {
    void requestGameFullscreen();
    startGame(game.splitScreen);
  });
  resumeButton.addEventListener("click", resumeGame);
  pauseButton.addEventListener("click", () => {
    audio.unlock();
    togglePause();
  });

  window.addEventListener(
    "pointerdown",
    () => {
      audio.unlock();
    },
    { once: true },
  );
  window.addEventListener(
    "keydown",
    () => {
      audio.unlock();
    },
    { once: true },
  );

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && game.mode === "playing") pauseGame();
  });

  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change", (event) => {
    reducedMotion = event.matches;
  });

  if (coarsePointer) {
    document.body.classList.add("touch-mode");
    touchControls.setAttribute("aria-hidden", "false");
  }

  window.addEventListener("resize", resizeCanvas);
  document.addEventListener("fullscreenchange", () => {
    requestAnimationFrame(resizeCanvas);
  });
  resizeCanvas();
  resetRound();
  updateConnection({ connected: false, id: "" });
  requestAnimationFrame(frame);

  const devHooks = import.meta.env.DEV
    ? {
        setScoreForTest(value) {
          const next = Math.max(0, Math.round(Number(value) || 0));
          for (const player of getPlayablePlayers()) setScore(player, next);
        },
        setScoreForPlayerForTest(playerNumber, value) {
          const player =
            playerNumber === 2 && game.player2 ? game.player2 : game.player;
          setScore(player, Math.max(0, Math.round(Number(value) || 0)));
        },
        grantAbilityForTest(type, playerNumber = 1) {
          if (!Object.hasOwn(ABILITY_TYPES, type)) return false;
          const player = playerNumber === 2 ? game.player2 : game.player;
          if (!player) return false;
          player.ability = type;
          updateSkillDock(true);
          return true;
        },
        setInvincibleForTest(value) {
          game.testInvincible = Boolean(value);
        },
        triggerGameOverForTest() {
          if (game.mode === "playing") endGame();
        },
        setPlayerRadiusForTest(value, playerNumber = 1) {
          const player = playerNumber === 2 ? game.player2 : game.player;
          if (!player) return false;
          player.radius = Math.max(
            PLAYER_BASE_RADIUS,
            Number(value) || PLAYER_BASE_RADIUS,
          );
          updateSizeUi();
          return true;
        },
        placeStarAtBotForTest(botId = 0) {
          const bot = game.bots.find(
            (candidate) =>
              candidate.id === botId && candidate.respawnTimer <= 0,
          );
          const star = game.stars[0];
          if (!bot || !star) return null;
          star.x = bot.x;
          star.y = bot.y;
          return {
            botId: bot.id,
            before: bot.radius,
          };
        },
        setBotRadiusForTest(botId, value) {
          const bot = game.bots.find((candidate) => candidate.id === botId);
          if (!bot) return false;
          bot.radius = Math.max(1, Number(value) || 1);
          return true;
        },
        placePlayerNearBotForTest(botId, distance = 280) {
          const bot = game.bots.find((candidate) => candidate.id === botId);
          if (!bot || !game.player) return false;
          bot.spawnShieldTimer = 0;
          bot.stunTimer = 0;
          bot.x = game.player.x - distance;
          bot.y = game.player.y;
          return true;
        },
        moveClosestBotToPlayerForTest() {
          const bot = game.bots.find(
            (candidate) =>
              candidate.respawnTimer <= 0 && candidate.spawnShieldTimer <= 0,
          );
          if (!bot) return false;
          bot.radius = Math.min(bot.radius, game.player.radius / 1.35);
          bot.x = game.player.x + game.player.radius * 0.35;
          bot.y = game.player.y;
          bot.spawnShieldTimer = 0;
          return true;
        },
        respawnPlayerForTest(playerNumber) {
          const player = playerNumber === 2 ? game.player2 : game.player;
          if (!player) return false;
          beginPlayerRespawn(player);
          return true;
        },
        setElapsedForTest(seconds) {
          game.elapsed = Math.max(0, Number(seconds) || 0);
          game.difficulty = 1 + game.elapsed / 22;
        },
        setCameraManualScaleForTest(playerNumber, scale) {
          const camera = playerNumber === 2 ? game.camera2 : game.camera;
          camera.manualScale = clamp(Number(scale) || 1, 0.11, 1.35);
        },
        prepareBlasterShotForTest(playerNumber = 1) {
          const player = playerNumber === 2 ? game.player2 : game.player;
          const hazard = game.hazards[0];
          if (!player || !hazard) return false;
          player.facing = 0;
          hazard.x = player.x + 90;
          hazard.y = player.y;
          hazard.stunTimer = 2;
          return true;
        },
      }
    : {};

  window.addEventListener("mikuo:toggle-sound", () => {
    audio.muted = !audio.muted;
    showToast(audio.muted ? "声音已关闭" : "声音已打开", 900);
  });
  window.addEventListener("mikuo:vibration-test", () => input.rumble(160, 0.32, 0.5));
  window.addEventListener("mikuo:pause-request", () => {
    if (game.mode === "playing") pauseGame();
  });
  window.addEventListener("mikuo:resume-request", () => {
    if (game.mode === "paused") resumeGame();
  });
  window.__foxGame = Object.freeze({
    getState: () => ({
      mode: game.mode,
      splitScreen: game.splitScreen,
      lobbySelected: game.lobbySelected,
      lobbyWaiting: game.lobbyWaiting,
      score: game.player?.score || 0,
      best: game.best,
      combo: game.player?.combo || 1,
      difficulty: Number(game.difficulty.toFixed(2)),
      world: {
        width: WORLD_WIDTH,
        height: WORLD_HEIGHT,
      },
      camera: {
        x: Number(game.camera.x.toFixed(2)),
        y: Number(game.camera.y.toFixed(2)),
        zoom: Number(game.camera.zoom.toFixed(3)),
        manualScale: Number(game.camera.manualScale.toFixed(3)),
      },
      camera2: {
        x: Number(game.camera2.x.toFixed(2)),
        y: Number(game.camera2.y.toFixed(2)),
        zoom: Number(game.camera2.zoom.toFixed(3)),
        manualScale: Number(game.camera2.manualScale.toFixed(3)),
      },
      planets: game.planets.length,
      asteroids: game.asteroids.length,
      nebulas: game.nebulas.length,
      bots: game.bots.filter((bot) => bot.respawnTimer <= 0).length,
      stunnedBots: game.bots.filter((bot) => bot.stunTimer > 0).length,
      stunnedHazards: game.hazards.filter((hazard) => hazard.stunTimer > 0).length,
      botSizes: game.bots
        .filter((bot) => bot.respawnTimer <= 0)
        .map((bot) => Number(bot.radius.toFixed(2))),
      botPositions: game.bots
        .filter((bot) => bot.respawnTimer <= 0)
        .map((bot) => ({
          x: Number(bot.x.toFixed(1)),
          y: Number(bot.y.toFixed(1)),
        })),
      botStates: game.bots
        .filter((bot) => bot.respawnTimer <= 0)
        .map((bot) => ({
          id: bot.id,
          radius: Number(bot.radius.toFixed(2)),
          baseRadius: Number((bot.baseRadius || bot.radius).toFixed(2)),
          starsEaten: bot.starsEaten || 0,
          targetMode: bot.targetMode,
          aggression: Number((bot.aggression || 0).toFixed(2)),
        })),
      stars: game.stars.length,
      items: game.items.length,
      bullets: game.bullets.length,
      hazards: game.hazards.length,
      ability: game.player?.ability || null,
      activeAbility: game.player?.activeAbility?.type || null,
      casting: game.player?.casting
        ? {
            skill: game.player.casting.skill,
            elapsed: Number(game.player.casting.elapsed.toFixed(3)),
            duration: game.player.casting.duration,
          }
        : null,
      shockwaveRings: game.shockwaveRings.length,
      lastSound: audio.lastEvent,
      accelerate: Number((input.current.accelerate || 0).toFixed(3)),
      skillCooldowns: {
        stealth: Number((game.player?.skillCooldowns.stealth || 0).toFixed(3)),
        shockwave: Number(
          (game.player?.skillCooldowns.shockwave || 0).toFixed(3),
        ),
      },
      player: game.player
        ? {
            x: Number(game.player.x.toFixed(2)),
            y: Number(game.player.y.toFixed(2)),
            dashCooldown: Number(game.player.dashCooldown.toFixed(3)),
            stealthTimer: Number(game.player.stealthTimer.toFixed(3)),
            speed: Number(
              Math.hypot(game.player.vx, game.player.vy).toFixed(2),
            ),
            radius: Number(game.player.radius.toFixed(2)),
            visualScale: Number(
              Math.max(1, game.player.radius / PLAYER_BASE_RADIUS).toFixed(2),
            ),
            spawnShieldTimer: Number(
              game.player.spawnShieldTimer.toFixed(3),
            ),
            respawnTimer: Number(game.player.respawnTimer.toFixed(3)),
            score: game.player.score,
            combo: game.player.combo,
            ability: game.player.ability,
            activeAbility: game.player.activeAbility?.type || null,
            casting: game.player.casting?.skill || null,
            skillCooldowns: {
              stealth: Number(game.player.skillCooldowns.stealth.toFixed(3)),
              shockwave: Number(
                game.player.skillCooldowns.shockwave.toFixed(3),
              ),
            },
          }
        : null,
      player2: game.player2
        ? {
            x: Number(game.player2.x.toFixed(2)),
            y: Number(game.player2.y.toFixed(2)),
            speed: Number(
              Math.hypot(game.player2.vx, game.player2.vy).toFixed(2),
            ),
            radius: Number(game.player2.radius.toFixed(2)),
            visualScale: Number(
              Math.max(1, game.player2.radius / PLAYER_BASE_RADIUS).toFixed(2),
            ),
            spawnShieldTimer: Number(
              game.player2.spawnShieldTimer.toFixed(3),
            ),
            respawnTimer: Number(game.player2.respawnTimer.toFixed(3)),
            score: game.player2.score,
            combo: game.player2.combo,
            dashCooldown: Number(game.player2.dashCooldown.toFixed(3)),
            stealthTimer: Number(game.player2.stealthTimer.toFixed(3)),
            ability: game.player2.ability,
            activeAbility: game.player2.activeAbility?.type || null,
            casting: game.player2.casting?.skill || null,
            skillCooldowns: {
              stealth: Number(game.player2.skillCooldowns.stealth.toFixed(3)),
              shockwave: Number(
                game.player2.skillCooldowns.shockwave.toFixed(3),
              ),
            },
          }
        : null,
    }),
    ...devHooks,
  });
})();







