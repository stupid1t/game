import { LocalVoicePack } from "/src/shared/voice-pack.js";
import { LocalLoopMusic } from "/src/shared/background-music.js";
import { MAX_FLOOR_VOICE, WORD_VOICE_BY_HANZI, floorVoiceKey } from "/src/games/tower/voice-lines.js";


    (() => {
      const root = document.getElementById("sturdy-tower-game");
      if (!root || root.dataset.ready === "true") return;
      root.dataset.ready = "true";

      const canvas = document.getElementById("gameCanvas");
      const ctx = canvas.getContext("2d");
      const floorCountEl = document.getElementById("floorCount");
      const bestFloorEl = document.getElementById("bestFloor");
      const startBestEl = document.getElementById("startBest");
      const statusTextEl = document.getElementById("statusText");
      const balanceNeedleEl = document.getElementById("balanceNeedle");
      const balanceLabelEl = document.getElementById("balanceLabel");
      const padStatusEl = document.getElementById("padStatus");
      const padStatusTextEl = document.getElementById("padStatusText");
      const soundButton = document.getElementById("soundButton");
      const startOverlay = document.getElementById("startOverlay");
      const pauseOverlay = document.getElementById("pauseOverlay");
      const overOverlay = document.getElementById("overOverlay");
      const overScoreEl = document.getElementById("overScore");
      const startButton = document.getElementById("startButton");
      const resumeButton = document.getElementById("resumeButton");
      const restartButton = document.getElementById("restartButton");
      const screenReaderStatus = document.getElementById("screenReaderStatus");

      const W = 1000;
      const H = 680;
      const GROUND = 590;
      const CX = 500;
      const BASE_W = 390;
      const BASE_SPAN = { left: CX - BASE_W / 2, right: CX + BASE_W / 2 };
      const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const palette = {
        ink: "#24352f", inkSoft: "#60716a", cream: "#fffdf7",
        green: "#35a96f", orange: "#ff8a4c", yellow: "#ffd66d",
        sky1: "#78cfe7", sky2: "#eaf4c9", hillFar: "#9fd194",
        hillNear: "#65b977", ground: "#3d925a", groundDark: "#2e6f47"
      };
      const looks = [
        { wall: "#ff8b6b", shade: "#c7513f", roof: "#d95d49", sill: "#fff2d7" },
        { wall: "#f6bf59", shade: "#b97b24", roof: "#de9434", sill: "#fff8df" },
        { wall: "#66caa0", shade: "#2b8664", roof: "#47a97e", sill: "#f2fff4" },
        { wall: "#78bce6", shade: "#396f99", roof: "#569ecb", sill: "#f3fbff" },
        { wall: "#b59bea", shade: "#7054ad", roof: "#9276cf", sill: "#fff4ff" },
        { wall: "#ef9bb6", shade: "#b65273", roof: "#da7596", sill: "#fff1f5" }
      ];
      const words = [
        ["山", "shān"], ["水", "shuǐ"], ["木", "mù"], ["火", "huǒ"],
        ["日", "rì"], ["月", "yuè"], ["大", "dà"], ["小", "xiǎo"],
        ["人", "rén"], ["口", "kǒu"], ["天", "tiān"], ["云", "yún"]
      ];
      const keys = { left: false, right: false };
      const padEdges = new Map();
      const keyboardEdges = new Set();
      let activePad = null;
      let audioContext = null;
      let lastBalanceLabel = "";
      let lastPadConnected = false;
      const hapticState = {
        supported: false,
        effects: [],
        lastEffect: null,
        lastResult: "idle",
        lastError: null,
        attempts: 0
      };
      const voicePack = new LocalVoicePack();
      const backgroundMusic = new LocalLoopMusic();

      const game = {
        state: "intro", blocks: [], active: null, drop: null, lastPlaced: null,
        floor: 0, best: readBest(), stability: emptyStability(), previewStability: emptyStability(),
        cameraZoom: 1, lean: 0, wobbleSeed: Math.random() * 10,
        guides: true, sound: true, settleAt: 0, collapseStart: 0,
        collapseBodies: [], particles: [], confetti: [], shake: 0,
        pointerId: null, fineInput: false, lastTime: performance.now()
      };

      function readBest() {
        try { return Math.max(0, parseInt(localStorage.getItem("sturdy-tower-best") || "0", 10) || 0); }
        catch { return 0; }
      }
      function writeBest(value) {
        try { localStorage.setItem("sturdy-tower-best", String(value)); } catch {}
      }
      const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
      const lerp = (a, b, t) => a + (b - a) * t;
      const random = (a, b) => a + Math.random() * (b - a);
      const choose = list => list[Math.floor(Math.random() * list.length)];
      const areaCenter = blocks => {
        let total = 0;
        let weighted = 0;
        for (const b of blocks) {
          const area = b.w * b.h;
          total += area;
          weighted += b.x * area;
        }
        return total ? weighted / total : CX;
      };
      const span = b => ({ left: b.x - b.w / 2, right: b.x + b.w / 2 });
      const intersect = (a, b) => {
        const left = Math.max(a.left, b.left);
        const right = Math.min(a.right, b.right);
        return { left, right, width: Math.max(0, right - left) };
      };
      const towerHeight = () => game.blocks.reduce((sum, b) => sum + b.h, 0);

      function emptyStability() {
        return { risk: 0, balance: 0, failed: false, failingIndex: -1, totalCom: CX, supportWidth: BASE_W };
      }

      function analyze(blocks) {
        if (!blocks.length) return emptyStability();
        let worst = 0, failed = false, failingIndex = -1, narrowest = BASE_W;
        let baseSupport = BASE_SPAN, totalCom = areaCenter(blocks);
        for (let i = 0; i < blocks.length; i++) {
          const lower = i === 0 ? { x: CX, w: BASE_W } : blocks[i - 1];
          const support = intersect(span(lower), span(blocks[i]));
          const upperCom = areaCenter(blocks.slice(i));
          if (i === 0) { baseSupport = support; totalCom = upperCom; }
          narrowest = Math.min(narrowest, support.width);
          if (support.width < 1) {
            failed = true;
            if (failingIndex < 0) failingIndex = i;
            worst = Math.max(worst, 2);
            continue;
          }
          const center = (support.left + support.right) / 2;
          const margin = support.width / 2 - Math.abs(upperCom - center);
          const safeMargin = Math.max(7, Math.min(24, support.width * 0.16));
          let risk = 1 - clamp(margin / safeMargin, 0, 1);
          if (margin < 0) {
            failed = true;
            if (failingIndex < 0) failingIndex = i;
            risk += Math.min(0.75, -margin / Math.max(16, support.width));
          }
          worst = Math.max(worst, risk);
        }
        const baseHalf = Math.max(1, baseSupport.width / 2);
        const baseCenter = (baseSupport.left + baseSupport.right) / 2;
        const balance = clamp((totalCom - baseCenter) / baseHalf, -1.15, 1.15);
        const baseRisk = clamp(Math.abs(balance) - 0.55, 0, 1) * 0.62;
        return {
          risk: clamp(Math.max(worst, baseRisk), 0, 1.5), balance, failed,
          failingIndex, totalCom, supportWidth: narrowest
        };
      }

      function previewStability() {
        if (!game.active) return analyze(game.blocks);
        return analyze(game.blocks.concat({ ...game.active, bottom: -towerHeight() }));
      }

      function randomSpawnX(anchorX = null) {
        let x = random(130, 870);
        if (anchorX !== null && Math.abs(x - anchorX) < 90) {
          const direction = anchorX <= CX ? 1 : -1;
          x = clamp(anchorX + direction * random(100, 175), 130, 870);
        }
        return x;
      }

      function makeHouse(floorNumber) {
        const [hanzi, pinyin] = choose(words);
        const top = game.blocks[game.blocks.length - 1];
        const width = random(132, 214);
        return {
          id: `${Date.now()}-${Math.random()}`, x: randomSpawnX(top?.x ?? CX),
          w: width, h: random(54, 72), bottom: -towerHeight() - 72,
          look: choose(looks), name: { hanzi, pinyin }, floorNumber,
          style: Math.floor(Math.random() * 3),
          windows: width > 176 ? 3 : 2
        };
      }

      function startGame() {
        ensureAudio();
        Object.assign(game, {
          state: "playing", blocks: [], floor: 0, drop: null, lastPlaced: null,
          stability: emptyStability(), cameraZoom: 1, lean: 0, shake: 0,
          particles: [], confetti: [], collapseBodies: [], pointerId: null
        });
        game.active = makeHouse(1);
        game.active.x = randomSpawnX(CX);
        game.active.bottom = -72;
        game.previewStability = previewStability();
        startOverlay.hidden = true;
        if (game.sound) backgroundMusic.start(audioContext);
        pauseOverlay.hidden = true;
        overOverlay.hidden = true;
        updateHud();
        setStatus("移动房子，对准塔顶");
        announce("游戏开始。移动房子，按 A 放下。");
        voicePack.connect(audioContext);
        voicePack.preload([
          "start", "controls", "undo", "collapse", "stable",
          ...Object.values(WORD_VOICE_BY_HANZI),
          ...Array.from({ length: Math.min(10, MAX_FLOOR_VOICE) }, (_, index) => floorVoiceKey(index + 1))
        ]);
        voicePack.sequence(["start", "controls"], 0.1);
        tone(420, .08, 0, "sine", .045);
        setTimeout(() => tone(620, .12, 0, "sine", .04), 90);
      }

      function togglePause() {
        if (game.state === "playing") {
          game.state = "paused";
          pauseOverlay.hidden = false;
          backgroundMusic.stop();
          voicePack.stop();
          announce("游戏已暂停。");
        } else if (game.state === "paused") {
          game.state = "playing";
          pauseOverlay.hidden = true;
          ensureAudio();
          if (game.sound) backgroundMusic.start(audioContext);
          announce("继续盖楼。");
        }
      }

      function toggleSound() {
        game.sound = !game.sound;
        soundButton.textContent = `声音：${game.sound ? "开" : "关"}`;
        soundButton.setAttribute("aria-pressed", String(game.sound));
        if (!game.sound) {
          voicePack.stop();
          backgroundMusic.stop();
        }
        if (game.sound) {
          ensureAudio();
          if (["playing", "dropping", "settling"].includes(game.state)) backgroundMusic.start(audioContext);
          tone(560, .08, 0, "sine", .04);
        }
      }

      function toggleGuides() {
        if (!["playing", "dropping", "settling"].includes(game.state)) return;
        game.guides = !game.guides;
        setStatus(game.guides ? "重心辅助线：开" : "重心辅助线：关");
        announce(game.guides ? "重心辅助线已打开。" : "重心辅助线已关闭。");
        tone(game.guides ? 680 : 440, .06, 0, "triangle", .035);
      }

      function hearStatus() {
        if (game.state === "playing") {
          const info = balanceMessage(previewStability()).spoken;
          const message = `现在盖了${game.floor}层。${info}。`;
          const balanceKeys = {
            good: "balance_good",
            warn: "balance_warn",
            danger: "balance_danger"
          };
          const stability = previewStability();
          const floorKey = game.floor > 0 && game.floor <= MAX_FLOOR_VOICE ? floorVoiceKey(game.floor) : null;
          voicePack.sequence([floorKey, balanceKeys[balanceMessage(stability).level]].filter(Boolean), 0.06);
          announce(message);
        } else if (game.state === "gameover") {
          voicePack.play("collapse");
        } else {
          voicePack.sequence(["start", "controls"], 0.1);
        }
      }

      function recenterPiece() {
        if (game.state !== "playing" || !game.active) return;
        const below = game.blocks[game.blocks.length - 1];
        game.active.x = below ? below.x : CX;
        setStatus("房子回到塔顶中央");
        tone(520, .055, 0, "sine", .03);
      }

      function undoFloor() {
        if (game.state !== "playing" || !game.blocks.length) return;
        const removed = game.blocks.pop();
        game.floor = Math.max(0, game.floor - 1);
        game.active = makeHouse(game.floor + 1);
        game.stability = analyze(game.blocks);
        game.previewStability = previewStability();
        updateHud();
        setStatus(`收回了「${removed.name.hanzi}」那一层`);
        announce(`已收回最后一层，现在有${game.floor}层。`);
        voicePack.play("undo");
        tone(290, .08, 0, "triangle", .035);
      }

      function dropPiece() {
        if (game.state !== "playing" || !game.active) return;
        const block = { ...game.active };
        game.drop = {
          block, startBottom: block.bottom, targetBottom: -towerHeight(),
          startedAt: performance.now(), duration: reducedMotion ? 1 : 260
        };
        game.state = "dropping";
        game.previewStability = previewStability();
        setStatus("放下房子…");
        tone(150, .08, 0, "sine", .025);
      }

      function commitDrop(now) {
        const block = { ...game.drop.block, bottom: -towerHeight() };
        game.blocks.push(block);
        game.floor += 1;
        game.active = null;
        game.drop = null;
        game.lastPlaced = block;
        game.stability = analyze(game.blocks);
        game.state = "settling";
        game.settleAt = now + (reducedMotion ? 80 : 560);
        game.shake = Math.min(8, game.shake + 1.5);
        if (game.floor > game.best) {
          game.best = game.floor;
          writeBest(game.best);
        }
        updateHud();
        addDust(block.x, GROUND + block.bottom, block.look.wall, 7);
        vibrate(.38, .72, 115);
        tone(250 + Math.min(game.floor, 12) * 22, .075, 0, "sine", .05);
        if (game.stability.failed) {
          setStatus("哎呀，重心跑出去了！");
          game.settleAt = now + 260;
        } else if (game.stability.risk > .72) {
          setStatus("晃得厉害，站稳一点！");
        } else {
          setStatus(game.floor % 5 === 0 ? `第 ${game.floor} 层，小塔真高！` : "稳稳的，下一座来啦");
        }
        if (!game.stability.failed) {
          const wordKey = WORD_VOICE_BY_HANZI[block.name.hanzi];
          const floorKey = game.floor <= MAX_FLOOR_VOICE ? floorVoiceKey(game.floor) : null;
          voicePack.sequence([floorKey, wordKey, "stable"].filter(Boolean), 0.05);
        }
      }

      function finishSettle() {
        if (game.stability.failed) { beginCollapse(); return; }
        const block = game.lastPlaced;
        announce(`第${game.floor}层已经放好，房子名字是${block.name.hanzi}。`);
        if (game.floor % 5 === 0) {
          burstConfetti(14 + Math.min(20, game.floor));
          tone(720, .1, 0, "sine", .035);
          setTimeout(() => tone(880, .12, 0, "sine", .035), 100);
        }
        game.state = "playing";
        game.active = makeHouse(game.floor + 1);
        game.stability = analyze(game.blocks);
        game.previewStability = previewStability();
        updateHud();
      }

      function beginCollapse() {
        if (["collapsing", "gameover"].includes(game.state)) return;
        game.state = "collapsing";
        game.collapseStart = performance.now();
        game.active = null;
        game.drop = null;
        game.collapseBodies = game.blocks.map((b, index) => {
          const side = b.x >= CX ? 1 : -1;
          return {
            ...b, visualX: b.x, visualY: GROUND + b.bottom - b.h / 2,
            vx: -side * random(30, 115) + random(-35, 35), vy: random(-175, -55),
            rotation: random(-.04, .04), angularVelocity: side * random(.5, 1.6),
            bounced: false, delay: index * 10
          };
        });
        game.shake = 18;
        backgroundMusic.stop();
        setStatus("哎呀——高楼歪倒啦！");
        announce(`高楼倒了，这次盖了${game.floor}层。`);
        voicePack.play("collapse");
        vibrate(.9, 1, 460);
        collapseSound();
        burstParticles(CX, GROUND - 40, 22);
      }

      function showGameOver() {
        game.state = "gameover";
        overScoreEl.textContent = `这次盖了 ${game.floor} 层 · 最高 ${game.best} 层`;
        startBestEl.textContent = `最高纪录：${game.best} 层`;
        overOverlay.hidden = false;
      }

      function update(dt, now) {
        if (game.state === "playing") {
          updateMovement(dt);
          game.previewStability = previewStability();
          game.stability = analyze(game.blocks);
          updateBalanceUi(game.previewStability);
        } else if (game.state === "dropping" && game.drop) {
          updateBalanceUi(game.previewStability);
          const p = clamp((now - game.drop.startedAt) / game.drop.duration, 0, 1);
          game.drop.block.bottom = lerp(game.drop.startBottom, game.drop.targetBottom, p * p * p);
          if (p >= 1) commitDrop(now);
        } else if (game.state === "settling") {
          updateBalanceUi(game.stability);
          if (now >= game.settleAt) finishSettle();
        } else if (game.state === "collapsing") {
          updateCollapse(dt, now);
        }
        updateParticles(dt);
        updateConfetti(dt);
        const targetZoom = clamp(520 / Math.max(440, towerHeight() + (game.active?.h || 0) + 190), .37, 1);
        const zoomEase = reducedMotion ? 1 : 1 - Math.pow(.001, dt);
        game.cameraZoom = lerp(game.cameraZoom, targetZoom, zoomEase);
        const desiredLean = clamp(game.stability.balance * (game.stability.failed ? .12 : .085), -.13, .13);
        game.lean = lerp(game.lean, desiredLean, reducedMotion ? 1 : 1 - Math.pow(.006, dt));
        game.shake *= Math.pow(.018, dt);
      }

      function updateMovement(dt) {
        if (!game.active) return;
        const pad = getPad();
        let keyboardDirection = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
        let analog = 0;
        game.fineInput = false;
        if (pad && game.pointerId === null) {
          analog = Math.abs(pad.axes[0] || 0) >= .14 ? pad.axes[0] : 0;
          if (!analog) analog = (pad.buttons[15]?.pressed ? 1 : 0) - (pad.buttons[14]?.pressed ? 1 : 0);
          game.fineInput = Boolean(pad.buttons[4]?.pressed || pad.buttons[5]?.pressed || (pad.buttons[6]?.value || 0) > .35);
          if (analog || keyboardDirection) {
            const input = Math.abs(analog) > Math.abs(keyboardDirection) ? analog : keyboardDirection;
            game.active.x = clamp(game.active.x + input * 255 * (game.fineInput ? .35 : 1) * dt, 92, 908);
          }
        } else if (game.pointerId === null && keyboardDirection) {
          game.active.x = clamp(game.active.x + keyboardDirection * 255 * dt, 92, 908);
        }
        game.active.bottom = -towerHeight() - 72;
      }

      function updateCollapse(dt, now) {
        for (const body of game.collapseBodies) {
          if (now - game.collapseStart < body.delay) continue;
          body.vy += 920 * dt;
          body.visualX += body.vx * dt;
          body.visualY += body.vy * dt;
          body.rotation += body.angularVelocity * dt;
          const floorY = GROUND - body.h / 2;
          if (body.visualY > floorY) {
            body.visualY = floorY;
            if (!body.bounced) {
              body.vy *= -.28;
              body.vx *= .62;
              body.angularVelocity *= .54;
              body.bounced = true;
              addDust(body.visualX, GROUND, body.look.wall, 5);
            } else {
              body.vy = 0;
              body.vx *= .9;
              body.angularVelocity *= .85;
            }
          }
        }
        if (now - game.collapseStart > (reducedMotion ? 300 : 1550)) showGameOver();
      }

      function addDust(x, y, color, count) {
        const amount = reducedMotion ? Math.min(3, count) : count;
        for (let i = 0; i < amount; i++) {
          game.particles.push({
            type: "dust", x: x + random(-28, 28), y: y - 3,
            vx: random(-42, 42), vy: random(-62, -15),
            life: .55, age: 0, size: random(3, 8), color
          });
        }
      }
      function burstParticles(x, y, count) {
        for (let i = 0; i < count; i++) {
          game.particles.push({
            type: "spark", x, y, vx: random(-180, 180), vy: random(-180, -35),
            life: random(.55, 1.1), age: 0, size: random(2, 5),
            color: choose(["#ffe082", "#ff9b69", "#fffdf7"])
          });
        }
      }
      function updateParticles(dt) {
        for (const p of game.particles) {
          p.age += dt;
          p.vy += (p.type === "dust" ? 60 : 360) * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= Math.pow(.12, dt);
        }
        game.particles = game.particles.filter(p => p.age < p.life);
      }
      function burstConfetti(count) {
        const colors = ["#ff8b6b", "#ffd66d", "#66caa0", "#78bce6", "#b59bea"];
        for (let i = 0; i < count; i++) {
          game.confetti.push({
            x: random(360, 640), y: random(115, 260), vx: random(-95, 95),
            vy: random(-150, -50), rotation: random(0, Math.PI * 2),
            angularVelocity: random(-5, 5), width: random(5, 10), height: random(8, 15),
            color: choose(colors), age: 0, life: random(1.3, 2.2)
          });
        }
      }
      function updateConfetti(dt) {
        for (const p of game.confetti) {
          p.age += dt;
          p.vy += 260 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rotation += p.angularVelocity * dt;
        }
        game.confetti = game.confetti.filter(p => p.age < p.life);
      }

      function resize() {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(devicePixelRatio || 1, 2.5);
        canvas.width = Math.max(1, Math.round(rect.width * dpr));
        canvas.height = Math.max(1, Math.round(rect.height * dpr));
      }

      function draw() {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const scale = Math.min(canvas.width / W, canvas.height / H);
        const offsetX = (canvas.width - W * scale) / 2;
        const offsetY = (canvas.height - H * scale) / 2;
        ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
        drawBackground();
        ctx.save();
        const sx = game.shake > .1 && !reducedMotion ? random(-game.shake, game.shake) : 0;
        const sy = game.shake > .1 && !reducedMotion ? random(-game.shake * .45, game.shake * .45) : 0;
        ctx.translate(CX + sx, GROUND + sy);
        ctx.scale(game.cameraZoom, game.cameraZoom);
        ctx.translate(-CX, -GROUND);
        drawFoundation();
        if (["collapsing", "gameover"].includes(game.state)) drawCollapsed();
        else drawTower();
        if (game.drop) drawHouse(game.drop.block, GROUND + game.drop.block.bottom, 0, false);
        else if (game.active && game.state === "playing") {
          drawGuide();
          drawActive();
        }
        drawParticles();
        ctx.restore();
        drawConfetti();
      }

      function drawBackground() {
        const progress = clamp(game.floor / 18, 0, 1);
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, palette.sky1);
        sky.addColorStop(.72, palette.sky2);
        sky.addColorStop(1, "#d8eeb8");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);
        if (progress > 0) {
          ctx.save();
          ctx.globalAlpha = progress * .22;
          ctx.fillStyle = "#5d64ad";
          ctx.fillRect(0, 0, W, GROUND);
          ctx.restore();
        }
        drawStars(progress);
        ctx.save();
        ctx.globalAlpha = .84;
        ctx.fillStyle = palette.yellow;
        ctx.beginPath(); ctx.arc(824, 116, 48, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = .18;
        ctx.beginPath(); ctx.arc(824, 116, 70, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        const drift = reducedMotion ? 0 : Math.sin(performance.now() / 6200) * 18;
        drawCloud(160 + drift, 126, .82);
        drawCloud(660 - drift * .45, 190, 1.06);
        drawCloud(892 + drift * .2, 270, .64);

        ctx.fillStyle = palette.hillFar;
        ctx.beginPath();
        ctx.moveTo(0, 535);
        ctx.bezierCurveTo(120, 430, 220, 480, 340, 520);
        ctx.bezierCurveTo(490, 570, 610, 432, 790, 498);
        ctx.bezierCurveTo(892, 524, 954, 492, 1000, 475);
        ctx.lineTo(1000, 680); ctx.lineTo(0, 680); ctx.closePath(); ctx.fill();
        ctx.fillStyle = palette.hillNear;
        ctx.beginPath();
        ctx.moveTo(0, 565);
        ctx.bezierCurveTo(120, 492, 274, 532, 390, 563);
        ctx.bezierCurveTo(520, 601, 694, 489, 840, 548);
        ctx.bezierCurveTo(908, 575, 962, 550, 1000, 536);
        ctx.lineTo(1000, 680); ctx.lineTo(0, 680); ctx.closePath(); ctx.fill();
        ctx.fillStyle = palette.ground;
        ctx.fillRect(0, GROUND - 5, W, H - GROUND + 5);
        ctx.fillStyle = palette.groundDark;
        ctx.fillRect(0, GROUND + 48, W, H - GROUND - 48);
        ctx.save();
        ctx.strokeStyle = "rgba(255,255,255,.24)";
        ctx.lineWidth = 2;
        for (let x = 20; x < W; x += 48) {
          ctx.beginPath();
          ctx.moveTo(x, GROUND + 23);
          ctx.quadraticCurveTo(x + 3, GROUND + 15, x + 8, GROUND + 13);
          ctx.stroke();
        }
        ctx.restore();
        drawFlower(60, 625, "#ffdb70");
        drawFlower(105, 646, "#ff9eb5");
        drawFlower(924, 615, "#fff0a8");
        drawFlower(960, 648, "#f29bb6");
      }

      function drawStars(progress) {
        if (progress <= .05) return;
        const stars = [[72,82,2.1],[214,194,1.6],[314,84,2.5],[487,146,1.5],[585,71,2.2],[712,222,1.7],[894,192,2.4],[942,72,1.5]];
        ctx.save();
        ctx.fillStyle = "#fff7be";
        for (const [x, y, r] of stars) {
          ctx.globalAlpha = progress * (.52 + Math.sin(performance.now() / 900 + x) * .16);
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      function drawCloud(x, y, scale) {
        ctx.save();
        ctx.translate(x, y); ctx.scale(scale, scale);
        ctx.fillStyle = "rgba(255,253,247,.58)";
        ctx.beginPath();
        ctx.arc(0,12,28,0,Math.PI*2); ctx.arc(31,0,36,0,Math.PI*2);
        ctx.arc(70,14,26,0,Math.PI*2); ctx.arc(38,23,35,0,Math.PI*2);
        ctx.fill(); ctx.restore();
      }
      function drawFlower(x, y, color) {
        ctx.save();
        ctx.strokeStyle = "#31794a"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y + 13); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = color;
        for (let i = 0; i < 5; i++) {
          const a = Math.PI * 2 * i / 5;
          ctx.beginPath(); ctx.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 3.3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "#fff6c9"; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      function drawFoundation() {
        ctx.save();
        ctx.translate(CX, GROUND);
        ctx.fillStyle = "rgba(31,84,54,.17)";
        roundRect(-BASE_W / 2 + 9, 8, BASE_W, 26, 10); ctx.fill();
        ctx.fillStyle = "#9e7546";
        roundRect(-BASE_W / 2, -2, BASE_W, 22, 8); ctx.fill();
        ctx.fillStyle = "#c29357";
        roundRect(-BASE_W / 2 + 4, -8, BASE_W - 8, 19, 7); ctx.fill();
        ctx.fillStyle = "#e1b56f";
        for (let x = -BASE_W / 2 + 22; x < BASE_W / 2 - 10; x += 39) {
          roundRect(x, -4, 24, 3, 2); ctx.fill();
        }
        ctx.fillStyle = "rgba(255,250,226,.52)";
        roundRect(-BASE_W / 2 + 19, -24, BASE_W - 38, 3, 2); ctx.fill();
        ctx.restore();
      }

      function drawTower() {
        ctx.save();
        ctx.translate(CX, GROUND); ctx.rotate(game.lean); ctx.translate(-CX, -GROUND);
        game.blocks.forEach((block, index) => {
          const wobble = reducedMotion || game.state === "intro" ? 0 :
            Math.sin(performance.now() / 170 + index * .85 + game.wobbleSeed) *
            clamp(game.stability.risk, 0, 1) * .012;
          drawHouse(block, GROUND + block.bottom, wobble, false);
        });
        ctx.restore();
      }

      function drawCollapsed() {
        for (const block of game.collapseBodies) {
          ctx.save();
          ctx.translate(block.visualX, block.visualY);
          ctx.rotate(block.rotation);
          drawHouseShape(block, -block.w / 2, -block.h / 2, false);
          ctx.restore();
        }
      }

      function drawActive() {
        const stability = game.previewStability;
        ctx.save();
        ctx.shadowColor = stability.failed || stability.risk > .82 ? "rgba(232,92,84,.72)" :
          stability.risk > .48 ? "rgba(255,182,71,.72)" : "rgba(53,169,111,.7)";
        ctx.shadowBlur = 22;
        drawHouse(game.active, GROUND + game.active.bottom, 0, true);
        ctx.restore();
        const bottom = GROUND + game.active.bottom;
        ctx.save();
        ctx.translate(game.active.x, bottom - game.active.h - 28);
        ctx.fillStyle = "rgba(36,53,47,.78)";
        roundRect(-35, -13, 70, 27, 13); ctx.fill();
        ctx.fillStyle = palette.cream;
        ctx.font = '500 14px "Microsoft YaHei UI", sans-serif';
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("移一移", 0, 1);
        ctx.beginPath(); ctx.moveTo(-6,14); ctx.lineTo(0,20); ctx.lineTo(6,14); ctx.fill();
        ctx.restore();
      }

      function drawGuide() {
        if (!game.guides || !game.active) return;
        const below = game.blocks[game.blocks.length - 1];
        const overlap = intersect(below ? span(below) : BASE_SPAN, span(game.active));
        const topY = GROUND - towerHeight();
        const activeBottom = GROUND + game.active.bottom + game.active.h;
        ctx.save();
        ctx.setLineDash([8,9]); ctx.lineWidth = 2; ctx.strokeStyle = "rgba(36,53,47,.24)";
        ctx.beginPath(); ctx.moveTo(game.active.x, activeBottom + 5); ctx.lineTo(game.active.x, topY + 6); ctx.stroke();
        ctx.setLineDash([]);
        if (overlap.width > 0) {
          ctx.fillStyle = game.previewStability.failed || game.previewStability.risk > .82 ? "rgba(232,92,84,.42)" :
            game.previewStability.risk > .48 ? "rgba(255,194,67,.46)" : "rgba(53,169,111,.42)";
          roundRect(overlap.left, topY - 2, overlap.width, 7, 4); ctx.fill();
        }
        const comX = game.previewStability.totalCom || CX;
        const comY = topY - game.active.h - 10;
        ctx.fillStyle = "rgba(36,53,47,.22)";
        ctx.beginPath(); ctx.arc(comX, comY, 13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = palette.cream;
        ctx.beginPath(); ctx.arc(comX, comY, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = palette.orange;
        ctx.beginPath(); ctx.arc(comX, comY, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      function drawHouse(block, bottomY, rotation, active) {
        ctx.save();
        ctx.translate(block.x, bottomY); ctx.rotate(rotation);
        drawHouseShape(block, -block.w / 2, -block.h, active);
        ctx.restore();
      }

      function drawHouseShape(block, left, top, active) {
        const { w: width, h: height, look } = block;
        const radius = Math.min(10, height * .2);
        const roofHeight = Math.min(13, height * .22);
        ctx.save();
        ctx.fillStyle = "rgba(30,62,45,.17)";
        roundRect(left + 5, top + 7, width, height, radius); ctx.fill();
        ctx.fillStyle = active ? "rgba(255,255,255,.3)" : "rgba(255,255,255,.14)";
        roundRect(left, top, width, height, radius); ctx.fill();
        ctx.fillStyle = look.wall;
        roundRect(left, top, width, height - 3, radius); ctx.fill();
        ctx.fillStyle = look.shade;
        roundRect(left, top + height - 12, width, 9, 5); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.16)";
        roundRect(left + 7, top + 5, width - 14, 4, 2); ctx.fill();
        ctx.fillStyle = look.roof;
        ctx.beginPath();
        ctx.moveTo(left + 7, top + roofHeight); ctx.lineTo(left + 21, top + 5);
        ctx.lineTo(left + width - 21, top + 5); ctx.lineTo(left + width - 7, top + roofHeight);
        ctx.closePath(); ctx.fill();

        const windowY = top + roofHeight + 10;
        const windowSize = Math.max(10, Math.min(14, height * .2));
        const gap = Math.max(8, width * .055);
        const signWidth = Math.min(62, width * .34);
        const windowsWidth = block.windows * windowSize + (block.windows - 1) * gap;
        const sideSpace = Math.max(8, (width - windowsWidth - signWidth) / 3);
        let windowX = left + sideSpace;
        for (let i = 0; i < block.windows; i++) {
          ctx.fillStyle = "rgba(255,250,231,.34)";
          roundRect(windowX - 2, windowY - 2, windowSize + 4, windowSize + 4, 4); ctx.fill();
          ctx.fillStyle = look.sill;
          if (block.style === 1) {
            ctx.beginPath(); ctx.arc(windowX + windowSize / 2, windowY + windowSize / 2, windowSize / 2, 0, Math.PI * 2); ctx.fill();
          } else {
            roundRect(windowX, windowY, windowSize, windowSize, 2.5); ctx.fill();
          }
          ctx.strokeStyle = "rgba(65,78,70,.22)"; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(windowX + windowSize / 2, windowY + 1); ctx.lineTo(windowX + windowSize / 2, windowY + windowSize - 1); ctx.stroke();
          windowX += windowSize + gap;
        }

        const signX = left + width - sideSpace - signWidth + 2;
        const signY = top + roofHeight + 8;
        const signH = Math.min(height - roofHeight - 15, 34);
        ctx.fillStyle = "rgba(255,250,235,.9)";
        roundRect(signX, signY, signWidth, signH, 5); ctx.fill();
        ctx.fillStyle = palette.ink;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.font = `500 ${Math.max(20, Math.min(27, signH * .62))}px "Microsoft YaHei UI", sans-serif`;
        ctx.fillText(block.name.hanzi, signX + signWidth / 2, signY + signH * .42);
        ctx.fillStyle = palette.inkSoft;
        ctx.font = `400 ${Math.max(10, Math.min(12, signH * .28))}px "Segoe UI", sans-serif`;
        ctx.fillText(block.name.pinyin, signX + signWidth / 2, signY + signH * .78);

        if (block.style === 2 && width > 150) {
          ctx.fillStyle = look.sill;
          const awningY = top + roofHeight + 4;
          for (let i = 0; i < 7; i += 2) {
            const stripeW = (width - 26) / 7;
            ctx.beginPath();
            ctx.moveTo(left + 13 + stripeW * i, awningY);
            ctx.lineTo(left + 13 + stripeW * (i + 1), awningY);
            ctx.lineTo(left + 13 + stripeW * (i + .72), awningY + 7);
            ctx.lineTo(left + 13 + stripeW * (i + .25), awningY + 7);
            ctx.closePath(); ctx.fill();
          }
        }

        const doorWidth = Math.min(18, width * .12);
        ctx.fillStyle = colorMix(look.shade, "#2d332f", .36);
        roundRect(left + width / 2 - doorWidth / 2, top + height - 23, doorWidth, 13, 4); ctx.fill();
        ctx.restore();
      }

      function colorMix(hexA, hexB, amount) {
        const parse = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
        const a = parse(hexA), b = parse(hexB);
        const mixed = a.map((v, i) => Math.round(lerp(v, b[i], amount)));
        return `rgb(${mixed[0]},${mixed[1]},${mixed[2]})`;
      }

      function drawParticles() {
        for (const p of game.particles) {
          const alpha = 1 - p.age / p.life;
          ctx.save(); ctx.globalAlpha = Math.max(0, alpha);
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }
      function drawConfetti() {
        for (const p of game.confetti) {
          ctx.save();
          ctx.globalAlpha = clamp((p.life - p.age) / .35, 0, 1);
          ctx.translate(p.x, p.y); ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
          ctx.restore();
        }
      }
      function roundRect(x, y, width, height, radius) {
        const r = Math.min(radius, Math.abs(width) / 2, Math.abs(height) / 2);
        ctx.beginPath();
        ctx.moveTo(x + r, y); ctx.lineTo(x + width - r, y);
        ctx.quadraticCurveTo(x + width, y, x + width, y + r);
        ctx.lineTo(x + width, y + height - r);
        ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
        ctx.lineTo(x + r, y + height);
        ctx.quadraticCurveTo(x, y + height, x, y + height - r);
        ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
      }

      function updateHud() {
        floorCountEl.textContent = String(game.floor);
        bestFloorEl.textContent = `最高 ${game.best} 层`;
        startBestEl.textContent = `最高纪录：${game.best} 层`;
        updateBalanceUi(game.state === "playing" ? game.previewStability : game.stability);
      }
      function updateBalanceUi(stability) {
        const balance = clamp(stability.balance || 0, -1.1, 1.1);
        balanceNeedleEl.style.left = `${clamp(50 + balance * 44, 5, 95)}%`;
        const message = balanceMessage(stability);
        balanceLabelEl.textContent = message.label;
        if (message.label !== lastBalanceLabel) {
          lastBalanceLabel = message.label;
          balanceNeedleEl.style.borderColor = message.level === "danger" ? "var(--danger)" :
            message.level === "warn" ? "var(--orange-dark)" : "var(--green-dark)";
        }
      }
      function balanceMessage(stability) {
        if (stability.failed) return { label: "要倒了", spoken: "重心跑到外面了，要倒了", level: "danger" };
        if (stability.risk > .78) return { label: "很危险", spoken: "重心很危险，往中间移一点", level: "danger" };
        if (stability.risk > .48) return { label: "有点晃", spoken: "有点晃，慢慢往中间移", level: "warn" };
        return { label: "很稳", spoken: "重心很稳", level: "good" };
      }
      function setStatus(text) { statusTextEl.textContent = text; }
      function announce(text) {
        screenReaderStatus.textContent = "";
        setTimeout(() => { screenReaderStatus.textContent = text; }, 20);
      }
      function ensureAudio() {
        if (!game.sound) return;
        try {
          if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
          if (audioContext.state === "suspended") audioContext.resume();
          voicePack.connect(audioContext);
        } catch { audioContext = null; }
      }
      function tone(frequency, duration, delay = 0, type = "sine", volume = .035) {
        if (!game.sound) return;
        ensureAudio();
        if (!audioContext) return;
        const started = audioContext.currentTime + delay;
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, started);
        gain.gain.setValueAtTime(0, started);
        gain.gain.linearRampToValueAtTime(volume, started + .012);
        gain.gain.exponentialRampToValueAtTime(.001, started + duration);
        oscillator.connect(gain); gain.connect(audioContext.destination);
        oscillator.start(started); oscillator.stop(started + duration + .02);
      }
      function collapseSound() {
        if (!game.sound) return;
        ensureAudio();
        if (!audioContext) return;
        const start = audioContext.currentTime;
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(190, start);
        osc.frequency.exponentialRampToValueAtTime(58, start + .48);
        gain.gain.setValueAtTime(.08, start);
        gain.gain.exponentialRampToValueAtTime(.001, start + .5);
        osc.connect(gain); gain.connect(audioContext.destination);
        osc.start(start); osc.stop(start + .52);
      }

      function getPad() {
        if (!navigator.getGamepads) {
          if (lastPadConnected) setPadConnection(false);
          return null;
        }
        const pads = Array.from(navigator.getGamepads()).filter(Boolean);
        if (!pads.length) {
          if (lastPadConnected) setPadConnection(false);
          return null;
        }
        activePad = pads.find(p => p.id.toLowerCase().includes("xbox")) || pads[0];
        const actuator = getVibrationActuator(activePad);
        hapticState.supported = Boolean(actuator);
        hapticState.effects = Array.from(actuator?.effects || []);
        if (!lastPadConnected) setPadConnection(true, activePad.id);
        return activePad;
      }
      function setPadConnection(connected, id = "") {
        lastPadConnected = connected;
        padStatusEl.classList.toggle("is-connected", connected);
        if (!connected) {
          padStatusTextEl.textContent = "按一下手柄连接";
          hapticState.supported = false;
          return;
        }
        const controllerName = id.toLowerCase().includes("xbox") ? "Xbox 手柄已连接" : "手柄已连接";
        const actuator = getVibrationActuator(activePad);
        padStatusTextEl.textContent = controllerName + (actuator ? " · 震动可用" : " · 浏览器不支持震动");
      }

      function getVibrationActuator(pad) {
        return pad?.vibrationActuator || pad?.hapticActuators?.[0] || null;
      }

      function getVibrationState() {
        return {
          supported: hapticState.supported,
          effects: hapticState.effects,
          lastEffect: hapticState.lastEffect,
          lastResult: hapticState.lastResult,
          lastError: hapticState.lastError,
          attempts: hapticState.attempts
        };
      }

      async function vibrate(weakMagnitude, strongMagnitude, duration) {
        const pad = activePad || getPad();
        const actuator = getVibrationActuator(pad);
        hapticState.attempts += 1;
        hapticState.supported = Boolean(actuator);
        hapticState.effects = Array.from(actuator?.effects || []);
        if (!actuator || typeof actuator.playEffect !== "function") {
          hapticState.lastResult = "unsupported";
          hapticState.lastError = "This browser did not expose a gamepad vibration actuator.";
          return false;
        }

        const availableEffects = hapticState.effects;
        const preferredEffect = availableEffects.includes("dual-rumble")
          ? "dual-rumble"
          : availableEffects.includes("trigger-rumble")
            ? "trigger-rumble"
            : availableEffects.at(0) || "dual-rumble";
        const parameters = {
          duration,
          startDelay: 0,
          weakMagnitude,
          strongMagnitude,
          leftTrigger: strongMagnitude,
          rightTrigger: strongMagnitude
        };
        hapticState.lastEffect = preferredEffect;
        try {
          const result = await actuator.playEffect(preferredEffect, parameters);
          hapticState.lastResult = result ?? "complete";
          hapticState.lastError = null;
          return result !== false;
        } catch (error) {
          hapticState.lastResult = "failed";
          hapticState.lastError = error?.message || String(error);
          if (typeof actuator.pulse === "function") {
            try {
              const pulsed = await actuator.pulse(strongMagnitude, duration);
              hapticState.lastEffect = "pulse";
              hapticState.lastResult = pulsed ?? "complete";
              return pulsed !== false;
            } catch (pulseError) {
              hapticState.lastError = pulseError?.message || String(pulseError);
            }
          }
          return false;
        }
      }
      function padPressed(index) {
        const pad = getPad();
        return Boolean(pad?.buttons[index]?.pressed || (pad?.buttons[index]?.value || 0) > .5);
      }
      function edgePressed(index) {
        const pressed = padPressed(index);
        const previous = Boolean(padEdges.get(index));
        padEdges.set(index, pressed);
        return pressed && !previous;
      }
      function keyboardEdge(code) {
        if (!keyboardEdges.has(code)) return false;
        keyboardEdges.delete(code);
        return true;
      }

      function processActions() {
        const place = edgePressed(0) || edgePressed(7) || keyboardEdge("Space") || keyboardEdge("Enter");
        const undo = edgePressed(1) || keyboardEdge("KeyZ");
        const guides = edgePressed(2) || keyboardEdge("KeyC");
        const prompt = edgePressed(3) || keyboardEdge("KeyH");
        const recenter = edgePressed(5) || edgePressed(11) || keyboardEdge("KeyF");
        const pause = edgePressed(9) || keyboardEdge("KeyP");
        const restart = keyboardEdge("KeyR");
        if (restart) { startGame(); return; }
        if (pause) {
          if (["playing", "paused"].includes(game.state)) togglePause();
          return;
        }
        if (game.state === "intro") {
          if (place) startGame();
          return;
        }
        if (game.state === "gameover") {
          if (place) startGame();
          return;
        }
        if (game.state === "paused") {
          if (place) togglePause();
          return;
        }
        if (game.state !== "playing") return;
        if (place) dropPiece();
        if (undo) undoFloor();
        if (guides) toggleGuides();
        if (prompt) hearStatus();
        if (recenter) recenterPiece();
      }

      function frame(now) {
        const dt = clamp((now - game.lastTime) / 1000, .001, .034);
        game.lastTime = now;
        getPad();
        processActions();
        update(dt, now);
        draw();
        requestAnimationFrame(frame);
      }

      window.addEventListener("gamepadconnected", event => {
        activePad = event.gamepad;
        setPadConnection(true, event.gamepad.id);
        setStatus("Xbox 手柄已连接");
        tone(650, .07, 0, "sine", .03);
        vibrate(.18, .32, 100);
      });
      window.addEventListener("gamepaddisconnected", () => {
        activePad = null;
        setPadConnection(false);
        setStatus("手柄断开了，也可以使用键盘");
      });
      window.addEventListener("keydown", event => {
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) event.preventDefault();
        if (event.code === "ArrowLeft" || event.code === "KeyA") keys.left = true;
        if (event.code === "ArrowRight" || event.code === "KeyD") keys.right = true;
        if (["Space", "Enter", "KeyZ", "KeyC", "KeyH", "KeyF", "KeyP", "KeyR"].includes(event.code) && !event.repeat) {
          keyboardEdges.add(event.code);
        }
      });
      window.addEventListener("keyup", event => {
        if (event.code === "ArrowLeft" || event.code === "KeyA") keys.left = false;
        if (event.code === "ArrowRight" || event.code === "KeyD") keys.right = false;
      });

      canvas.addEventListener("pointerdown", event => {
        if (game.state !== "playing" || !game.active) return;
        game.pointerId = event.pointerId;
        canvas.setPointerCapture?.(event.pointerId);
        moveFromPointer(event);
      });
      canvas.addEventListener("pointermove", event => {
        if (game.pointerId === event.pointerId) moveFromPointer(event);
      });
      canvas.addEventListener("pointerup", event => {
        if (game.pointerId !== event.pointerId) return;
        game.pointerId = null;
        if (game.state === "playing") dropPiece();
      });
      canvas.addEventListener("pointercancel", () => { game.pointerId = null; });
      function moveFromPointer(event) {
        if (!game.active) return;
        const rect = canvas.getBoundingClientRect();
        const designX = (event.clientX - rect.left) / rect.width * W;
        game.active.x = clamp(designX, 92, 908);
      }

      startButton.addEventListener("click", startGame);
      restartButton.addEventListener("click", startGame);
      resumeButton.addEventListener("click", togglePause);
      soundButton.addEventListener("click", toggleSound);
      window.__towerGame = {
        getState() {
          const top = game.blocks[game.blocks.length - 1];
          return {
            state: game.state,
            floor: game.floor,
            activeX: game.active?.x ?? null,
            activeHouseId: game.active?.id ?? null,
            topX: top?.x ?? null,
            previewRisk: game.previewStability.risk,
            vibration: getVibrationState()
          };
        }
      };
      window.__towerAudio = {
        getState() {
          return {
            soundEnabled: game.sound,
            music: backgroundMusic.getState(),
            voice: voicePack.getState()
          };
        }
      };

      window.addEventListener("mikuo:toggle-sound", toggleSound);
      window.addEventListener("mikuo:vibration-test", () => vibrate(.24, .38, 160));
      window.addEventListener("mikuo:pause-request", () => {
        if (game.state === "playing") togglePause();
      });
      window.addEventListener("mikuo:resume-request", () => {
        if (game.state === "paused") togglePause();
      });
      const observer = new ResizeObserver(resize);
      observer.observe(canvas);
      resize();
      updateHud();
      requestAnimationFrame(frame);

      window.openai?.setWidgetState?.({
        modelContent: {
          game: "稳稳盖高楼", currentFloor: 0,
          controls: "左摇杆移动，A放下，B收回，X重心线，Y语音提示"
        },
        privateContent: { bestFloor: game.best }
      }).catch?.(() => {});
    })();
  



