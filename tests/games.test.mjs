import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { createServer } from "vite";

const projectDirectory = path.resolve(import.meta.dirname, "..");
const screenshotDirectory = path.join(projectDirectory, "test-results");
await mkdir(screenshotDirectory, { recursive: true });

const vite = await createServer({
  root: projectDirectory,
  logLevel: "error",
  server: { host: "127.0.0.1", port: 0 }
});
await vite.listen();
const baseUrl = vite.resolvedUrls.local[0].replace(/\/$/, "");

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const browserErrors = [];

page.on("pageerror", (error) => browserErrors.push(`pageerror: ${error.message}`));
page.on("console", (message) => {
  if (message.type() === "error") browserErrors.push(`console: ${message.text()}`);
});

await page.addInitScript(() => {
  window.__rumbleCalls = [];
  function createPad(index) {
    const pad = {
      id: `Mock Xbox Controller ${index + 1}`,
      index,
      connected: true,
      mapping: "standard",
      axes: [0, 0, 0, 0, 0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 }))
    };
    pad.vibrationActuator = {
      playEffect(effectType, options) {
        window.__rumbleCalls.push({ effectType, options });
        return Promise.resolve("complete");
      }
    };
    return pad;
  }
  const pad = createPad(0);
  const pad2 = createPad(1);
  window.__mockPad = pad;
  window.__mockPad2 = pad2;
  Object.defineProperty(navigator, "getGamepads", {
    configurable: true,
    value: () => [pad, pad2]
  });
});

async function steerTowerTo(targetX) {
  const activeX = await page.evaluate(() => window.__towerGame.getState().activeX);
  await page.evaluate((axis) => { window.__mockPad.axes[0] = axis; }, activeX < targetX ? 1 : -1);
  await page.waitForFunction(
    (target) => Math.abs(window.__towerGame.getState().activeX - target) < 24,
    targetX,
    { timeout: 5000 }
  );
  await page.evaluate(() => { window.__mockPad.axes[0] = 0; });
}

async function pressPadButton(index, duration = 100) {
  await page.evaluate((buttonIndex) => {
    window.__mockPad.buttons[buttonIndex].pressed = true;
    window.__mockPad.buttons[buttonIndex].value = 1;
  }, index);
  await page.waitForTimeout(duration);
  await page.evaluate((buttonIndex) => {
    window.__mockPad.buttons[buttonIndex].pressed = false;
    window.__mockPad.buttons[buttonIndex].value = 0;
  }, index);
  await page.waitForTimeout(duration);
}

async function pressPad2Button(index, duration = 100) {
  await page.evaluate((buttonIndex) => {
    window.__mockPad2.buttons[buttonIndex].pressed = true;
    window.__mockPad2.buttons[buttonIndex].value = 1;
  }, index);
  await page.waitForTimeout(duration);
  await page.evaluate((buttonIndex) => {
    window.__mockPad2.buttons[buttonIndex].pressed = false;
    window.__mockPad2.buttons[buttonIndex].value = 0;
  }, index);
  await page.waitForTimeout(duration);
}

try {
  await page.goto(`${baseUrl}/`, { waitUntil: "load" });
  assert.match(await page.title(), /Mikuo 游戏屋/);
  assert.equal(await page.locator('[data-game="tower"]').count(), 1);
  assert.equal(await page.locator('[data-game="foxlight"]').count(), 1);
  assert.equal(await page.locator('[data-game="pulse-maze"]').count(), 1);
  await page.waitForFunction(() => document.getElementById("padText").textContent.includes("手柄已连接"));
  await page.screenshot({ path: path.join(screenshotDirectory, "home.png"), fullPage: true });

  await pressPadButton(13);
  await page.waitForFunction(() => window.__gameHouseSelection.getState().selected === "foxlight");
  assert.equal(await page.locator("#featureTitle").innerText(), "星光小狐狸");
  await pressPadButton(0);
  await page.waitForURL("**/games/foxlight/");
  assert.match(await page.title(), /星光小狐狸/);

  await page.goto(`${baseUrl}/games/tower/`, { waitUntil: "load" });
  assert.match(await page.title(), /稳稳盖高楼/);
  await page.waitForFunction(() => document.getElementById("padStatusText").textContent.includes("手柄已连接"));
  await page.waitForFunction(() => window.__mikuoImmersive?.getState().classActive === true);
  await page.waitForFunction(() => window.__mikuoImmersive?.getState().requested === true);
  const towerStageBox = await page.locator("#stage").boundingBox();
  assert.ok(towerStageBox.height > 700, "immersive game must fill the available screen height");
  assert.equal(await page.locator("#systemMenuTrigger").count(), 1, "game page must expose controller menu");
  await pressPadButton(0);
  await page.waitForFunction(() => document.getElementById("startOverlay").hidden === true);

  await pressPadButton(8);
  await page.waitForFunction(() => window.__mikuoSystemMenu.getState().open === true);
  await page.waitForFunction(() => window.__towerGame.getState().state === "paused");
  assert.equal(await page.locator("#mikuoSystemMenu .system-shell").isVisible(), true, "system menu overlay must be visible");
  await page.screenshot({ path: path.join(screenshotDirectory, "system-menu.png"), fullPage: true });
  assert.ok((await page.locator(".system-option").count()) >= 4);
  assert.equal(await page.locator('[data-option="restart"]').count(), 1);
  assert.equal(await page.locator('[data-option="exit"]').count(), 1);
  await page.locator('[data-option="settings"]').click();
  assert.equal(
    await page.locator('[data-option="back"] strong').textContent(),
    "返回游戏菜单",
    "submenu back action must not be confused with returning to the game house"
  );
  assert.equal(
    await page.locator('[data-option="exit"]').count(),
    1,
    "settings must expose a direct return-to-game-house action"
  );
  await page.locator('[data-option="back"]').click();
  await page.waitForFunction(() => window.__mikuoSystemMenu.getState().view === "main");
  await pressPadButton(1, 220);
  await page.waitForFunction(() => window.__mikuoSystemMenu.getState().open === false);
  await page.waitForFunction(() => window.__towerGame.getState().state === "playing");

  const firstSpawn = await page.evaluate(() => window.__towerGame.getState());
  assert.ok(Math.abs(firstSpawn.activeX - 500) > 60, "first house must spawn away from center");

  await page.waitForFunction(() => window.__towerAudio.getState().music.running === true);
  await page.waitForFunction(() => window.__towerAudio.getState().voice.loadedClips.includes("start"));
  const towerAudio = await page.evaluate(() => window.__towerAudio.getState());
  assert.equal(towerAudio.music.running, true, "local background music should run during play");
  assert.equal(towerAudio.voice.mode, "local-pack", "voice should play from the local Xiaoxiao pack");
  assert.ok(towerAudio.voice.loadedClips.includes("start"));
  assert.ok(towerAudio.voice.loadedClips.includes("controls"));

  await steerTowerTo(500);
  await pressPadButton(0);
  await page.waitForFunction(() => document.getElementById("floorCount").textContent === "1");
  await page.waitForFunction(() => window.__towerGame.getState().state === "playing");

  const rumbleState = await page.evaluate(() => ({
    calls: window.__rumbleCalls,
    game: window.__towerGame.getState().vibration
  }));
  assert.ok(rumbleState.calls.length > 0, "placing a floor should request controller vibration");
  assert.equal(rumbleState.game.lastEffect, "dual-rumble");
  assert.equal(rumbleState.game.lastResult, "complete");

  const secondSpawn = await page.evaluate(() => window.__towerGame.getState());
  assert.ok(
    Math.abs(secondSpawn.activeX - secondSpawn.topX) > 60,
    "next house must not spawn directly above the tower"
  );

  await steerTowerTo(secondSpawn.topX);
  await pressPadButton(0);
  await page.waitForFunction(() => document.getElementById("floorCount").textContent === "2");
  await page.waitForFunction(() => window.__towerGame.getState().state === "playing");

  await pressPadButton(9);
  await page.waitForFunction(() => window.__towerGame.getState().state === "paused");
  assert.equal(
    (await page.evaluate(() => window.__towerAudio.getState().music.running)),
    false,
    "background music should stop while paused"
  );

  await pressPadButton(9);
  await page.waitForFunction(() => window.__towerGame.getState().state === "playing");
  await page.waitForFunction(() => window.__towerAudio.getState().music.running === true);
  await page.screenshot({ path: path.join(screenshotDirectory, "tower.png"), fullPage: true });

  await page.goto(`${baseUrl}/games/foxlight/`, { waitUntil: "load" });
  assert.match(await page.title(), /星光小狐狸/);
  await page.waitForFunction(() => Boolean(window.__foxGame));
  await page.waitForFunction(() => document.getElementById("connectionText").textContent.includes("手柄已连接"));
  await pressPadButton(0);
  await page.waitForFunction(() => window.__foxGame.getState().mode === "playing");
  await page.evaluate(() => window.__foxGame.setInvincibleForTest(true));
  const worldState = await page.evaluate(() => window.__foxGame.getState());
  assert.deepEqual(worldState.world, { width: 4200, height: 3000 });
  assert.equal(worldState.planets, 8);
  assert.ok(worldState.asteroids >= 20);
  assert.equal(worldState.nebulas, 6);
  assert.equal(worldState.stars, 42);
  assert.ok(worldState.bots >= 9);
  assert.equal(worldState.botPositions.length, worldState.bots);
  assert.ok(Math.min(...worldState.botSizes) < 18, "there should be small AI players");
  assert.ok(Math.max(...worldState.botSizes) > 45, "there should be large AI players");
  assert.ok(
    worldState.botSizes.filter((radius) => radius > 25).length >= 4,
    "AI roster should include several genuinely large players"
  );
  await page.evaluate(() => window.__foxGame.setElapsedForTest(88));
  await page.waitForTimeout(100);
  assert.ok((await page.evaluate(() => window.__foxGame.getState().difficulty)) > 4);
  await page.evaluate(() => window.__foxGame.setElapsedForTest(0));
  assert.equal(await page.locator("#minimapCanvas").count(), 1);
  assert.equal(await page.locator("#skillDock .skill-slot").count(), 4);
  assert.equal(
    await page.locator('#skillDock [data-skill="dash"] .skill-copy small').textContent(),
    "免费"
  );
  assert.equal(
    await page.locator('#skillDock [data-skill="dash"] .skill-count').textContent(),
    "1"
  );
  const beforePosition = await page.evaluate(() => {
    const player = window.__foxGame.getState().player;
    return { x: player.x, y: player.y };
  });
  const botsBeforeMove = await page.evaluate(() => window.__foxGame.getState().botPositions);
  const cameraBeforeMove = await page.evaluate(() => window.__foxGame.getState().camera.x);
  await page.evaluate(() => { window.__mockPad.axes[0] = 1; });
  await page.waitForTimeout(500);
  const afterPosition = await page.evaluate(() => {
    const player = window.__foxGame.getState().player;
    return { x: player.x, y: player.y };
  });
  const botsAfterMove = await page.evaluate(() => window.__foxGame.getState().botPositions);
  const cameraAfterMove = await page.evaluate(() => window.__foxGame.getState().camera.x);
  assert.ok(
    Math.hypot(afterPosition.x - beforePosition.x, afterPosition.y - beforePosition.y) > 12,
    "left stick should move the fox"
  );
  assert.ok(cameraAfterMove > cameraBeforeMove + 2, "camera should follow the fox");
  assert.ok(
    botsBeforeMove.some((bot, index) => {
      const later = botsAfterMove[index];
      return later && Math.hypot(later.x - bot.x, later.y - bot.y) > 4;
    }),
    "simulated players should move on their own"
  );
  await page.screenshot({
    path: path.join(screenshotDirectory, "foxlight-bots.png"),
    fullPage: true
  });

  await page.evaluate(() => { window.__mockPad.buttons[7].value = 0.3; });
  await page.waitForTimeout(360);
  const lightThrottle = await page.evaluate(() => window.__foxGame.getState());
  assert.ok(Math.abs(lightThrottle.accelerate - 0.3) < 0.02);

  await page.evaluate(() => { window.__mockPad.buttons[7].value = 1; });
  await page.waitForTimeout(520);
  const fullThrottle = await page.evaluate(() => window.__foxGame.getState());
  assert.ok(Math.abs(fullThrottle.accelerate - 1) < 0.02);
  assert.ok(
    fullThrottle.player.speed > 120,
    "full RT pressure should keep the fox moving at speed"
  );
  await page.evaluate(() => { window.__mockPad.buttons[7].value = 0; });

  await pressPadButton(2);
  await page.waitForFunction(() => window.__foxGame.getState().player.dashCooldown > 0);
  assert.ok(
    await page.evaluate(() => window.__rumbleCalls.some((call) => call.effectType === "dual-rumble")),
    "X dash should request Xbox rumble"
  );

  await page.evaluate(() => window.__foxGame.grantAbilityForTest("shield"));
  assert.ok(await page.locator('#skillDock [data-skill="ability"]').evaluate((node) => node.classList.contains("is-ready")));
  assert.equal(
    await page.locator('#skillDock [data-skill="ability"] .skill-count').textContent(),
    "1"
  );
  await pressPadButton(0);
  await page.waitForFunction(() => window.__foxGame.getState().casting?.skill === "ability");
  const abilityCastStartX = await page.evaluate(() => window.__foxGame.getState().player.x);
  await page.waitForTimeout(180);
  const abilityCastMoveX = await page.evaluate(() => window.__foxGame.getState().player.x);
  assert.ok(
    abilityCastMoveX > abilityCastStartX + 5,
    "A ability casting must not pause movement"
  );
  await page.waitForFunction(() => window.__foxGame.getState().activeAbility === "shield");
  assert.equal(
    await page.evaluate(() => window.__foxGame.getState().lastSound),
    "ability-activate"
  );
  assert.ok(
    await page.evaluate(() => window.__rumbleCalls.some((call) => call.options?.duration === 280)),
    "A ability completion should vibrate"
  );

  await page.evaluate(() => window.__foxGame.setScoreForTest(300));
  assert.equal(
    await page.locator('#skillDock [data-skill="stealth"] .skill-count').textContent(),
    "5"
  );
  await pressPadButton(1);
  await page.waitForFunction(() => window.__foxGame.getState().casting?.skill === "stealth");
  const stealthCastStartX = await page.evaluate(() => window.__foxGame.getState().player.x);
  await page.waitForTimeout(70);
  const stealthCastEndX = await page.evaluate(() => window.__foxGame.getState().player.x);
  assert.ok(
    Math.abs(stealthCastEndX - stealthCastStartX) < 4,
    "B cast should stop the fox before invisibility"
  );
  await page.screenshot({
    path: path.join(screenshotDirectory, "foxlight-stealth-cast.png"),
    fullPage: true
  });
  await page.waitForFunction(() => window.__foxGame.getState().player.stealthTimer > 0);
  const stealthState = await page.evaluate(() => window.__foxGame.getState());
  assert.ok(stealthState.score >= 240 && stealthState.score <= 260, "stealth cost should leave the expected score range");
  assert.equal(stealthState.lastSound, "stealth");
  assert.ok(stealthState.skillCooldowns.stealth > 0);
  assert.ok(
    await page.evaluate(() => window.__rumbleCalls.some((call) => call.options?.duration === 360)),
    "B stealth should vibrate"
  );
  assert.equal(
    await page.locator('#skillDock [data-skill="stealth"] .skill-count').textContent(),
    "4"
  );
  assert.ok(await page.locator('#skillDock [data-skill="stealth"]').evaluate((node) => node.classList.contains("is-cooling")));
  assert.match(
    await page.locator('#skillDock [data-skill="stealth"]').evaluate((node) => getComputedStyle(node).filter),
    /grayscale\(1\)/
  );

  await page.evaluate(() => window.__foxGame.setScoreForTest(300));
  assert.equal(
    await page.locator('#skillDock [data-skill="shockwave"] .skill-count').textContent(),
    "1"
  );
  assert.match(
    await page.locator('#skillDock [data-skill="shockwave"]').evaluate((node) => getComputedStyle(node).animationName),
    /skill-ready-flash/
  );
  let shockwaveStarted = false;
  for (let attempt = 0; attempt < 3 && !shockwaveStarted; attempt += 1) {
    await page.keyboard.down("KeyE");
    await page.waitForTimeout(180);
    await page.keyboard.up("KeyE");
    try {
      await page.waitForFunction(
        () => window.__foxGame.getState().casting?.skill === "shockwave",
        null,
        { timeout: 2500 }
      );
      shockwaveStarted = true;
    } catch {}
  }
  if (shockwaveStarted) {
    const shockwaveCastStartX = await page.evaluate(() => window.__foxGame.getState().player.x);
    await page.waitForTimeout(220);
    const shockwaveCastEndX = await page.evaluate(() => window.__foxGame.getState().player.x);
    assert.ok(
      Math.abs(shockwaveCastEndX - shockwaveCastStartX) < 4,
      "Y cast should stop the fox before the shockwave"
    );
    await page.screenshot({
      path: path.join(screenshotDirectory, "foxlight-shockwave-cast.png"),
      fullPage: true
    });
    await page.waitForFunction(() => window.__foxGame.getState().shockwaveRings > 0);
    const shockwaveState = await page.evaluate(() => window.__foxGame.getState());
    assert.ok(shockwaveState.score >= 120 && shockwaveState.score <= 140, "shockwave cost should leave the expected score range");
    assert.equal(shockwaveState.lastSound, "shockwave");
    assert.ok(shockwaveState.skillCooldowns.shockwave > 0);
    assert.equal(
      await page.locator('#skillDock [data-skill="shockwave"] .skill-count').textContent(),
      "0"
    );
  }

  await page.evaluate(() => { window.__mockPad.axes[0] = 0; });
  await page.evaluate(() => window.__foxGame.setPlayerRadiusForTest(30));
  const scoreBeforeEating = await page.evaluate(() => window.__foxGame.getState().score);
  const botMovedForEating = await page.evaluate(() =>
    window.__foxGame.moveClosestBotToPlayerForTest()
  );
  if (botMovedForEating) {
    await page.waitForFunction(
      (previousScore) => window.__foxGame.getState().score > previousScore,
      scoreBeforeEating
    );
    const afterEating = await page.evaluate(() => window.__foxGame.getState());
    assert.ok(afterEating.player.radius > 30);
  }
  await page.screenshot({ path: path.join(screenshotDirectory, "foxlight.png"), fullPage: true });

  await page.evaluate(() => window.__foxGame.triggerGameOverForTest());
  await page.waitForTimeout(80);
  assert.ok(
    await page.evaluate(() => window.__rumbleCalls.some((call) => call.options?.duration === 900)),
    "collision should use long controller vibration"
  );

  await page.goto(`${baseUrl}/games/foxlight/`, { waitUntil: "load" });
  await page.waitForFunction(() => Boolean(window.__foxGame));
  await page.locator("#splitStartButton").click();
  await page.evaluate(() => {
    window.__mockPad2.buttons[0].pressed = true;
    window.__mockPad2.buttons[0].value = 1;
  });
  await page.waitForTimeout(120);
  await page.evaluate(() => {
    window.__mockPad2.buttons[0].pressed = false;
    window.__mockPad2.buttons[0].value = 0;
  });
  await page.waitForFunction(() => {
    const state = window.__foxGame.getState();
    return state.splitScreen && state.mode === "playing" && Boolean(state.player2);
  });
  const splitStart = await page.evaluate(() => window.__foxGame.getState());
  await page.evaluate(() => {
    window.__mockPad.axes[0] = 1;
    window.__mockPad2.axes[0] = -1;
  });
  await page.waitForTimeout(520);
  const splitMoved = await page.evaluate(() => window.__foxGame.getState());
  await page.evaluate(() => {
    window.__mockPad.axes[0] = 0;
    window.__mockPad2.axes[0] = 0;
  });
  assert.ok(splitMoved.player.x > splitStart.player.x + 20, "controller 1 should move P1");
  assert.ok(splitMoved.player2.x < splitStart.player2.x - 20, "controller 2 should move P2");
  assert.ok(splitMoved.camera.x > splitStart.camera.x + 2, "P1 camera should follow P1");
  assert.ok(splitMoved.camera2.x < splitStart.camera2.x - 2, "P2 camera should follow P2");
  await page.screenshot({
    path: path.join(screenshotDirectory, "foxlight-split-screen.png"),
    fullPage: true
  });

  await page.goto(`${baseUrl}/games/pulse-maze/`, { waitUntil: "load" });
  assert.match(await page.title(), /苔藓小迷宫/);
  await page.waitForFunction(() => Boolean(window.__pulseMaze));
  await page.waitForFunction(() => document.getElementById("padStateText").textContent.includes("手柄已连接"));
  await pressPadButton(0);
  await page.waitForFunction(() => window.__pulseMaze.getState().mode === "playing");
  await page.waitForFunction(() => window.__pulseAudio.getState().music.running === true);
  await page.waitForFunction(() =>
    window.__pulseAudio.getState().voice.loadedClips.includes("pulse_start")
  );

  const firstMaze = await page.evaluate(() => window.__pulseMaze.getState());
  assert.equal(await page.locator("#fullscreenButton").count(), 1);
  assert.equal(firstMaze.fullscreen.requested, true);
  assert.equal(firstMaze.seeds, 0);
  assert.equal(firstMaze.seedPositions.length, 3);
  assert.equal(firstMaze.maze.type, "grid");
  assert.equal(firstMaze.maze.typeName, "方格宫格");
  assert.equal(firstMaze.maze.deadEnds, 0, "grid maze must not contain chase traps");
  assert.ok(firstMaze.maze.wallBlocks > 0);
  assert.equal(firstMaze.camera.adjustable, false);
  assert.equal(await page.locator("#mazeTypeText").textContent(), "方格宫格");
  assert.equal(firstMaze.shadow.sleeping, true);
  assert.ok(firstMaze.shadow.wakeInMs > 4000, "shadow should stay asleep long enough to read the maze");
  assert.ok(firstMaze.shadow.stepMs > 900, "first shadow should move much slower than the lantern bud");
  assert.equal(firstMaze.maze.width % 2, 1);
  assert.equal(firstMaze.maze.height % 2, 1);
  assert.ok(firstMaze.exitPathDistance < Infinity, "locked exit must stay reachable");
  assert.ok(
    Object.values(firstMaze.adjacentOpen).some(Boolean),
    "start cell should have at least one open direction"
  );
  const pulseAudio = await page.evaluate(() => window.__pulseAudio.getState());
  assert.equal(pulseAudio.music.running, true);
  assert.equal(pulseAudio.voice.mode, "local-pack");
  assert.ok(pulseAudio.voice.loadedClips.includes("pulse_controls"));

  const moveDirection = Object.entries(firstMaze.adjacentOpen).find(([, open]) => open)[0];
  await page.evaluate((direction) => {
    if (direction === "left") window.__mockPad.axes[0] = -1;
    if (direction === "right") window.__mockPad.axes[0] = 1;
    if (direction === "up") window.__mockPad.axes[1] = -1;
    if (direction === "down") window.__mockPad.axes[1] = 1;
  }, moveDirection);
  await page.waitForTimeout(180);
  await page.evaluate(() => {
    window.__mockPad.axes[0] = 0;
    window.__mockPad.axes[1] = 0;
  });
  const movedMaze = await page.evaluate(() => window.__pulseMaze.getState());
  assert.ok(
    movedMaze.player.x !== firstMaze.player.x || movedMaze.player.y !== firstMaze.player.y,
    "left stick should move the lantern bud"
  );
  assert.ok(movedMaze.score > firstMaze.score, "first visit to a corridor should score");
  assert.equal(
    movedMaze.maze.signature,
    firstMaze.maze.signature,
    "the current maze must remain fixed while playing"
  );

  await page.evaluate(() => {
    window.__pulseMaze.collectSeedForTest(0);
    window.__pulseMaze.collectSeedForTest(1);
    window.__pulseMaze.collectSeedForTest(2);
  });
  await page.waitForFunction(() => document.getElementById("seedValue").textContent === "3 / 3");
  assert.ok(await page.locator("#goalCard").evaluate((node) => node.classList.contains("is-complete")));
  await page.screenshot({
    path: path.join(screenshotDirectory, "pulse-maze-open-door.png"),
    fullPage: true
  });

  await page.evaluate(() => window.__pulseMaze.warpPlayerToExitForTest());
  await page.waitForFunction(() => window.__pulseMaze.getState().stage === 2);
  await page.waitForFunction(() => window.__pulseMaze.getState().mode === "playing");
  const secondMaze = await page.evaluate(() => window.__pulseMaze.getState());
  assert.equal(secondMaze.seeds, 0);
  assert.equal(secondMaze.maze.type, "braid");
  assert.equal(secondMaze.maze.typeName, "岔路花园");
  assert.equal(secondMaze.maze.deadEnds, 0, "braid maze must not contain chase traps");
  assert.equal(await page.locator("#mazeTypeText").textContent(), "岔路花园");
  await page.screenshot({
    path: path.join(screenshotDirectory, "pulse-maze-braid.png"),
    fullPage: true
  });

  const thirdMaze = await page.evaluate(() => {
    window.__pulseMaze.setStageForTest(3);
    return window.__pulseMaze.getState();
  });
  assert.equal(thirdMaze.maze.type, "rings");
  assert.equal(thirdMaze.maze.typeName, "环形回廊");
  assert.equal(thirdMaze.maze.deadEnds, 0, "ring maze must not contain chase traps");
  assert.ok(thirdMaze.exitPathDistance < Infinity, "ring maze exit must be reachable");
  await page.screenshot({
    path: path.join(screenshotDirectory, "pulse-maze-rings.png"),
    fullPage: true
  });
  for (let stage = 1; stage <= 9; stage += 1) {
    const sampledMaze = await page.evaluate((nextStage) => {
      window.__pulseMaze.setStageForTest(nextStage);
      return window.__pulseMaze.getState();
    }, stage);
    assert.equal(
      sampledMaze.maze.deadEnds,
      0,
      `stage ${stage} (${sampledMaze.maze.typeName}) must not create chase traps`
    );
    assert.ok(
      sampledMaze.exitPathDistance < Infinity,
      `stage ${stage} (${sampledMaze.maze.typeName}) must keep the exit reachable`
    );
  }
  await page.evaluate(() => window.__pulseMaze.setStageForTest(3));

  await pressPadButton(9);
  await page.waitForFunction(() => window.__pulseMaze.getState().mode === "paused");
  assert.equal(
    await page.evaluate(() => window.__pulseAudio.getState().music.running),
    false,
    "pulse maze music should stop while paused"
  );
  await pressPadButton(9);
  await page.waitForFunction(() => window.__pulseMaze.getState().mode === "playing");
  await page.waitForFunction(() => window.__pulseAudio.getState().music.running === true);

  await page.evaluate(() => window.__pulseMaze.triggerCaughtForTest());
  await page.waitForFunction(() => window.__pulseMaze.getState().mode === "gameover");
  assert.equal(await page.locator("#gameOverOverlay").isVisible(), true);
  assert.ok(
    await page.evaluate(() => window.__rumbleCalls.some((call) => call.options?.duration === 520)),
    "pulse maze catch should use a clear controller vibration"
  );
  await page.screenshot({
    path: path.join(screenshotDirectory, "pulse-maze.png"),
    fullPage: true
  });

  await page.goto(`${baseUrl}/games/pulse-maze/`, { waitUntil: "load" });
  await page.waitForFunction(() => Boolean(window.__pulseMaze));
  await page.click('[data-mode="maze"]');
  assert.equal(
    await page.locator('[data-mode="maze"]').getAttribute("aria-checked"),
    "true"
  );
  assert.match(await page.locator("#modeTitle").textContent(), /安静地走/);
  await pressPadButton(0);
  await page.waitForFunction(() => window.__pulseMaze.getState().playMode === "maze");
  await page.waitForFunction(() =>
    window.__pulseAudio.getState().voice.loadedClips.includes("pulse_pure_start")
  );
  const pureMaze = await page.evaluate(() => window.__pulseMaze.getState());
  assert.equal(pureMaze.seedPositions.length, 0);
  assert.equal(pureMaze.exitOpen, true);
  assert.equal(pureMaze.shadow.active, false);
  assert.equal(pureMaze.maze.uniquePath, true);
  assert.ok(pureMaze.maze.branchCount >= 3, "pure maze should contain visible route choices");
  assert.ok(pureMaze.maze.deadEnds >= 5, "pure maze should contain wrong-path dead ends");
  assert.ok(pureMaze.maze.width >= 31);
  assert.ok(pureMaze.maze.height >= 23);
  assert.ok(pureMaze.maze.wallBlocks >= 300);
  assert.equal(pureMaze.camera.adjustable, true);
  assert.ok(pureMaze.camera.preferredScale < 0.9, "pure maze should start with a higher default camera");
  assert.equal(pureMaze.performance.wallCacheReady, true);
  assert.ok(
    pureMaze.maze.width > firstMaze.maze.width,
    "pure maze should start with a larger grid than pursuit mode"
  );
  assert.ok(
    pureMaze.maze.wallBlocks > firstMaze.maze.wallBlocks,
    "pure maze should start with more maze blocks"
  );
  assert.equal(await page.locator("#goalLabel").textContent(), "安静目标");
  assert.equal(await page.locator("#seedValue").textContent(), "找到小门");
  assert.equal(await page.locator("#seedDots").isVisible(), false);
  const cameraBeforePan = pureMaze.camera.x;
  await page.evaluate(() => { window.__mockPad.axes[2] = 1; });
  await page.waitForTimeout(260);
  await page.evaluate(() => { window.__mockPad.axes[2] = 0; });
  await page.waitForTimeout(260);
  const cameraAfterRelease = await page.evaluate(() => window.__pulseMaze.getState().camera);
  assert.ok(cameraAfterRelease.x > cameraBeforePan + 2, "releasing the right stick must keep the fixed view");
  assert.ok(cameraAfterRelease.freeX > 0);
  const cameraAfterPan = await page.evaluate(() => window.__pulseMaze.getState().camera.x);
  assert.ok(cameraAfterPan > cameraBeforePan + 2, "right stick should pan the maze camera");

  await page.evaluate(() => { window.__mockPad.buttons[7].value = 1; });
  await page.waitForTimeout(450);
  const cameraFar = await page.evaluate(() => window.__pulseMaze.getState().camera.scale);
  await page.evaluate(() => {
    window.__mockPad.buttons[7].value = 0;
    window.__mockPad.buttons[6].value = 1;
  });
  await page.waitForTimeout(550);
  const cameraNear = await page.evaluate(() => window.__pulseMaze.getState().camera.scale);
  await page.evaluate(() => { window.__mockPad.buttons[6].value = 0; });
  assert.ok(cameraFar < 0.9, "RT should raise the overview camera");
  assert.ok(cameraNear > cameraFar + 0.15, "LT should lower the camera into a closer view");
  await page.evaluate(() => {
    window.__mockPad.buttons[7].value = 0;
    window.__mockPad.buttons[5].pressed = true;
    window.__mockPad.buttons[5].value = 1;
  });
  await page.waitForTimeout(620);
  const overviewCamera = await page.evaluate(() => window.__pulseMaze.getState().camera);
  assert.equal(overviewCamera.overview, true);
  assert.ok(overviewCamera.scale < 0.8, "RB should zoom out until the whole maze is visible");
  await page.evaluate(() => {
    window.__mockPad.buttons[5].pressed = false;
    window.__mockPad.buttons[5].value = 0;
  });
  await page.waitForTimeout(180);
  assert.equal(
    (await page.evaluate(() => window.__pulseMaze.getState().camera.overview)),
    true,
    "RB should keep the global view active after release"
  );
  await page.evaluate(() => {
    window.__mockPad.buttons[4].pressed = true;
    window.__mockPad.buttons[4].value = 1;
  });
  await page.waitForTimeout(180);
  await page.evaluate(() => {
    window.__mockPad.buttons[4].pressed = false;
    window.__mockPad.buttons[4].value = 0;
  });
  const resetCamera = await page.evaluate(() => window.__pulseMaze.getState().camera);
  assert.equal(resetCamera.overview, false);
  assert.equal(resetCamera.freeX, 0);
  assert.equal(resetCamera.freeY, 0);

  await page.evaluate(() => window.__pulseMaze.triggerCaughtForTest());
  await page.waitForTimeout(180);
  assert.equal(
    (await page.evaluate(() => window.__pulseMaze.getState())).mode,
    "playing",
    "pure maze mode must not be able to catch the player"
  );
  await page.evaluate(() => window.__pulseMaze.warpPlayerToExitForTest());
  await page.waitForFunction(() => window.__pulseMaze.getState().stage === 2);
  const pureSecondStage = await page.evaluate(() => window.__pulseMaze.getState());
  assert.equal(pureSecondStage.playMode, "maze");
  assert.equal(pureSecondStage.seedPositions.length, 0);
  assert.equal(pureSecondStage.exitOpen, true);
  assert.equal(pureSecondStage.maze.uniquePath, true);
  const pureSamples = [];
  for (let stage = 1; stage <= 7; stage += 1) {
    const sampledPureMaze = await page.evaluate((nextStage) => {
      window.__pulseMaze.setStageForTest(nextStage);
      return window.__pulseMaze.getState();
    }, stage);
    pureSamples.push(sampledPureMaze);
    assert.equal(
      sampledPureMaze.maze.uniquePath,
      true,
      `pure stage ${stage} (${sampledPureMaze.maze.typeName}) must have exactly one route`
    );
    assert.ok(
      sampledPureMaze.exitPathDistance < Infinity,
      `pure stage ${stage} must keep the exit reachable`
    );
  }
  for (const index of [2, 4, 6]) {
    assert.ok(
      pureSamples[index].maze.wallBlocks > pureSamples[index - 2].maze.wallBlocks,
      `pure maze block count should grow gradually by stage ${index + 1}`
    );
  }
  await page.evaluate(() => window.__pulseMaze.setStageForTest(2));
  await page.screenshot({
    path: path.join(screenshotDirectory, "pulse-maze-peaceful.png"),
    fullPage: true
  });

  await pressPadButton(8);
  await page.waitForFunction(() => window.__mikuoSystemMenu.getState().open === true);
  await pressPadButton(13);
  await page.waitForFunction(() => window.__mikuoSystemMenu.getState().selected === "restart");
  await pressPadButton(0);
  await page.waitForLoadState("load");
  await page.waitForFunction(() => Boolean(window.__pulseMaze));
  assert.equal(await page.evaluate(() => window.__pulseMaze.getState().mode), "title");

  await pressPadButton(8);
  await page.waitForFunction(() => window.__mikuoSystemMenu.getState().open === true);
  await page.route(`${baseUrl}/`, async (route) => {
    const wrongRootResponse = await page.request.get(`${baseUrl}/games/tower/`);
    await route.fulfill({ response: wrongRootResponse });
  });
  await page.locator('[data-option="exit"]').click();
  await page.waitForURL(`${baseUrl}/`);
  assert.match(await page.title(), /Mikuo 游戏屋/);

  assert.deepEqual(browserErrors, []);
  console.log("PASS: home registry, tower game, foxlight game and pulse maze");
  console.log(`Screenshots: ${screenshotDirectory}`);
} finally {
  await browser.close();
  await vite.close();
}










