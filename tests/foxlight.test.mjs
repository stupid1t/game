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
  server: { host: "127.0.0.1", port: 0 },
});
await vite.listen();
const baseUrl = vite.resolvedUrls.local[0].replace(/\/$/, "");

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const browserErrors = [];

page.on("pageerror", (error) => browserErrors.push(`pageerror: ${error.message}`));
page.on("console", (message) => {
  if (message.type() === "error") browserErrors.push(`console: ${message.text()}`);
});

await page.addInitScript(() => {
  window.__fullscreenRequests = 0;
  window.__rumbleCalls = [];

  function createPad(index) {
    const pad = {
      id: `Mock Xbox Controller ${index + 1}`,
      index,
      connected: true,
      mapping: "standard",
      axes: [0, 0, 0, 0, 0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({
        pressed: false,
        touched: false,
        value: 0,
      })),
    };
    pad.vibrationActuator = {
      playEffect(effectType, options) {
        window.__rumbleCalls.push({ effectType, options });
        return Promise.resolve("complete");
      },
    };
    return pad;
  }

  window.__mockPad = createPad(0);
  window.__mockPad2 = createPad(1);
  Object.defineProperty(navigator, "getGamepads", {
    configurable: true,
    value: () => [window.__mockPad, window.__mockPad2],
  });
  Element.prototype.requestFullscreen = function requestFullscreen() {
    window.__fullscreenRequests += 1;
    return Promise.resolve();
  };
});

async function holdPadButton(padName, index, duration = 650) {
  await page.evaluate(({ padName, index }) => {
    window[padName].buttons[index].pressed = true;
    window[padName].buttons[index].value = 1;
  }, { padName, index });
  await page.waitForTimeout(duration);
  await page.evaluate(({ padName, index }) => {
    window[padName].buttons[index].pressed = false;
    window[padName].buttons[index].value = 0;
  }, { padName, index });
  await page.waitForTimeout(120);
}

try {
  await page.goto(`${baseUrl}/games/foxlight/`, { waitUntil: "load" });
  await page.waitForFunction(() => Boolean(window.__foxGame));
  await holdPadButton("__mockPad", 13, 90);
  await page.waitForFunction(() => window.__foxGame.getState().lobbySelected === 1);
  await holdPadButton("__mockPad2", 0, 90);
  await page.waitForFunction(() => window.__foxGame.getState().lobbyWaiting === true);
  await holdPadButton("__mockPad", 0, 90);
  await page.waitForFunction(() => {
    const state = window.__foxGame.getState();
    return state.mode === "playing" && state.splitScreen && Boolean(state.player2);
  });

  assert.ok(await page.evaluate(() => window.__fullscreenRequests > 0));
  await page.evaluate(() => window.__foxGame.setInvincibleForTest(true));
  const started = await page.evaluate(() => window.__foxGame.getState());
  assert.equal(started.bots, 11);
  assert.ok(Math.max(...started.botSizes) > 100, "world should include a giant AI player");
  assert.equal(started.items, 9);
  await page.evaluate(() => {
    window.__foxGame.setScoreForPlayerForTest(1, 240);
    window.__foxGame.setScoreForPlayerForTest(2, 120);
  });
  const independentScores = await page.evaluate(() => window.__foxGame.getState());
  assert.equal(independentScores.player.score, 240);
  assert.equal(independentScores.player2.score, 120);
  assert.equal(await page.locator("#skillDockP2").isVisible(), true);
  assert.equal(
    await page.locator("#skillDock [data-skill='stealth'] .skill-count").textContent(),
    "4",
  );
  assert.equal(
    await page.locator("#skillDockP2 [data-skill='stealth'] .skill-count").textContent(),
    "2",
  );
  await page.evaluate(() => {
    window.__mockPad.axes[0] = 1;
    window.__mockPad2.axes[0] = -1;
  });
  await page.waitForTimeout(550);
  const moved = await page.evaluate(() => window.__foxGame.getState());
  await page.evaluate(() => {
    window.__mockPad.axes[0] = 0;
    window.__mockPad2.axes[0] = 0;
  });

  assert.ok(moved.player.x > started.player.x + 20);
  assert.ok(moved.player2.x < started.player2.x - 20);
  assert.ok(moved.camera.x > started.camera.x + 2);
  assert.ok(moved.camera2.x < started.camera2.x - 2);

  const giantBefore = started.botStates.find((bot) => bot.id === 10);
  assert.ok(giantBefore, "giant AI should be available for growth checks");
  await page.evaluate(() => window.__foxGame.placeStarAtBotForTest(10));
  await page.waitForTimeout(180);
  const giantAfterStar = (await page.evaluate(() => window.__foxGame.getState()))
    .botStates.find((bot) => bot.id === 10);
  assert.ok(
    giantAfterStar.radius > giantBefore.radius,
    "AI should grow by collecting a star",
  );
  assert.ok(giantAfterStar.starsEaten > 0, "AI star pickup should be tracked");

  await page.evaluate(() => window.__foxGame.setBotRadiusForTest(10, 220));
  await page.evaluate(() => window.__foxGame.placePlayerNearBotForTest(10, 320));
  await page.waitForTimeout(220);
  const aggressiveBot = (await page.evaluate(() => window.__foxGame.getState()))
    .botStates.find((bot) => bot.id === 10);
  assert.ok(aggressiveBot.radius > 125, "AI body size must have no 125 cap");
  assert.ok(
    aggressiveBot.aggression > giantBefore.aggression,
    "AI aggression should rise as its body grows",
  );
  assert.equal(
    aggressiveBot.targetMode,
    "chase",
    "a grown AI should actively hunt a smaller player",
  );

  await page.evaluate(() => window.__foxGame.setScoreForTest(500));
  await holdPadButton("__mockPad", 3, 90);
  await page.waitForFunction(() => window.__foxGame.getState().shockwaveRings > 0);
  const shocked = await page.evaluate(() => window.__foxGame.getState());
  assert.equal(shocked.casting, null, "Y shockwave should be instant");
  assert.ok(shocked.stunnedBots + shocked.stunnedHazards > 0);
  assert.ok(shocked.skillCooldowns.shockwave > 0);
  assert.equal(
    shocked.player2.skillCooldowns.shockwave,
    0,
    "P1 shockwave cooldown must not affect P2",
  );

  await holdPadButton("__mockPad2", 3, 90);
  await page.waitForFunction(
    () => window.__foxGame.getState().player2.skillCooldowns.shockwave > 0,
  );
  const bothShocked = await page.evaluate(() => window.__foxGame.getState());
  assert.ok(bothShocked.skillCooldowns.shockwave > 0);
  assert.ok(bothShocked.player2.skillCooldowns.shockwave > 0);

  await page.evaluate(() => window.__foxGame.setScoreForTest(300));
  await holdPadButton("__mockPad", 1, 90);
  await page.waitForFunction(() => window.__foxGame.getState().player.stealthTimer > 4.5);
  const stealthed = await page.evaluate(() => window.__foxGame.getState());
  assert.ok(stealthed.player.stealthTimer > 4.5, "B stealth should last five seconds");
  assert.equal(stealthed.player2.skillCooldowns.stealth, 0);

  await holdPadButton("__mockPad2", 1, 90);
  await page.waitForFunction(
    () => window.__foxGame.getState().player2.stealthTimer > 4.5,
  );
  const bothStealthed = await page.evaluate(() => window.__foxGame.getState());
  assert.ok(bothStealthed.skillCooldowns.stealth > 0);
  assert.ok(bothStealthed.player2.skillCooldowns.stealth > 0);

  await page.evaluate(() => window.__foxGame.setPlayerRadiusForTest(56));
  await page.evaluate(() => { window.__mockPad.axes[0] = 1; });
  await page.evaluate(() => {
    window.__mockPad.buttons[2].pressed = true;
    window.__mockPad.buttons[2].value = 1;
  });
  await page.waitForTimeout(80);
  const dashed = await page.evaluate(() => window.__foxGame.getState());
  await page.evaluate(() => {
    window.__mockPad.buttons[2].pressed = false;
    window.__mockPad.buttons[2].value = 0;
  });
  await page.evaluate(() => { window.__mockPad.axes[0] = 0; });
  assert.ok(dashed.player.speed > 500, "X dash speed must not be reduced by large body size");
  await page.waitForTimeout(1200);
  const grown = await page.evaluate(() => window.__foxGame.getState());
  assert.ok(grown.camera.zoom < 0.78, "larger player should see a wider area");

  await page.evaluate(() => window.__foxGame.setPlayerRadiusForTest(180));
  await page.evaluate(() => window.__foxGame.setPlayerRadiusForTest(210, 2));
  const uncappedSizes = await page.evaluate(() => window.__foxGame.getState());
  assert.ok(uncappedSizes.player.radius > 56, "player body size must have no 56 cap");
  assert.ok(uncappedSizes.player2.radius > 125, "P2 body size must have no cap");
  assert.ok(
    uncappedSizes.player.visualScale > 10,
    "rendered body size must keep growing with collision radius",
  );

  await holdPadButton("__mockPad", 5);
  const raisedView = await page.evaluate(() => window.__foxGame.getState());
  assert.ok(
    raisedView.camera.zoom < grown.camera.zoom - 0.04,
    "RB should raise the viewpoint and reveal more of the map",
  );
  await holdPadButton("__mockPad", 4);
  const loweredView = await page.evaluate(() => window.__foxGame.getState());
  assert.ok(
    loweredView.camera.manualScale > raisedView.camera.manualScale + 0.05,
    "LB should lower the viewpoint and zoom back in",
  );

  await page.evaluate(() => window.__foxGame.grantAbilityForTest("slow"));
  await holdPadButton("__mockPad", 0, 90);
  await page.waitForFunction(() => window.__foxGame.getState().activeAbility === "slow");
  assert.equal((await page.evaluate(() => window.__foxGame.getState())).activeAbility, "slow");

  await page.evaluate(() => window.__foxGame.grantAbilityForTest("blaster"));
  await holdPadButton("__mockPad", 0, 90);
  await page.waitForFunction(() => window.__foxGame.getState().activeAbility === "blaster");
  assert.equal(
    await page.evaluate(() => window.__foxGame.prepareBlasterShotForTest(1)),
    true,
  );
  const scoreBeforeShot = await page.evaluate(() => window.__foxGame.getState().player.score);
  await holdPadButton("__mockPad", 0, 90);
  await page.waitForFunction(
    (previousScore) => window.__foxGame.getState().player.score > previousScore,
    scoreBeforeShot,
  );

  await page.screenshot({
    path: path.join(screenshotDirectory, "foxlight-split-screen.png"),
    fullPage: true,
  });

  await page.evaluate(() => window.__foxGame.respawnPlayerForTest(1));
  await page.waitForTimeout(80);
  const p1Respawn = await page.evaluate(() => window.__foxGame.getState());
  assert.ok(p1Respawn.player.respawnTimer > 0);
  assert.equal(p1Respawn.player2.respawnTimer, 0);
  assert.equal(p1Respawn.mode, "playing");
  const p2BeforeRespawnTest = p1Respawn.player2.x;
  await page.evaluate(() => { window.__mockPad2.axes[0] = 1; });
  await page.waitForTimeout(240);
  await page.evaluate(() => { window.__mockPad2.axes[0] = 0; });
  const p2AfterRespawnTest = await page.evaluate(() => window.__foxGame.getState().player2.x);
  assert.ok(
    p2AfterRespawnTest > p2BeforeRespawnTest + 8,
    "P2 must keep playing while P1 is respawning",
  );

  assert.deepEqual(browserErrors, []);
  console.log("PASS: split skills, unlimited growth, aggressive AI, cameras and independent respawn");
} finally {
  await browser.close();
  await vite.close();
}
