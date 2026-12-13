import { LocalVoicePack } from "/src/shared/voice-pack.js";
import { LocalLoopMusic } from "/src/shared/background-music.js";
import { PULSE_MAZE_VOICE_LINES } from "/src/games/pulse-maze/voice-lines.js";

(() => {
  "use strict";

  const VIEW_WIDTH = 960;
  const VIEW_HEIGHT = 620;
  const TAU = Math.PI * 2;
  const STEP_DURATION = 145;
  const STORAGE_KEY = "pulse-maze-best";
  const CAMERA_CONTROL_WALL_THRESHOLD = 300;
  const PURE_DEFAULT_CAMERA_SCALE = 0.82;
  const MAZE_TYPES = Object.freeze([
    { id: "grid", name: "方格宫格", spoken: "方格宫格迷宫" },
    { id: "braid", name: "岔路花园", spoken: "带岔路的迷宫" },
    { id: "rings", name: "环形回廊", spoken: "环形回廊迷宫" },
  ]);
  const DIRECTIONS = Object.freeze([
    { name: "up", x: 0, y: -1 },
    { name: "right", x: 1, y: 0 },
    { name: "down", x: 0, y: 1 },
    { name: "left", x: -1, y: 0 },
  ]);
  const COLORS = Object.freeze({
    ink: "#173c34",
    forest: "#102d2a",
    forestSoft: "#173c36",
    moss: "#527b68",
    mossLight: "#6f9476",
    mossDark: "#385f52",
    floor: "#153b34",
    floorLight: "#1d4a40",
    cream: "#ffe6a0",
    gold: "#ffd76d",
    mint: "#7be2c2",
    coral: "#ee6a5b",
    coralDeep: "#a7433c",
    paper: "#fff7e6",
  });

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const root = document.getElementById("pulseMazeGame");
  const scoreValue = document.getElementById("scoreValue");
  const stageValue = document.getElementById("stageValue");
  const seedValue = document.getElementById("seedValue");
  const goalLabel = document.getElementById("goalLabel");
  const seedDots = [...document.querySelectorAll("#seedDots i")];
  const goalCard = document.getElementById("goalCard");
  const mazeTypeCard = document.getElementById("mazeTypeCard");
  const mazeTypeText = document.getElementById("mazeTypeText");
  const padState = document.getElementById("padState");
  const padStateText = document.getElementById("padStateText");
  const soundButton = document.getElementById("soundButton");
  const fullscreenButton = document.getElementById("fullscreenButton");
  const fullscreenRoot = document.querySelector(".game-page");
  const pauseButton = document.getElementById("pauseButton");
  const startOverlay = document.getElementById("startOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const startButton = document.getElementById("startButton");
  const startButtonLabel = document.getElementById("startButtonLabel");
  const resumeButton = document.getElementById("resumeButton");
  const restartButton = document.getElementById("restartButton");
  const startBest = document.getElementById("startBest");
  const bestScore = document.getElementById("bestScore");
  const finalScore = document.getElementById("finalScore");
  const finalSeeds = document.getElementById("finalSeeds");
  const finalStage = document.getElementById("finalStage");
  const toast = document.getElementById("toast");
  const screenReaderStatus = document.getElementById("screenReaderStatus");
  const joystick = document.getElementById("joystick");
  const joystickKnob = document.getElementById("joystickKnob");
  const modeTitle = document.getElementById("modeTitle");
  const modeIntro = document.getElementById("modeIntro");
  const goalHelp = document.getElementById("goalHelp");
  const dangerHelp = document.getElementById("dangerHelp");
  const modeOptions = [...document.querySelectorAll("[data-mode]")];

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const cellKey = (x, y) => `${x},${y}`;
  const isReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarsePointer =
    window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(max-width: 760px)").matches;

  function readBest() {
    try {
      return Math.max(0, Number.parseInt(localStorage.getItem(STORAGE_KEY) || "0", 10) || 0);
    } catch {
      return 0;
    }
  }

  function writeBest(value) {
    try {
      localStorage.setItem(STORAGE_KEY, String(value));
    } catch {
      // The game remains playable when storage is unavailable.
    }
  }

  function mulberry32(seed) {
    let value = seed >>> 0;
    return () => {
      value += 0x6d2b79f5;
      let result = value;
      result = Math.imul(result ^ (result >>> 15), result | 1);
      result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
      return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffled(list, random) {
    const copy = [...list];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const target = Math.floor(random() * (index + 1));
      [copy[index], copy[target]] = [copy[target], copy[index]];
    }
    return copy;
  }

  class AudioEngine {
    constructor() {
      this.context = null;
      this.muted = false;
      this.lastSound = "";
    }

    unlock() {
      if (this.muted) return this.context;
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      if (!this.context) this.context = new AudioContextClass();
      if (this.context.state === "suspended") this.context.resume().catch(() => {});
      return this.context;
    }

    tone(frequency, duration, options = {}) {
      if (!this.context || this.muted) return;
      const {
        volume = 0.03,
        type = "sine",
        delay = 0,
        endFrequency = frequency,
      } = options;
      const start = this.context.currentTime + delay;
      const oscillator = this.context.createOscillator();
      const gain = this.context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(30, endFrequency),
        start + duration,
      );
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(this.context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.025);
    }

    step() {
      this.lastSound = "step";
      this.tone(250, 0.055, { type: "sine", volume: 0.008, endFrequency: 300 });
    }

    bump() {
      this.lastSound = "bump";
      this.tone(105, 0.07, { type: "sine", volume: 0.012, endFrequency: 82 });
    }

    seed() {
      this.lastSound = "seed";
      this.tone(560, 0.12, { type: "triangle", volume: 0.028, endFrequency: 820 });
      this.tone(840, 0.16, {
        type: "sine",
        volume: 0.017,
        delay: 0.065,
        endFrequency: 1160,
      });
    }

    allSeeds() {
      this.lastSound = "all-seeds";
      [620, 780, 980].forEach((frequency, index) => {
        this.tone(frequency, 0.18, {
          type: "triangle",
          volume: 0.024,
          delay: index * 0.07,
          endFrequency: frequency * 1.18,
        });
      });
    }

    clear() {
      this.lastSound = "clear";
      [520, 660, 790, 990].forEach((frequency, index) => {
        this.tone(frequency, 0.22, {
          type: "triangle",
          volume: 0.025,
          delay: index * 0.08,
          endFrequency: frequency * 1.25,
        });
      });
    }

    caught() {
      this.lastSound = "caught";
      this.tone(260, 0.28, { type: "triangle", volume: 0.03, endFrequency: 130 });
      this.tone(125, 0.45, {
        type: "sine",
        volume: 0.025,
        delay: 0.12,
        endFrequency: 68,
      });
    }
  }

  class InputController {
    constructor() {
      this.keys = new Set();
      this.touchX = 0;
      this.touchY = 0;
      this.touchPointerId = null;
      this.current = {};
      this.previous = {};
      this.justPressed = {};
      this.padConnected = false;
      this.padIndex = null;
      this.padId = "";
      this.boundKeys = new Set([
        "ArrowUp",
        "ArrowRight",
        "ArrowDown",
        "ArrowLeft",
        "KeyW",
        "KeyD",
        "KeyS",
        "KeyA",
        "Space",
        "Enter", "KeyP",
        "KeyM",
        "KeyV",
        "Tab",
      ]);
      this.bindEvents();
    }

    bindEvents() {
      window.addEventListener(
        "keydown",
        (event) => {
          if (!this.boundKeys.has(event.code)) return;
          if (!event.metaKey && !event.ctrlKey && !event.altKey) event.preventDefault();
          this.keys.add(event.code);
        },
        { passive: false },
      );

      window.addEventListener("keyup", (event) => {
        if (!this.boundKeys.has(event.code)) return;
        if (!event.metaKey && !event.ctrlKey && !event.altKey) event.preventDefault();
        this.keys.delete(event.code);
      });

      window.addEventListener("gamepadconnected", (event) => {
        this.padIndex = event.gamepad.index;
        this.padId = event.gamepad.id;
        this.padConnected = true;
        this.updatePadLabel();
        this.rumble(70, 0.1, 0.28);
      });

      window.addEventListener("gamepaddisconnected", () => {
        this.padIndex = null;
        this.padId = "";
        this.padConnected = false;
        this.updatePadLabel();
      });

      joystick.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        this.touchPointerId = event.pointerId;
        joystick.setPointerCapture(event.pointerId);
        this.updateTouchStick(event);
      });
      joystick.addEventListener("pointermove", (event) => {
        if (event.pointerId !== this.touchPointerId) return;
        event.preventDefault();
        this.updateTouchStick(event);
      });
      const releaseStick = (event) => {
        if (this.touchPointerId !== null && event.pointerId !== this.touchPointerId) return;
        this.touchPointerId = null;
        this.touchX = 0;
        this.touchY = 0;
        joystickKnob.style.transform = "translate(-50%, -50%)";
      };
      joystick.addEventListener("pointerup", releaseStick);
      joystick.addEventListener("pointercancel", releaseStick);
      joystick.addEventListener("lostpointercapture", releaseStick);
    }

    updateTouchStick(event) {
      const rect = joystick.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const maxRadius = rect.width * 0.31;
      let dx = event.clientX - centerX;
      let dy = event.clientY - centerY;
      const distance = Math.hypot(dx, dy);
      if (distance > maxRadius) {
        dx = (dx / distance) * maxRadius;
        dy = (dy / distance) * maxRadius;
      }
      this.touchX = dx / maxRadius;
      this.touchY = dy / maxRadius;
      joystickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    }

    updatePadLabel() {
      padState.classList.toggle("is-connected", this.padConnected);
      if (this.padConnected) {
        padStateText.textContent = this.padId.toLowerCase().includes("xbox")
          ? "Xbox 手柄已连接"
          : "手柄已连接";
      } else {
        padStateText.textContent = "键盘 / 触屏";
      }
    }

    getActiveGamepad() {
      if (typeof navigator.getGamepads !== "function") return null;
      let pads;
      try {
        pads = navigator.getGamepads();
      } catch {
        return null;
      }
      if (!pads) return null;
      let pad = this.padIndex !== null ? pads[this.padIndex] : null;
      if (!pad) pad = Array.from(pads).find((candidate) => candidate?.connected) || null;
      if (pad && !this.padConnected) {
        this.padConnected = true;
        this.padIndex = pad.index;
        this.padId = pad.id;
        this.updatePadLabel();
      } else if (!pad && this.padConnected) {
        this.padConnected = false;
        this.padIndex = null;
        this.padId = "";
        this.updatePadLabel();
      }
      return pad;
    }

    readPad() {
      const empty = {
        x: 0,
        y: 0,
        cameraX: 0,
        cameraY: 0,
        zoomAxis: 0,
        mapOverview: false,
        resetView: false,
        confirm: false,
        pause: false,
        connected: false,
      };
      const pad = this.getActiveGamepad();
      if (!pad) return empty;
      const pressed = (index) => Boolean(pad.buttons?.[index]?.pressed);
      const deadZone = 0.23;
      const axisX = Math.abs(pad.axes?.[0] || 0) > deadZone ? pad.axes[0] : 0;
      const axisY = Math.abs(pad.axes?.[1] || 0) > deadZone ? pad.axes[1] : 0;
      const cameraX = Math.abs(pad.axes?.[2] || 0) > deadZone ? pad.axes[2] : 0;
      const cameraY = Math.abs(pad.axes?.[3] || 0) > deadZone ? pad.axes[3] : 0;
      const leftTrigger = Number(pad.buttons?.[6]?.value || 0);
      const rightTrigger = Number(pad.buttons?.[7]?.value || 0);
      return {
        x: clamp(axisX + (pressed(15) ? 1 : 0) - (pressed(14) ? 1 : 0), -1, 1),
        y: clamp(axisY + (pressed(13) ? 1 : 0) - (pressed(12) ? 1 : 0), -1, 1),
        cameraX,
        cameraY,
        zoomAxis: clamp(rightTrigger - leftTrigger, -1, 1),
        mapOverview: pressed(5),
        resetView: pressed(4),
        confirm: pressed(0),
        pause: pressed(9),
        connected: true,
      };
    }

    sample() {
      const keyboardX =
        (this.keys.has("ArrowRight") || this.keys.has("KeyD") ? 1 : 0) -
        (this.keys.has("ArrowLeft") || this.keys.has("KeyA") ? 1 : 0);
      const keyboardY =
        (this.keys.has("ArrowDown") || this.keys.has("KeyS") ? 1 : 0) -
        (this.keys.has("ArrowUp") || this.keys.has("KeyW") ? 1 : 0);
      const pad = this.readPad();
      const x = clamp(keyboardX + pad.x + this.touchX, -1, 1);
      const y = clamp(keyboardY + pad.y + this.touchY, -1, 1);
      const next = {
        x: Math.abs(x) >= 0.2 ? x : 0,
        y: Math.abs(y) >= 0.2 ? y : 0,
        cameraX: pad.cameraX,
        cameraY: pad.cameraY,
        zoomAxis: pad.zoomAxis,
        mapOverview:
          pad.mapOverview || this.keys.has("KeyM") || this.keys.has("Tab"),
        resetView: pad.resetView || this.keys.has("KeyV"),
        confirm: this.keys.has("Space") || this.keys.has("Enter") || pad.confirm,
        pause:
          this.keys.has("KeyP") || pad.pause,
        connected: pad.connected,
      };

      for (const key of Object.keys(next)) {
        this.justPressed[key] = Boolean(next[key]) && !this.previous[key];
      }
      this.current = next;
      this.previous = { ...next };
      return next;
    }

    rumble(duration = 100, strong = 0.2, weak = 0.38) {
      const pad = this.getActiveGamepad();
      const actuator = pad?.vibrationActuator;
      if (!actuator || typeof actuator.playEffect !== "function") {
        return { supported: false, effect: null, result: "unsupported", error: null };
      }
      try {
        const result = actuator.playEffect("dual-rumble", {
          startDelay: 0,
          duration,
          strongMagnitude: strong,
          weakMagnitude: weak,
        });
        if (result?.catch) result.catch(() => {});
        return {
          supported: true,
          effect: "dual-rumble",
          result: typeof result === "string" ? result : "requested",
          error: null,
        };
      } catch (error) {
        return {
          supported: true,
          effect: "dual-rumble",
          result: "error",
          error: error?.message || String(error),
        };
      }
    }
  }

  const audio = new AudioEngine();
  const input = new InputController();
  const voicePack = new LocalVoicePack();
  const backgroundMusic = new LocalLoopMusic(
    "/audio/music/pulse-maze/pulse-maze-loop.wav",
    0.14,
  );

  const game = {
    mode: "title",
    playMode: "pursuit",
    score: 0,
    best: readBest(),
    stage: 1,
    sound: true,
    seeds: 0,
    seedPositions: [],
    collectedSeeds: new Set(),
    exit: { x: 1, y: 1 },
    grid: [],
    baseGrid: [],
    width: 0,
    height: 0,
    deadEnds: 0,
    branchCount: 0,
    uniquePath: false,
    wallBlocks: 0,
    mazeType: MAZE_TYPES[0],
    player: {
      x: 1,
      y: 1,
      visualX: 1,
      visualY: 1,
      move: null,
    },
    shadow: {
      x: 1,
      y: 1,
      visualX: 1,
      visualY: 1,
      move: null,
      history: [],
    },
    visited: new Set(),
    particles: [],
    rings: [],
    shadowStep: 1050,
    shadowNextAt: 0,
    shadowWakeAt: 0,
    lastProximity: 9,
    proximityPulseAt: 0,
    shake: 0,
    caughtAt: 0,
    overlayShown: false,
    lastTimestamp: performance.now(),
    lastSound: "",
    vibration: {
      supported: false,
      effect: null,
      result: "idle",
      error: null,
    },
    testInvincible: false,
    seedNumber: 0,
    camera: {
      x: VIEW_WIDTH / 2,
      y: VIEW_HEIGHT / 2,
      scale: 1,
      preferredScale: 1,
      initialized: false,
      overview: false,
      adjustable: false,
      lastNoticeAt: 0,
      freeX: 0,
      freeY: 0,
    },
  };

  let selectedMode = "pursuit";
  let menuAxisHeld = false;
  let toastTimer = 0;
  let lastDangerToneAt = 0;
  let lastVoiceAt = 0;
  let wallCache = null;
  let wallCacheKey = "";
  let fullscreenRequested = false;
  const renderDprCap =
    (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
    (navigator.deviceMemory && navigator.deviceMemory <= 4)
      ? 1.25
      : 1.75;

  const decorativeSpores = Array.from({ length: 46 }, (_, index) => {
    const random = mulberry32(7300 + index * 41);
    return {
      x: 18 + random() * 924,
      y: 22 + random() * 576,
      radius: 0.8 + random() * 1.8,
      phase: random() * TAU,
      speed: 0.18 + random() * 0.22,
    };
  });

  function neighboringOpenCells(x, y, grid = game.grid) {
    return DIRECTIONS.filter((direction) => {
      const nx = x + direction.x;
      const ny = y + direction.y;
      return (
        nx >= 0 &&
        ny >= 0 &&
        nx < game.width &&
        ny < game.height &&
        grid[ny]?.[nx] === 0
      );
    });
  }

  function isOpen(x, y) {
    return x >= 0 && y >= 0 && x < game.width && y < game.height && game.grid[y]?.[x] === 0;
  }

  function shortestPath(startX, startY, targetX, targetY, grid = game.grid) {
    const queue = [{ x: startX, y: startY }];
    const seen = new Set([cellKey(startX, startY)]);
    const distances = new Map([[cellKey(startX, startY), 0]]);
    const parents = new Map();
    for (let head = 0; head < queue.length; head += 1) {
      const current = queue[head];
      if (current.x === targetX && current.y === targetY) break;
      for (const direction of DIRECTIONS) {
        const nx = current.x + direction.x;
        const ny = current.y + direction.y;
        const key = cellKey(nx, ny);
        if (seen.has(key)) continue;
        if (
          nx < 0 ||
          ny < 0 ||
          nx >= game.width ||
          ny >= game.height ||
          grid[ny]?.[nx] !== 0
        ) {
          continue;
        }
        seen.add(key);
        distances.set(key, (distances.get(cellKey(current.x, current.y)) || 0) + 1);
        parents.set(key, current);
        queue.push({ x: nx, y: ny });
      }
    }
    const targetKey = cellKey(targetX, targetY);
    if (!distances.has(targetKey)) return { distance: Infinity, distances, parents, first: null };
    if (startX === targetX && startY === targetY) {
      return { distance: 0, distances, parents, first: null };
    }
    let cursor = { x: targetX, y: targetY };
    while (true) {
      const parent = parents.get(cellKey(cursor.x, cursor.y));
      if (!parent) break;
      if (parent.x === startX && parent.y === startY) {
        return {
          distance: distances.get(targetKey),
          distances,
          parents,
          first: { x: cursor.x, y: cursor.y },
        };
      }
      cursor = parent;
    }
    return { distance: distances.get(targetKey), distances, parents, first: null };
  }

  function carveClassicMaze(grid, width, height, random) {
    const stack = [{ x: 1, y: 1 }];
    grid[1][1] = 0;
    while (stack.length) {
      const current = stack[stack.length - 1];
      const options = shuffled(
        [
          { x: 2, y: 0 },
          { x: -2, y: 0 },
          { x: 0, y: 2 },
          { x: 0, y: -2 },
        ],
        random,
      ).filter((direction) => {
        const nx = current.x + direction.x;
        const ny = current.y + direction.y;
        return nx > 0 && ny > 0 && nx < width - 1 && ny < height - 1 && grid[ny][nx] === 1;
      });
      if (!options.length) {
        stack.pop();
        continue;
      }
      const direction = options[0];
      const nx = current.x + direction.x;
      const ny = current.y + direction.y;
      grid[current.y + direction.y / 2][current.x + direction.x / 2] = 0;
      grid[ny][nx] = 0;
      stack.push({ x: nx, y: ny });
    }
  }

  function braidMaze(grid, width, height, random, openings) {
    const internalWalls = [];
    for (let y = 1; y < height - 1; y += 1) {
      for (let x = 1; x < width - 1; x += 1) {
        if (grid[y][x] !== 1) continue;
        const horizontal = grid[y][x - 1] === 0 && grid[y][x + 1] === 0;
        const vertical = grid[y - 1]?.[x] === 0 && grid[y + 1]?.[x] === 0;
        if (horizontal || vertical) internalWalls.push({ x, y });
      }
    }
    for (const wall of shuffled(internalWalls, random).slice(0, openings)) {
      grid[wall.y][wall.x] = 0;
    }
  }

  function removeDeadEnds(grid, width, height, random) {
    for (let pass = 0; pass < width * height; pass += 1) {
      const deadEnds = [];
      for (let y = 1; y < height - 1; y += 1) {
        for (let x = 1; x < width - 1; x += 1) {
          if (grid[y][x] !== 0) continue;
          const degree = DIRECTIONS.filter(
            (direction) => grid[y + direction.y]?.[x + direction.x] === 0,
          ).length;
          if (degree < 2) deadEnds.push({ x, y });
        }
      }
      if (!deadEnds.length) return 0;

      let opened = 0;
      for (const deadEnd of deadEnds) {
        const options = shuffled(DIRECTIONS, random).filter((direction) => {
          const wallX = deadEnd.x + direction.x;
          const wallY = deadEnd.y + direction.y;
          const beyondX = deadEnd.x + direction.x * 2;
          const beyondY = deadEnd.y + direction.y * 2;
          return (
            wallX > 0 &&
            wallY > 0 &&
            wallX < width - 1 &&
            wallY < height - 1 &&
            grid[wallY]?.[wallX] === 1 &&
            grid[beyondY]?.[beyondX] === 0
          );
        });
        if (options.length) {
          grid[deadEnd.y + options[0].y][deadEnd.x + options[0].x] = 0;
          opened += 1;
        }
      }
      if (!opened) break;
    }
    return countDeadEnds(grid, width, height);
  }

  function countDeadEnds(grid, width, height) {
    let deadEnds = 0;
    for (let y = 1; y < height - 1; y += 1) {
      for (let x = 1; x < width - 1; x += 1) {
        if (grid[y][x] !== 0) continue;
        const degree = DIRECTIONS.filter(
          (direction) => grid[y + direction.y]?.[x + direction.x] === 0,
        ).length;
        if (degree < 2) deadEnds += 1;
      }
    }
    return deadEnds;
  }

  function carveRingMaze(grid, width, height, random) {
    const maxInset = Math.min(width, height) - 1;
    const ringInsets = [];
    for (let inset = 1; inset < maxInset; inset += 2) {
      const right = width - 1 - inset;
      const bottom = height - 1 - inset;
      if (right <= inset || bottom <= inset) break;
      ringInsets.push(inset);
      for (let x = inset; x <= right; x += 1) {
        grid[inset][x] = 0;
        grid[bottom][x] = 0;
      }
      for (let y = inset; y <= bottom; y += 1) {
        grid[y][inset] = 0;
        grid[y][right] = 0;
      }
    }

    for (let index = 0; index < ringInsets.length - 1; index += 1) {
      const inset = ringInsets[index];
      const right = width - 1 - inset;
      const bottom = height - 1 - inset;
      const side = Math.floor(random() * 4);
      if (side === 0) {
        grid[inset + 1][inset + 1 + Math.floor(random() * Math.max(1, right - inset - 1))] = 0;
      } else if (side === 1) {
        grid[bottom - 1][inset + 1 + Math.floor(random() * Math.max(1, right - inset - 1))] = 0;
      } else if (side === 2) {
        grid[inset + 1 + Math.floor(random() * Math.max(1, bottom - inset - 1))][inset + 1] = 0;
      } else {
        grid[inset + 1 + Math.floor(random() * Math.max(1, bottom - inset - 1))][right - 1] = 0;
      }
    }

    const centerX = Math.floor(width / 2);
    const centerY = Math.floor(height / 2);
    grid[centerY][centerX] = 0;
    const innerInset = ringInsets[ringInsets.length - 1] || 1;
    for (let x = centerX; x <= width - 1 - innerInset; x += 1) {
      grid[centerY][x] = 0;
    }
    for (let y = centerY; y <= height - 1 - innerInset; y += 1) {
      grid[y][centerX] = 0;
    }
  }

  function carveUniqueRingMaze(grid, width, height, random) {
    const maxInset = Math.min(width, height) - 1;
    const ringInsets = [];
    const ringConnections = new Map();
    for (let inset = 1; inset < maxInset; inset += 2) {
      const right = width - 1 - inset;
      const bottom = height - 1 - inset;
      if (right <= inset || bottom <= inset) break;
      ringInsets.push(inset);
      ringConnections.set(inset, []);
      for (let x = inset; x <= right; x += 1) {
        grid[inset][x] = 0;
        grid[bottom][x] = 0;
      }
      for (let y = inset; y <= bottom; y += 1) {
        grid[y][inset] = 0;
        grid[y][right] = 0;
      }
    }

    const rememberConnection = (inset, point) => {
      ringConnections.get(inset)?.push(cellKey(point.x, point.y));
    };

    for (let index = 0; index < ringInsets.length - 1; index += 1) {
      const inset = ringInsets[index];
      const innerInset = ringInsets[index + 1];
      const right = width - 1 - inset;
      const bottom = height - 1 - inset;
      const side = Math.floor(random() * 4);
      let wall;
      let outerPoint;
      let innerPoint;
      if (side === 0) {
        const x = inset + 1 + Math.floor(random() * Math.max(1, right - inset - 1));
        wall = { x, y: inset + 1 };
        outerPoint = { x, y: inset };
        innerPoint = { x, y: innerInset };
      } else if (side === 1) {
        const x = inset + 1 + Math.floor(random() * Math.max(1, right - inset - 1));
        wall = { x, y: bottom - 1 };
        outerPoint = { x, y: bottom };
        innerPoint = { x, y: height - 1 - innerInset };
      } else if (side === 2) {
        const y = inset + 1 + Math.floor(random() * Math.max(1, bottom - inset - 1));
        wall = { x: inset + 1, y };
        outerPoint = { x: inset, y };
        innerPoint = { x: innerInset, y };
      } else {
        const y = inset + 1 + Math.floor(random() * Math.max(1, bottom - inset - 1));
        wall = { x: right - 1, y };
        outerPoint = { x: right, y };
        innerPoint = { x: width - 1 - innerInset, y };
      }
      grid[wall.y][wall.x] = 0;
      rememberConnection(inset, outerPoint);
      rememberConnection(innerInset, innerPoint);
    }

    const centerX = Math.floor(width / 2);
    const centerY = Math.floor(height / 2);
    const innerInset = ringInsets[ringInsets.length - 1] || 1;
    const centerConnection = { x: width - 1 - innerInset, y: centerY };
    for (let x = centerX; x <= centerConnection.x; x += 1) {
      grid[centerY][x] = 0;
    }
    rememberConnection(innerInset, centerConnection);

    for (const inset of ringInsets) {
      const right = width - 1 - inset;
      const bottom = height - 1 - inset;
      const protectedCells = new Set([
        cellKey(1, 1),
        ...(ringConnections.get(inset) || []),
      ]);
      const ringCells = [];
      for (let x = inset + 1; x < right; x += 1) {
        ringCells.push({ x, y: inset }, { x, y: bottom });
      }
      for (let y = inset + 1; y < bottom; y += 1) {
        ringCells.push({ x: inset, y }, { x: right, y });
      }
      const barrier = shuffled(ringCells, random).find(
        (cell) => !protectedCells.has(cellKey(cell.x, cell.y)),
      );
      if (barrier) grid[barrier.y][barrier.x] = 1;
    }
  }

  function measurePathTopology(grid, width, height) {
    let vertices = 0;
    let edges = 0;
    let deadEnds = 0;
    let branches = 0;
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (grid[y][x] !== 0) continue;
        vertices += 1;
        const degree = DIRECTIONS.filter(
          (direction) => grid[y + direction.y]?.[x + direction.x] === 0,
        ).length;
        if (degree === 1) deadEnds += 1;
        if (degree >= 3) branches += 1;
        if (grid[y][x + 1] === 0) edges += 1;
        if (grid[y + 1]?.[x] === 0) edges += 1;
      }
    }
    const queue = [{ x: 1, y: 1 }];
    const seen = new Set([cellKey(1, 1)]);
    for (let head = 0; head < queue.length; head += 1) {
      const current = queue[head];
      for (const direction of DIRECTIONS) {
        const nx = current.x + direction.x;
        const ny = current.y + direction.y;
        const key = cellKey(nx, ny);
        if (
          nx >= 0 &&
          ny >= 0 &&
          nx < width &&
          ny < height &&
          grid[ny]?.[nx] === 0 &&
          !seen.has(key)
        ) {
          seen.add(key);
          queue.push({ x: nx, y: ny });
        }
      }
    }
    return {
      vertices,
      edges,
      reachable: seen.size,
      deadEnds,
      branches,
      uniquePath: vertices > 0 && edges === vertices - 1 && seen.size === vertices,
    };
  }

  function connectMazeComponents(grid, width, height) {
    for (let pass = 0; pass < width * height; pass += 1) {
      const componentByCell = new Map();
      let componentCount = 0;
      for (let y = 1; y < height - 1; y += 1) {
        for (let x = 1; x < width - 1; x += 1) {
          if (grid[y][x] !== 0 || componentByCell.has(cellKey(x, y))) continue;
          const queue = [{ x, y }];
          componentByCell.set(cellKey(x, y), componentCount);
          for (let head = 0; head < queue.length; head += 1) {
            const current = queue[head];
            for (const direction of DIRECTIONS) {
              const nx = current.x + direction.x;
              const ny = current.y + direction.y;
              const key = cellKey(nx, ny);
              if (
                nx > 0 &&
                ny > 0 &&
                nx < width - 1 &&
                ny < height - 1 &&
                grid[ny]?.[nx] === 0 &&
                !componentByCell.has(key)
              ) {
                componentByCell.set(key, componentCount);
                queue.push({ x: nx, y: ny });
              }
            }
          }
          componentCount += 1;
        }
      }
      if (componentCount <= 1) return;

      let bridge = null;
      for (let y = 1; y < height - 1 && !bridge; y += 1) {
        for (let x = 1; x < width - 1 && !bridge; x += 1) {
          if (grid[y][x] !== 1) continue;
          const horizontal = [
            componentByCell.get(cellKey(x - 1, y)),
            componentByCell.get(cellKey(x + 1, y)),
          ];
          const vertical = [
            componentByCell.get(cellKey(x, y - 1)),
            componentByCell.get(cellKey(x, y + 1)),
          ];
          if (
            horizontal[0] !== undefined &&
            horizontal[1] !== undefined &&
            horizontal[0] !== horizontal[1]
          ) {
            bridge = { x, y };
          } else if (
            vertical[0] !== undefined &&
            vertical[1] !== undefined &&
            vertical[0] !== vertical[1]
          ) {
            bridge = { x, y };
          }
        }
      }
      if (!bridge) return;
      grid[bridge.y][bridge.x] = 0;
    }
  }

  function breakMazeCycles(grid, width, height, random) {
    for (let pass = 0; pass < width * height; pass += 1) {
      const topology = measurePathTopology(grid, width, height);
      if (topology.uniquePath) return true;

      const candidates = [];
      for (let y = 1; y < height - 1; y += 1) {
        for (let x = 1; x < width - 1; x += 1) {
          if (grid[y][x] === 0 && !(x === 1 && y === 1)) {
            candidates.push({ x, y });
          }
        }
      }

      let removed = false;
      for (const candidate of shuffled(candidates, random)) {
        grid[candidate.y][candidate.x] = 1;
        const afterRemoval = measurePathTopology(grid, width, height);
        if (afterRemoval.reachable === afterRemoval.vertices) {
          removed = true;
          break;
        }
        grid[candidate.y][candidate.x] = 0;
      }
      if (!removed) return false;
    }
    return false;
  }

  function createMaze(stage, seed = null) {
    const generatorSeed =
      seed ??
      ((Date.now() ^ (stage * 0x9e3779b1) ^ Math.floor(performance.now() * 1000)) >>> 0);
    const random = mulberry32(generatorSeed);
    const extra = Math.min(3, Math.floor((stage - 1) / 2));
    const pureMaze = game.playMode === "maze";
    const logicalColumns = pureMaze
      ? 15 + Math.min(3, Math.floor((stage - 1) / 2))
      : 8 + extra;
    const logicalRows = pureMaze
      ? 11 + Math.min(3, Math.floor((stage - 1) / 3))
      : 6 + Math.min(2, Math.floor(stage / 3));
    const width = logicalColumns * 2 + 1;
    const height = logicalRows * 2 + 1;
    const grid = Array.from({ length: height }, () => Array(width).fill(1));
    const mazeType = MAZE_TYPES[(stage - 1) % MAZE_TYPES.length];
    if (mazeType.id === "rings") {
      if (pureMaze) carveUniqueRingMaze(grid, width, height, random);
      else carveRingMaze(grid, width, height, random);
    } else {
      carveClassicMaze(grid, width, height, random);
      if (mazeType.id === "braid" && !pureMaze) {
        braidMaze(grid, width, height, random, 4 + Math.min(5, Math.floor(stage / 2)));
      }
    }
    if (pureMaze) {
      connectMazeComponents(grid, width, height);
      breakMazeCycles(grid, width, height, random);
    }
    const deadEnds = pureMaze ? countDeadEnds(grid, width, height) : removeDeadEnds(grid, width, height, random);
    const pathTopology = measurePathTopology(grid, width, height);
    if (pureMaze && !pathTopology.uniquePath) {
      throw new Error(
        `Pure ${mazeType.id} maze must have exactly one route to the exit: ${JSON.stringify(pathTopology)}`,
      );
    }

    game.grid = grid;
    game.baseGrid = grid.map((row) => [...row]);
    game.width = width;
    game.height = height;
    game.mazeType = mazeType;
    game.seedNumber = generatorSeed;
    game.deadEnds = deadEnds;
    game.uniquePath = pathTopology.uniquePath;
    game.branchCount = pathTopology.branches;
    game.wallBlocks = width * height - pathTopology.vertices;

    const fromStart = shortestPath(1, 1, width - 2, height - 2, game.baseGrid);
    let exit = { x: 1, y: 1 };
    let exitDistance = -1;
    for (const [key, distance] of fromStart.distances.entries()) {
      if (distance > exitDistance) {
        const [x, y] = key.split(",").map(Number);
        exit = { x, y };
        exitDistance = distance;
      }
    }
    game.exit = exit;

    const distances = shortestPath(1, 1, exit.x, exit.y, game.baseGrid).distances;
    const candidateSeeds =
      game.playMode === "maze"
        ? []
        : shuffled(
            [...distances.entries()]
              .filter(([key, distance]) => {
                const [x, y] = key.split(",").map(Number);
                return (
                  distance >= Math.min(5, Math.floor(exitDistance * 0.42)) &&
                  distance <= exitDistance - 1 &&
                  !(x === 1 && y === 1) &&
                  !(x === exit.x && y === exit.y)
                );
              })
              .map(([key, distance]) => {
                const [x, y] = key.split(",").map(Number);
                return { x, y, distance };
              }),
            random,
          );

    const seeds = [];
    for (const candidate of candidateSeeds) {
      const separated = seeds.every(
        (seedPosition) =>
          Math.abs(seedPosition.x - candidate.x) + Math.abs(seedPosition.y - candidate.y) >= 4,
      );
      if (separated) seeds.push(candidate);
      if (seeds.length === 3) break;
    }
    if (seeds.length < 3) {
      for (const candidate of candidateSeeds) {
        if (!seeds.some((seedPosition) => seedPosition.x === candidate.x && seedPosition.y === candidate.y)) {
          seeds.push(candidate);
        }
        if (seeds.length === 3) break;
      }
    }

    game.seedPositions = seeds.map(({ x, y }) => ({ x, y }));
    game.collectedSeeds = new Set();
    game.seeds = 0;
    game.player = {
      x: 1,
      y: 1,
      visualX: 1,
      visualY: 1,
      move: null,
    };
    game.visited = new Set([cellKey(1, 1)]);

    const shadowCandidates = [...distances.entries()]
      .filter(([key, distance]) => {
        const [x, y] = key.split(",").map(Number);
        return distance >= 5 && !(x === exit.x && y === exit.y);
      })
      .sort((a, b) => b[1] - a[1]);
    const shadowStartKey =
      shadowCandidates[Math.min(shadowCandidates.length - 1, 1)]?.[0] || cellKey(exit.x, exit.y);
    const [shadowX, shadowY] = shadowStartKey.split(",").map(Number);
    game.shadow = {
      x: shadowX,
      y: shadowY,
      visualX: shadowX,
      visualY: shadowY,
      move: null,
      history: [],
    };

    game.shadowStep = Math.max(520, 1050 / Math.sqrt(stage));
    game.shadowWakeAt = performance.now() + Math.max(4200, 7200 - stage * 350);
    game.shadowNextAt = game.shadowWakeAt;
    game.lastProximity = 99;
    game.proximityPulseAt = 0;
    game.particles = [];
    game.rings = [];
    game.shake = 0;
    game.camera.scale = 1;
    game.camera.preferredScale =
      game.playMode === "maze" ? PURE_DEFAULT_CAMERA_SCALE : 1;
    game.camera.adjustable = false;
    game.camera.overview = false;
    game.camera.freeX = 0;
    game.camera.freeY = 0;
    game.camera.initialized = false;
    game.mode = "playing";

    const reachable = shortestPath(1, 1, exit.x, exit.y);
    const seedsReachable = game.seedPositions.every(
      (position) => shortestPath(1, 1, position.x, position.y).distance !== Infinity,
    );
    if (reachable.distance === Infinity || !seedsReachable) {
      throw new Error("Generated pulse maze is not connected.");
    }
  }

  function setToast(message, duration = 1400) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), duration);
  }

  function announce(message) {
    screenReaderStatus.textContent = "";
    window.setTimeout(() => {
      screenReaderStatus.textContent = message;
    }, 20);
  }

  function setSelectedMode(mode) {
    selectedMode = mode === "maze" ? "maze" : "pursuit";
    const pure = selectedMode === "maze";
    modeOptions.forEach((option) => {
      const selected = option.dataset.mode === selectedMode;
      option.classList.toggle("is-selected", selected);
      option.setAttribute("aria-checked", String(selected));
    });
    modeTitle.innerHTML = pure
      ? "安静地走<br />找到开花小门"
      : "带小灯芽<br />找到三颗星";
    modeIntro.textContent = pure
      ? "这一轮没有星星，也没有影团。每层只有一条正确路线；走错会到死胡同，要原路退回来，再寻找发光的小门。"
      : "每层迷宫生成后就不会突然变路。先收齐三颗萤光种子，再走向开花的小门。小影团会先打盹一会儿，醒来后再沿着小路慢慢追来。";
    startButtonLabel.textContent = pure ? "安静地进去" : "走进迷宫";
  }

  function updateFullscreenUi() {
    const active = document.fullscreenElement === fullscreenRoot;
    fullscreenButton.textContent = active ? "退出全屏" : "全屏";
    fullscreenButton.setAttribute("aria-pressed", String(active));
  }

  async function requestGameFullscreen() {
    fullscreenRequested = true;
    if (document.fullscreenElement === fullscreenRoot || typeof fullscreenRoot?.requestFullscreen !== "function") {
      updateFullscreenUi();
      return;
    }
    try {
      await fullscreenRoot.requestFullscreen({ navigationUI: "hide" });
      try {
        await screen.orientation?.lock?.("landscape");
      } catch {
        // Landscape lock is optional; desktop browsers and TVs may ignore it.
      }
    } catch {
      // Fullscreen still has a visible fallback button when a browser rejects the request.
    }
    updateFullscreenUi();
  }

  async function toggleFullscreen() {
    if (document.fullscreenElement === fullscreenRoot) {
      try {
        await document.exitFullscreen();
      } catch {}
    } else {
      await requestGameFullscreen();
    }
    updateFullscreenUi();
  }

  function startGame() {
    void requestGameFullscreen();
    audio.unlock();
    voicePack.stop();
    backgroundMusic.stop();
    game.playMode = selectedMode;
    game.score = 0;
    game.stage = 1;
    game.caughtAt = 0;
    game.overlayShown = false;
    createMaze(1);
    startOverlay.hidden = true;
    pauseOverlay.hidden = true;
    gameOverOverlay.hidden = true;
    if (game.sound) backgroundMusic.start(audio.context);
    updateHud(performance.now());
    if (game.playMode === "maze") {
      announce("纯走迷宫模式开始。没有影团，也没有星星，找到开花的小门。");
      setToast("没有影团，也没有星星，找到小门", 2200);
    } else {
      announce("游戏开始。迷宫路线不会突然变化，先看看路线再找三颗种子。");
      setToast("迷宫不会突然变路，先看看路线", 2200);
    }
    voicePack.connect(audio.context);
    voicePack.preload(Object.keys(PULSE_MAZE_VOICE_LINES));
    voicePack.sequence(
      game.playMode === "maze"
        ? ["pulse_pure_start", "pulse_pure_controls"]
        : ["pulse_start", "pulse_controls"],
      0.08,
    );
    lastVoiceAt = performance.now();
  }

  function togglePause() {
    if (game.mode === "playing") {
      game.mode = "paused";
      pauseOverlay.hidden = false;
      backgroundMusic.stop();
      voicePack.stop();
      announce("游戏已暂停。");
    } else if (game.mode === "paused") {
      game.mode = "playing";
      pauseOverlay.hidden = true;
      audio.unlock();
      if (game.sound) backgroundMusic.start(audio.context);
      game.lastTimestamp = performance.now();
      game.shadowNextAt = Math.max(game.shadowWakeAt, performance.now() + 900);
      announce("继续走迷宫。");
    }
  }

  function toggleSound() {
    game.sound = !game.sound;
    soundButton.textContent = `声音：${game.sound ? "开" : "关"}`;
    soundButton.setAttribute("aria-pressed", String(game.sound));
    audio.muted = !game.sound;
    if (!game.sound) {
      voicePack.stop();
      backgroundMusic.stop();
    } else {
      audio.unlock();
      if (game.mode === "playing") backgroundMusic.start(audio.context);
      audio.tone(520, 0.08, { type: "sine", volume: 0.025 });
    }
  }

  function addRing(cellX, cellY, color, maxRadius = 2.7, duration = 680) {
    game.rings.push({
      x: cellX,
      y: cellY,
      color,
      life: duration,
      maxLife: duration,
      maxRadius,
    });
  }

  function burstParticles(cellX, cellY, color, count = 10, speed = 1.4) {
    const amount = isReducedMotion ? Math.min(4, count) : count;
    for (let index = 0; index < amount; index += 1) {
      const angle = Math.random() * TAU;
      const magnitude = speed * (0.35 + Math.random() * 0.65);
      game.particles.push({
        x: cellX,
        y: cellY,
        vx: Math.cos(angle) * magnitude,
        vy: Math.sin(angle) * magnitude,
        color,
        size: 0.035 + Math.random() * 0.055,
        life: 520 + Math.random() * 300,
        maxLife: 820,
      });
    }
  }

  function collectSeedAt(x, y) {
    const index = game.seedPositions.findIndex(
      (seed) =>
        seed.x === x &&
        seed.y === y &&
        !game.collectedSeeds.has(cellKey(seed.x, seed.y)),
    );
    if (index < 0) return false;
    game.collectedSeeds.add(cellKey(x, y));
    const previousSeeds = game.seeds;
    game.seeds = game.collectedSeeds.size;
    game.score += 60 + previousSeeds * 15;
    addRing(x, y, COLORS.gold, 2.4, 620);
    burstParticles(x, y, COLORS.gold, 14, 1.75);
    audio.seed();
    game.lastSound = audio.lastSound;
    game.vibration = input.rumble(105, 0.16, 0.45);
    voicePack.play("pulse_seed");
    lastVoiceAt = performance.now();
    setToast(`萤光种子 ${game.seeds} / 3`);
    announce(`找到第${game.seeds}颗萤光种子。`);

    if (game.seeds === 3) {
      game.score += 180;
      addRing(game.exit.x, game.exit.y, COLORS.mint, 4.2, 950);
      burstParticles(game.exit.x, game.exit.y, COLORS.mint, 22, 2.15);
      audio.allSeeds();
      window.setTimeout(() => {
        if (game.mode === "playing") {
          voicePack.play("pulse_seed_all");
          lastVoiceAt = performance.now();
        }
      }, 470);
      setToast("小门开花啦！", 2100);
      announce("三颗种子都亮了，小门开花啦。");
    }
    return true;
  }

  function finishStage() {
    const goalComplete = game.playMode === "maze" || game.seeds >= 3;
    if (game.mode !== "playing" || !goalComplete) return;
    game.mode = "clearing";
    const bonus = 240 + game.stage * 35;
    game.score += bonus;
    if (game.score > game.best) {
      game.best = game.score;
      writeBest(game.best);
    }
    addRing(game.exit.x, game.exit.y, COLORS.mint, 5.4, 980);
    burstParticles(game.exit.x, game.exit.y, COLORS.cream, 26, 2.5);
    audio.clear();
    game.lastSound = audio.lastSound;
    game.vibration = input.rumble(190, 0.26, 0.62);
    voicePack.play("pulse_clear");
    lastVoiceAt = performance.now();
    setToast(`这一层 +${bonus} 光点`, 1800);
    announce(`第${game.stage}层走通了。下一座迷宫正在生长。`);
    window.setTimeout(() => {
      if (game.mode !== "clearing") return;
      game.stage += 1;
      createMaze(game.stage);
      updateHud(performance.now());
      setToast(`第 ${game.stage} 层 · ${game.mazeType.name}`, 1700);
    }, 980);
  }

  function beginCaught(now) {
    if (game.mode !== "playing" || game.playMode === "maze" || game.testInvincible) {
      return;
    }
    game.mode = "caught";
    game.caughtAt = now;
    game.overlayShown = false;
    game.shake = 13;
    backgroundMusic.stop();
    audio.caught();
    game.lastSound = audio.lastSound;
    voicePack.play("pulse_caught");
    lastVoiceAt = now;
    addRing(game.player.x, game.player.y, COLORS.coral, 3.3, 720);
    burstParticles(game.player.x, game.player.y, COLORS.coral, 20, 2);
    game.vibration = input.rumble(520, 0.64, 0.92);
    game.best = Math.max(game.best, game.score);
    writeBest(game.best);
    announce(`被小影团追上了。这一轮得到${game.score}个光点。`);
  }

  function showGameOver() {
    if (game.overlayShown) return;
    game.overlayShown = true;
    game.mode = "gameover";
    finalScore.textContent = String(game.score);
    finalSeeds.textContent = String(game.seeds);
    finalStage.textContent = String(game.stage);
    bestScore.textContent = String(game.best);
    gameOverOverlay.hidden = false;
  }

  function chooseDirection(axes) {
    if (!axes.x && !axes.y) return null;
    if (Math.abs(axes.x) > Math.abs(axes.y) + 0.1) {
      return axes.x > 0 ? "right" : "left";
    }
    if (Math.abs(axes.y) > Math.abs(axes.x) + 0.1) {
      return axes.y > 0 ? "down" : "up";
    }
    return Math.abs(axes.x) >= Math.abs(axes.y)
      ? axes.x > 0
        ? "right"
        : "left"
      : axes.y > 0
        ? "down"
        : "up";
  }

  function tryMove(directionName, now) {
    if (game.mode !== "playing" || game.player.move || !directionName) return false;
    const direction = DIRECTIONS.find((entry) => entry.name === directionName);
    if (!direction) return false;
    const nx = game.player.x + direction.x;
    const ny = game.player.y + direction.y;
    if (!isOpen(nx, ny)) {
      if (now - (game.lastBumpAt || 0) > 220) {
        game.lastBumpAt = now;
        audio.bump();
        game.shake = Math.max(game.shake, 1.1);
      }
      return false;
    }
    game.player.move = {
      fromX: game.player.x,
      fromY: game.player.y,
      toX: nx,
      toY: ny,
      startedAt: now,
      duration: isReducedMotion ? 30 : STEP_DURATION,
    };
    game.player.x = nx;
    game.player.y = ny;
    const key = cellKey(nx, ny);
    if (!game.visited.has(key)) {
      game.visited.add(key);
      game.score += 4;
      addRing(nx, ny, COLORS.cream, 0.82, 380);
    }
    audio.step();
    game.lastSound = audio.lastSound;
    return true;
  }

  function handlePlayerMovement(now) {
    if (game.player.move) {
      const move = game.player.move;
      const progress = clamp((now - move.startedAt) / move.duration, 0, 1);
      const eased = easeOutCubic(progress);
      game.player.visualX = lerp(move.fromX, move.toX, eased);
      game.player.visualY = lerp(move.fromY, move.toY, eased);
      if (progress >= 1) {
        game.player.visualX = move.toX;
        game.player.visualY = move.toY;
        game.player.move = null;
        if (!collectSeedAt(game.player.x, game.player.y)) {
          if (
            game.player.x === game.exit.x &&
            game.player.y === game.exit.y
          ) {
            if (game.playMode === "maze" || game.seeds === 3) {
              finishStage();
            } else {
              setToast("还要找到三颗萤光种子", 1200);
            }
          }
        }
      }
    } else {
      game.player.visualX = game.player.x;
      game.player.visualY = game.player.y;
    }
  }

  function handleShadow(now) {
    if (game.playMode === "maze") {
      game.lastProximity = 99;
      return;
    }
    if (now < game.shadowWakeAt) {
      game.shadow.visualX = game.shadow.x;
      game.shadow.visualY = game.shadow.y;
      game.lastProximity = Math.abs(game.shadow.x - game.player.x) + Math.abs(game.shadow.y - game.player.y);
      return;
    }
    if (game.shadow.move) {
      const move = game.shadow.move;
      const progress = clamp((now - move.startedAt) / move.duration, 0, 1);
      const eased = progress < 0.7 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      game.shadow.visualX = lerp(move.fromX, move.toX, eased);
      game.shadow.visualY = lerp(move.fromY, move.toY, eased);
      if (progress >= 1) {
        game.shadow.visualX = move.toX;
        game.shadow.visualY = move.toY;
        game.shadow.move = null;
        game.shadow.history.unshift({ x: move.toX, y: move.toY });
        game.shadow.history = game.shadow.history.slice(0, 4);
      }
    } else if (now >= game.shadowNextAt) {
      const path = shortestPath(
        game.shadow.x,
        game.shadow.y,
        game.player.x,
        game.player.y,
      );
      if (path.first) {
        game.shadow.move = {
          fromX: game.shadow.x,
          fromY: game.shadow.y,
          toX: path.first.x,
          toY: path.first.y,
          startedAt: now,
          duration: isReducedMotion
            ? 25
            : Math.min(330, Math.max(165, game.shadowStep * 0.52)),
        };
        game.shadow.x = path.first.x;
        game.shadow.y = path.first.y;
      }
      game.shadowNextAt = now + game.shadowStep;
    }

    const distance =
      Math.abs(game.shadow.x - game.player.x) + Math.abs(game.shadow.y - game.player.y);
    if (distance <= 3 && now - lastDangerToneAt > 720) {
      lastDangerToneAt = now;
      audio.tone(150 + (3 - distance) * 18, 0.08, {
        type: "sine",
        volume: 0.012,
        endFrequency: 115,
      });
    }
    game.lastProximity = distance;
    if (
      !game.testInvincible &&
      game.shadow.x === game.player.x &&
      game.shadow.y === game.player.y
    ) {
      beginCaught(now);
    }
  }

  function updateEffects(dt) {
    for (const particle of game.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vx *= Math.pow(0.08, dt);
      particle.vy *= Math.pow(0.08, dt);
    }
    game.particles = game.particles.filter((particle) => particle.life > 0);
    for (const ring of game.rings) ring.life -= dt;
    game.rings = game.rings.filter((ring) => ring.life > 0);
    game.shake *= Math.pow(0.007, dt);
  }

  function update(now) {
    const dt = Math.min(0.05, Math.max(0, (now - game.lastTimestamp) / 1000));
    game.lastTimestamp = now;
    if (game.grid.length) updateCamera(dt);

    if (game.mode === "playing") {
      handlePlayerMovement(now);
      handleShadow(now);
    } else if (game.mode === "clearing") {
      handlePlayerMovement(now);
    } else if (game.mode === "caught") {
      if (now - game.caughtAt > 620) showGameOver();
    }

    if (game.player.move) {
      const move = game.player.move;
      const progress = clamp((now - move.startedAt) / move.duration, 0, 1);
      const eased = easeOutCubic(progress);
      game.player.visualX = lerp(move.fromX, move.toX, eased);
      game.player.visualY = lerp(move.fromY, move.toY, eased);
    }
    if (game.shadow.move) {
      const move = game.shadow.move;
      const progress = clamp((now - move.startedAt) / move.duration, 0, 1);
      game.shadow.visualX = lerp(move.fromX, move.toX, progress);
      game.shadow.visualY = lerp(move.fromY, move.toY, progress);
    }
    updateEffects(dt);
    updateHud(now);
  }

  function updateHud(now) {
    const pureMaze = game.playMode === "maze";
    scoreValue.textContent = String(game.score);
    stageValue.textContent = String(game.stage);
    goalLabel.textContent = pureMaze ? "安静目标" : "萤光种子";
    seedValue.textContent = pureMaze ? "找到小门" : `${game.seeds} / 3`;
    seedDots.forEach((dot, index) =>
      dot.classList.toggle("is-lit", !pureMaze && index < game.seeds),
    );
    goalCard.classList.toggle("is-pure", pureMaze);
    goalCard.classList.toggle("is-complete", pureMaze || game.seeds === 3);
    goalHelp.textContent = pureMaze ? "找到开花的小门" : "收齐三颗种子，再开花";
    dangerHelp.textContent = pureMaze ? "这个模式没有影团" : "会先打盹，再沿路追来";
    mazeTypeText.textContent = game.mazeType.name;
    mazeTypeCard.dataset.type = game.mazeType.id;
    mazeTypeCard.classList.toggle("is-paused", game.mode === "paused");
  }

  function baseMazeCellSize() {
    if (game.playMode === "maze") {
      return clamp(52 - (game.stage - 1) * 0.8, 44, 52);
    }
    return Math.min(815 / game.width, 500 / game.height);
  }

  function updateCamera(dt) {
    const inputState = input.current;
    game.camera.adjustable =
      game.playMode === "maze" &&
      game.wallBlocks >= CAMERA_CONTROL_WALL_THRESHOLD;
    const baseCell = baseMazeCellSize();
    if (game.camera.overview) {
      const safeTop = 86;
      const safeBottom = 24;
      const safeHeight = VIEW_HEIGHT - safeTop - safeBottom;
      const overviewScale = clamp(
        Math.min(
          (VIEW_WIDTH - 70) / (game.width * baseCell),
          safeHeight / (game.height * baseCell),
        ),
        0.45,
        1,
      );
      const response = 1 - Math.exp(-dt * 10);
      game.camera.scale += (overviewScale - game.camera.scale) * response;
      const scaledWidth = game.width * baseCell * game.camera.scale;
      const scaledHeight = game.height * baseCell * game.camera.scale;
      const desiredTop = safeTop + (safeHeight - scaledHeight) / 2;
      game.camera.x += (scaledWidth / 2 - game.camera.x) * response;
      game.camera.y +=
        (VIEW_HEIGHT / 2 + 30 - desiredTop - game.camera.y) * response;
      game.camera.initialized = true;
      return;
    }
    const triggerDelta = inputState.zoomAxis || 0;
    if (game.camera.adjustable) {
      game.camera.preferredScale = clamp(
        game.camera.preferredScale - triggerDelta * dt * 0.55,
        0.58,
        1.15,
      );
    } else if (
      Math.abs(triggerDelta) > 0.2 &&
      performance.now() - game.camera.lastNoticeAt > 1600
    ) {
      game.camera.lastNoticeAt = performance.now();
      setToast("迷宫还小，先直接找路", 900);
    }
    const targetScale =
      game.playMode === "maze" ? game.camera.preferredScale : 1;
    const moveResponse = 1 - Math.exp(-dt * 7);
    game.camera.scale += (targetScale - game.camera.scale) * moveResponse;

    const cellSize = baseCell * game.camera.scale;
    const worldWidth = game.width * cellSize;
    const worldHeight = game.height * cellSize;
    const playerX = (game.player.visualX + 0.5) * cellSize;
    const playerY = (game.player.visualY + 0.5) * cellSize;
    if (Math.abs(inputState.cameraX || 0) > 0.01 || Math.abs(inputState.cameraY || 0) > 0.01) {
      game.camera.freeX = clamp(
        game.camera.freeX + (inputState.cameraX || 0) * dt * 310,
        -420,
        420,
      );
      game.camera.freeY = clamp(
        game.camera.freeY + (inputState.cameraY || 0) * dt * 310,
        -320,
        320,
      );
    }
    const playerCameraX =
      worldWidth <= VIEW_WIDTH
        ? worldWidth / 2
        : clamp(playerX, VIEW_WIDTH / 2, worldWidth - VIEW_WIDTH / 2);
    const playerCameraY =
      worldHeight <= VIEW_HEIGHT
        ? worldHeight / 2
        : clamp(playerY, VIEW_HEIGHT / 2, worldHeight - VIEW_HEIGHT / 2);
    const desiredX =
      worldWidth <= VIEW_WIDTH
        ? worldWidth / 2
        : clamp(
            playerCameraX + game.camera.freeX,
            // The offset is stored, so releasing the stick keeps this framing.
            VIEW_WIDTH / 2,
            worldWidth - VIEW_WIDTH / 2,
          );
    const desiredY =
      worldHeight <= VIEW_HEIGHT
        ? worldHeight / 2
        : clamp(
            playerCameraY + game.camera.freeY,
            VIEW_HEIGHT / 2,
            worldHeight - VIEW_HEIGHT / 2,
          );

    if (!game.camera.initialized) {
      game.camera.x = desiredX;
      game.camera.y = desiredY;
      game.camera.initialized = true;
      return;
    }
    const followResponse = 1 - Math.exp(-dt * 5.5);
    game.camera.x += (desiredX - game.camera.x) * followResponse;
    game.camera.y += (desiredY - game.camera.y) * followResponse;
  }

  function mazeLayout() {
    const cellSize = baseMazeCellSize() * game.camera.scale;
    const mazeWidth = cellSize * game.width;
    const mazeHeight = cellSize * game.height;
    return {
      cell: cellSize,
      x: VIEW_WIDTH / 2 - game.camera.x,
      y: VIEW_HEIGHT / 2 + 30 - game.camera.y,
      width: mazeWidth,
      height: mazeHeight,
    };
  }

  function cellCenter(x, y, layout) {
    return {
      x: layout.x + (x + 0.5) * layout.cell,
      y: layout.y + (y + 0.5) * layout.cell,
    };
  }

  function roundedRect(x, y, width, height, radius) {
    const safeRadius = Math.min(radius, width / 2, height / 2);
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, safeRadius);
  }

  function drawStar(x, y, radius) {
    ctx.beginPath();
    for (let point = 0; point < 8; point += 1) {
      const angle = -Math.PI / 2 + (point / 8) * TAU;
      const pointRadius = point % 2 === 0 ? radius : radius * 0.34;
      const px = x + Math.cos(angle) * pointRadius;
      const py = y + Math.sin(angle) * pointRadius;
      if (point === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawBackground(now) {
    ctx.fillStyle = COLORS.forest;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    const glow = ctx.createRadialGradient(495, 305, 20, 495, 305, 520);
    glow.addColorStop(0, "rgba(61, 118, 92, 0.25)");
    glow.addColorStop(0.56, "rgba(24, 70, 56, 0.12)");
    glow.addColorStop(1, "rgba(3, 23, 19, 0.52)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    for (const spore of decorativeSpores) {
      const x = spore.x + Math.sin(now * 0.00018 * spore.speed + spore.phase) * 13;
      const y = spore.y + Math.cos(now * 0.00014 * spore.speed + spore.phase) * 8;
      ctx.beginPath();
      ctx.arc(x, y, spore.radius, 0, TAU);
      ctx.fillStyle = `rgba(190, 231, 185, ${0.08 + spore.radius * 0.028})`;
      ctx.fill();
    }
  }

  function getWallCache() {
    const baseCell = baseMazeCellSize();
    const cacheScale = Math.min(window.devicePixelRatio || 1, 1.5);
    const key = `${game.width}x${game.height}:${game.seedNumber}:${baseCell.toFixed(2)}:${cacheScale}`;
    if (wallCache && wallCacheKey === key) return wallCache;

    const cache = document.createElement("canvas");
    cache.width = Math.max(1, Math.ceil(game.width * baseCell * cacheScale));
    cache.height = Math.max(1, Math.ceil(game.height * baseCell * cacheScale));
    const cacheContext = cache.getContext("2d");
    cacheContext.setTransform(cacheScale, 0, 0, cacheScale, 0, 0);
    const wallInset = Math.max(1.2, baseCell * 0.045);
    for (let y = 0; y < game.height; y += 1) {
      for (let x = 0; x < game.width; x += 1) {
        if (game.grid[y][x] !== 1) continue;
        const left = x * baseCell + wallInset;
        const top = y * baseCell + wallInset;
        const size = baseCell - wallInset * 2;
        const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
        const variation = hash % 3;
        const fill =
          variation === 0 ? COLORS.moss : variation === 1 ? COLORS.mossDark : "#4a735f";
        cacheContext.beginPath();
        cacheContext.roundRect(left, top, size, size, Math.max(3, baseCell * 0.18));
        cacheContext.fillStyle = fill;
        cacheContext.fill();
        if (baseCell > 14) {
          cacheContext.fillStyle = "rgba(190, 223, 170, 0.2)";
          cacheContext.beginPath();
          cacheContext.roundRect(
            left + size * 0.13,
            top + size * 0.13,
            size * 0.66,
            Math.max(1.4, size * 0.07),
            size * 0.06,
          );
          cacheContext.fill();
        }
        if (hash % 5 === 0 && baseCell > 18) {
          cacheContext.beginPath();
          cacheContext.arc(
            left + size * (0.24 + (hash % 9) * 0.05),
            top + size * 0.7,
            Math.max(1.1, size * 0.035),
            0,
            TAU,
          );
          cacheContext.fillStyle = "rgba(200, 229, 169, 0.34)";
          cacheContext.fill();
        }
      }
    }
    wallCache = cache;
    wallCacheKey = key;
    return cache;
  }

  function drawMaze(now, layout) {
    const mazeX = layout.x;
    const mazeY = layout.y;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.clip();

    ctx.fillStyle = COLORS.floor;
    ctx.fillRect(mazeX, mazeY, layout.width, layout.height);

    for (const key of game.visited) {
      const [x, y] = key.split(",").map(Number);
      const center = cellCenter(x, y, layout);
      const gradient = ctx.createRadialGradient(
        center.x,
        center.y,
        2,
        center.x,
        center.y,
        layout.cell * 0.72,
      );
      gradient.addColorStop(0, "rgba(255, 230, 160, 0.13)");
      gradient.addColorStop(1, "rgba(255, 230, 160, 0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(
        center.x - layout.cell * 0.72,
        center.y - layout.cell * 0.72,
        layout.cell * 1.44,
        layout.cell * 1.44,
      );
    }

    ctx.drawImage(getWallCache(), mazeX, mazeY, layout.width, layout.height);

    ctx.restore();
  }

  function drawExit(now, layout) {
    const center = cellCenter(game.exit.x, game.exit.y, layout);
    const open = game.playMode === "maze" || game.seeds === 3;
    const radius = layout.cell * (open ? 0.58 : 0.44);
    const pulse = 1 + Math.sin(now * 0.004) * 0.05;

    if (open) {
      const glow = ctx.createRadialGradient(center.x, center.y, 2, center.x, center.y, radius * 2.8);
      glow.addColorStop(0, "rgba(123, 226, 194, 0.34)");
      glow.addColorStop(1, "rgba(123, 226, 194, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(
        center.x - radius * 2.8,
        center.y - radius * 2.8,
        radius * 5.6,
        radius * 5.6,
      );
    }

    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.rotate(open ? now * 0.00035 : 0);
    const petalColor = open ? COLORS.mint : "rgba(93, 132, 111, 0.72)";
    for (let index = 0; index < 3; index += 1) {
      const angle = -Math.PI / 2 + (index / 3) * TAU;
      ctx.save();
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.ellipse(0, -radius * 0.42 * pulse, radius * 0.32, radius * 0.57, 0, 0, TAU);
      ctx.fillStyle = petalColor;
      ctx.fill();
      if (open) {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.34, 0, TAU);
    ctx.fillStyle = open ? COLORS.cream : "rgba(20, 59, 50, 0.9)";
    ctx.fill();
    if (!open) {
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.17, 0, TAU);
      ctx.fillStyle = "rgba(123, 226, 194, 0.3)";
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSeeds(now, layout) {
    if (game.playMode === "maze") return;
    game.seedPositions.forEach((seed, index) => {
      if (game.collectedSeeds.has(cellKey(seed.x, seed.y))) return;
      const center = cellCenter(seed.x, seed.y, layout);
      const bob = Math.sin(now * 0.003 + index * 1.8) * layout.cell * 0.06;
      const radius = layout.cell * 0.22 * (1 + Math.sin(now * 0.004 + index) * 0.08);
      const glow = ctx.createRadialGradient(
        center.x,
        center.y + bob,
        0,
        center.x,
        center.y + bob,
        layout.cell * 0.78,
      );
      glow.addColorStop(0, "rgba(255, 215, 109, 0.46)");
      glow.addColorStop(1, "rgba(255, 215, 109, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(
        center.x - layout.cell,
        center.y + bob - layout.cell,
        layout.cell * 2,
        layout.cell * 2,
      );
      ctx.save();
      ctx.translate(center.x, center.y + bob);
      ctx.rotate(now * 0.0007 + index * 0.4);
      drawStar(0, 0, radius);
      ctx.fillStyle = COLORS.gold;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.28, 0, TAU);
      ctx.fillStyle = COLORS.cream;
      ctx.fill();
      ctx.restore();
    });
  }

  function drawShadow(now, layout) {
    const center = cellCenter(game.shadow.visualX, game.shadow.visualY, layout);
    const wobble = Math.sin(now * 0.008) * layout.cell * 0.045;
    const radius = layout.cell * 0.34;
    const sleeping = now < game.shadowWakeAt;

    for (let index = game.shadow.history.length - 1; index >= 0; index -= 1) {
      const trail = game.shadow.history[index];
      const trailCenter = cellCenter(trail.x, trail.y, layout);
      ctx.beginPath();
      ctx.arc(
        trailCenter.x,
        trailCenter.y,
        radius * (0.34 - index * 0.045),
        0,
        TAU,
      );
      ctx.fillStyle = `rgba(238, 106, 91, ${0.075 - index * 0.012})`;
      ctx.fill();
    }

    const glow = ctx.createRadialGradient(
      center.x,
      center.y,
      2,
      center.x,
      center.y,
      radius * 2.1,
    );
    glow.addColorStop(0, "rgba(238, 106, 91, 0.25)");
    glow.addColorStop(1, "rgba(238, 106, 91, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(
      center.x - radius * 2.1,
      center.y - radius * 2.1,
      radius * 4.2,
      radius * 4.2,
    );

    ctx.save();
    ctx.translate(center.x, center.y + wobble * 0.25);
    if (sleeping) ctx.globalAlpha = 0.52;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.05, radius * 0.9, Math.sin(now * 0.002) * 0.08, 0, TAU);
    ctx.fillStyle = COLORS.coral;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(
      -radius * 0.28,
      -radius * 0.12,
      radius * 0.23,
      radius * 0.11,
      -0.12,
      0,
      TAU,
    );
    ctx.fillStyle = "rgba(255, 198, 156, 0.36)";
    ctx.fill();
    const lookX = clamp(game.player.visualX - game.shadow.visualX, -0.4, 0.4) * radius * 0.2;
    const lookY = clamp(game.player.visualY - game.shadow.visualY, -0.4, 0.4) * radius * 0.2;
    for (const eyeX of [-radius * 0.24, radius * 0.24]) {
      ctx.beginPath();
      ctx.arc(eyeX, -radius * 0.03, radius * 0.065, 0, TAU);
      ctx.fillStyle = COLORS.coralDeep;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(eyeX + lookX, lookY - radius * 0.03, radius * 0.022, 0, TAU);
      ctx.fillStyle = "rgba(255, 245, 218, 0.78)";
      ctx.fill();
    }
    if (sleeping) {
      for (let index = 0; index < 3; index += 1) {
        ctx.beginPath();
        ctx.arc(
          radius * (0.64 + index * 0.2),
          -radius * (0.84 + index * 0.22),
          Math.max(1.2, radius * (0.09 - index * 0.012)),
          0,
          TAU,
        );
        ctx.fillStyle = `rgba(255, 230, 160, ${0.68 - index * 0.14})`;
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawPlayer(now, layout) {
    const center = cellCenter(game.player.visualX, game.player.visualY, layout);
    const radius = layout.cell * 0.27;
    const bob = Math.sin(now * 0.005) * layout.cell * 0.025;
    const glow = ctx.createRadialGradient(
      center.x,
      center.y,
      1,
      center.x,
      center.y,
      radius * 3.2,
    );
    glow.addColorStop(0, "rgba(255, 230, 160, 0.5)");
    glow.addColorStop(0.45, "rgba(255, 215, 109, 0.16)");
    glow.addColorStop(1, "rgba(255, 215, 109, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(
      center.x - radius * 3.2,
      center.y - radius * 3.2,
      radius * 6.4,
      radius * 6.4,
    );

    ctx.save();
    ctx.translate(center.x, center.y + bob);
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.82, radius * 0.72, radius * 0.2, 0, 0, TAU);
    ctx.fillStyle = "rgba(6, 35, 27, 0.28)";
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(
      -radius * 0.58,
      -radius * 0.6,
      radius * 0.44,
      radius * 0.22,
      -0.58,
      0,
      TAU,
    );
    ctx.ellipse(
      radius * 0.58,
      -radius * 0.6,
      radius * 0.44,
      radius * 0.22,
      0.58,
      0,
      TAU,
    );
    ctx.fillStyle = COLORS.mint;
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.72, radius * 0.84, 0, 0, TAU);
    ctx.fillStyle = COLORS.cream;
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 247, 230, 0.58)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    for (const eyeX of [-radius * 0.23, radius * 0.23]) {
      ctx.beginPath();
      ctx.arc(eyeX, -radius * 0.04, Math.max(1.5, radius * 0.055), 0, TAU);
      ctx.fillStyle = COLORS.ink;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawEffects(now, layout) {
    for (const ring of game.rings) {
      const progress = 1 - ring.life / ring.maxLife;
      const center = cellCenter(ring.x, ring.y, layout);
      ctx.beginPath();
      ctx.arc(
        center.x,
        center.y,
        layout.cell * (0.18 + ring.maxRadius * easeOutCubic(progress)),
        0,
        TAU,
      );
      ctx.strokeStyle = ring.color;
      ctx.globalAlpha = Math.max(0, (1 - progress) * 0.7);
      ctx.lineWidth = Math.max(1.2, layout.cell * 0.06 * (1 - progress * 0.5));
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    for (const particle of game.particles) {
      const center = cellCenter(particle.x, particle.y, layout);
      ctx.beginPath();
      ctx.arc(center.x, center.y, particle.size * layout.cell, 0, TAU);
      ctx.fillStyle = particle.color;
      ctx.globalAlpha = clamp(particle.life / particle.maxLife, 0, 1);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function drawDangerVignette(now) {
    if (game.lastProximity > 4 || !["playing", "caught"].includes(game.mode)) return;
    const intensity = clamp((5 - game.lastProximity) / 5, 0, 1);
    const pulse = 0.5 + Math.sin(now * 0.008) * 0.2;
    const vignette = ctx.createRadialGradient(
      VIEW_WIDTH / 2,
      VIEW_HEIGHT / 2,
      110,
      VIEW_WIDTH / 2,
      VIEW_HEIGHT / 2,
      520,
    );
    vignette.addColorStop(0, "rgba(238, 106, 91, 0)");
    vignette.addColorStop(0.7, `rgba(238, 106, 91, ${0.025 * intensity})`);
    vignette.addColorStop(1, `rgba(238, 106, 91, ${0.2 * intensity * pulse})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  function render(now) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, renderDprCap);
    const targetWidth = Math.max(1, Math.round(rect.width * dpr));
    const targetHeight = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const fitMode =
      game.camera.overview || document.fullscreenElement !== fullscreenRoot
        ? Math.min
        : Math.max;
    const scale = fitMode(canvas.width / VIEW_WIDTH, canvas.height / VIEW_HEIGHT);
    const offsetX = (canvas.width - VIEW_WIDTH * scale) / 2;
    const offsetY = (canvas.height - VIEW_HEIGHT * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

    drawBackground(now);
    if (!game.grid.length) return;

    const shakeX = game.shake > 0.08 ? (Math.random() - 0.5) * game.shake : 0;
    const shakeY = game.shake > 0.08 ? (Math.random() - 0.5) * game.shake * 0.6 : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);
    const layout = mazeLayout();
    drawMaze(now, layout);
    drawExit(now, layout);
    drawSeeds(now, layout);
    if (game.playMode === "pursuit") drawShadow(now, layout);
    drawPlayer(now, layout);
    drawEffects(now, layout);
    ctx.restore();
    drawDangerVignette(now);
  }

  function setGlobalView() {
    if (game.camera.overview) return;
    game.camera.overview = true;
    setToast("全局视角 · 按 LB 还原", 1200);
  }

  function resetCameraView() {
    game.camera.overview = false;
    game.camera.freeX = 0;
    game.camera.freeY = 0;
    game.camera.preferredScale =
      game.playMode === "maze" ? PURE_DEFAULT_CAMERA_SCALE : 1;
    game.camera.scale = game.camera.preferredScale;
    game.camera.initialized = false;
    setToast("已还原默认视角", 900);
  }

  function handleActions(now) {
    const axes = input.sample();
    game.lastSound = audio.lastSound;

    if (game.mode === "title" && Math.abs(axes.x) > 0.62) {
      if (!menuAxisHeld) {
        setSelectedMode(axes.x < 0 ? "pursuit" : "maze");
      }
      menuAxisHeld = true;
    } else {
      menuAxisHeld = false;
    }

    if (input.justPressed.pause && ["playing", "paused"].includes(game.mode)) {
      togglePause();
      return;
    }

    if (game.mode === "playing") {
      if (input.justPressed.mapOverview) setGlobalView();
      if (input.justPressed.resetView) resetCameraView();
    }

    if (input.justPressed.confirm) {
      if (game.mode === "title") {
        startGame();
        return;
      }
      if (game.mode === "paused") {
        togglePause();
        return;
      }
      if (game.mode === "gameover" && game.overlayShown) {
        startGame();
        return;
      }
    }

    if (game.mode === "playing") {
      const direction = chooseDirection(axes);
      if (direction) tryMove(direction, now);
    }
  }

  function frame(now) {
    handleActions(now);
    update(now);
    render(now);
    requestAnimationFrame(frame);
  }

  const initialSeed = (Date.now() ^ 0x5f3759df) >>> 0;
  createMaze(1, initialSeed);
  game.mode = "title";
  setSelectedMode("pursuit");
  updateFullscreenUi();
  startBest.textContent = String(game.best);
  bestScore.textContent = String(game.best);
  if (coarsePointer) root.classList.add("touch-mode");

  startButton.addEventListener("click", startGame);
  restartButton.addEventListener("click", startGame);
  resumeButton.addEventListener("click", togglePause);
  pauseButton.addEventListener("click", () => {
    if (["playing", "paused"].includes(game.mode)) togglePause();
  });
  soundButton.addEventListener("click", toggleSound);
  fullscreenButton.addEventListener("click", toggleFullscreen);
  document.addEventListener("fullscreenchange", updateFullscreenUi);
  modeOptions.forEach((option) => {
    option.addEventListener("click", () => setSelectedMode(option.dataset.mode));
  });

  window.addEventListener("pointerdown", () => audio.unlock(), { once: true });
  window.addEventListener("resize", () => {
    root.classList.toggle(
      "touch-mode",
      coarsePointer || window.matchMedia("(max-width: 760px)").matches,
    );
  });

  window.__pulseMaze = {
    getState() {
      const pathToExit = shortestPath(
        game.player.x,
        game.player.y,
        game.exit.x,
        game.exit.y,
      );
      return {
        mode: game.mode,
        playMode: game.playMode,
        score: game.score,
        best: game.best,
        stage: game.stage,
        seeds: game.seeds,
        seedPositions: game.seedPositions.map((seed) => ({ ...seed })),
        exit: { ...game.exit },
        player: {
          x: game.player.x,
          y: game.player.y,
          visualX: game.player.visualX,
          visualY: game.player.visualY,
        },
        shadow: {
          x: game.shadow.x,
          y: game.shadow.y,
          active: game.playMode === "pursuit",
          distance: game.lastProximity,
          stepMs: game.shadowStep,
          sleeping: performance.now() < game.shadowWakeAt,
          wakeInMs: Math.max(0, game.shadowWakeAt - performance.now()),
        },
        exitOpen: game.playMode === "maze" || game.seeds === 3,
        camera: {
          x: Number(game.camera.x.toFixed(2)),
          y: Number(game.camera.y.toFixed(2)),
          scale: Number(game.camera.scale.toFixed(3)),
          preferredScale: Number(game.camera.preferredScale.toFixed(3)),
          overview: game.camera.overview,
          adjustable: game.camera.adjustable,
          wallThreshold: CAMERA_CONTROL_WALL_THRESHOLD,
          freeX: Number(game.camera.freeX.toFixed(2)),
          freeY: Number(game.camera.freeY.toFixed(2)),
        },
        performance: {
          wallCacheReady: Boolean(wallCache),
          dprCap: renderDprCap,
        },
        fullscreen: {
          active: document.fullscreenElement === fullscreenRoot,
          requested: fullscreenRequested,
          supported: typeof fullscreenRoot?.requestFullscreen === "function",
        },
        adjacentOpen: Object.fromEntries(
          DIRECTIONS.map((direction) => [
            direction.name,
            isOpen(game.player.x + direction.x, game.player.y + direction.y),
          ]),
        ),
        exitPathDistance: pathToExit.distance,
        maze: {
          width: game.width,
          height: game.height,
          seed: game.seedNumber,
          type: game.mazeType.id,
          typeName: game.mazeType.name,
          deadEnds: game.deadEnds,
          branchCount: game.branchCount,
          uniquePath: game.uniquePath,
          wallBlocks: game.wallBlocks,
          signature: game.grid.map((row) => row.join("")).join("|"),
        },
        visited: game.visited.size,
        lastSound: game.lastSound,
        vibration: { ...game.vibration },
        reducedMotion: isReducedMotion,
      };
    },
    setInvincibleForTest(value) {
      game.testInvincible = Boolean(value);
    },
    collectSeedForTest(index = 0) {
      const seed = game.seedPositions[index];
      if (!seed) return false;
      game.player.x = seed.x;
      game.player.y = seed.y;
      game.player.visualX = seed.x;
      game.player.visualY = seed.y;
      game.player.move = null;
      return collectSeedAt(seed.x, seed.y);
    },
    warpPlayerToExitForTest() {
      game.player.x = game.exit.x;
      game.player.y = game.exit.y;
      game.player.visualX = game.exit.x;
      game.player.visualY = game.exit.y;
      game.player.move = null;
      finishStage();
      return true;
    },
    setStageForTest(stage) {
      game.stage = Math.max(1, Math.floor(stage));
      createMaze(game.stage);
      updateHud(performance.now());
      setToast(`第 ${game.stage} 层 · ${game.mazeType.name}`, 1500);
      return {
        type: game.mazeType.id,
        typeName: game.mazeType.name,
      };
    },
    triggerCaughtForTest() {
      game.shadow.x = game.player.x;
      game.shadow.y = game.player.y;
      game.shadow.visualX = game.player.x;
      game.shadow.visualY = game.player.y;
      beginCaught(performance.now());
      return true;
    },
    setPlayerForTest(x, y) {
      if (!isOpen(x, y)) return false;
      game.player.x = x;
      game.player.y = y;
      game.player.visualX = x;
      game.player.visualY = y;
      game.player.move = null;
      return true;
    },
  };

  window.addEventListener("mikuo:toggle-sound", toggleSound);
  window.addEventListener("mikuo:vibration-test", () => {
    game.vibration = input.rumble(160, 0.32, 0.52);
  });
  window.addEventListener("mikuo:pause-request", () => {
    if (["playing", "paused"].includes(game.mode)) togglePause();
  });
  window.addEventListener("mikuo:resume-request", () => {
    if (game.mode === "paused") togglePause();
  });
  window.__pulseAudio = {
    getState() {
      return {
        soundEnabled: game.sound,
        music: backgroundMusic.getState(),
        voice: voicePack.getState(),
        lastSound: game.lastSound,
        vibration: { ...game.vibration },
      };
    },
    toggleSound,
  };

  requestAnimationFrame(frame);
})();





