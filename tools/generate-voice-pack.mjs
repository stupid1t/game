import { EdgeTTS, EdgeTTSError } from "@andresaya/edge-tts";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  buildVoiceLines as buildTowerVoiceLines,
  VOICE_NAME,
} from "../src/games/tower/voice-lines.js";
import { buildVoiceLines as buildPulseMazeVoiceLines } from "../src/games/pulse-maze/voice-lines.js";

const outputDirectory = path.resolve("public/audio/voice");
await mkdir(outputDirectory, { recursive: true });

const lines = {
  ...buildTowerVoiceLines(),
  ...buildPulseMazeVoiceLines()
};
let previousManifest = {};
try {
  previousManifest = JSON.parse(
    await readFile(path.join(outputDirectory, "manifest.json"), "utf8")
  );
} catch {}
const entries = Object.entries(lines);
const manifest = {};
const tts = new EdgeTTS();

async function generateOne(key, text, attempt = 1) {
  const outputPath = path.join(outputDirectory, `${key}.mp3`);
  try {
    const existing = await stat(outputPath);
    if (
      existing.isFile() &&
      existing.size > 1000 &&
      previousManifest.lines?.[key] === text
    ) {
      manifest[key] = text;
      return;
    }
  } catch {}
  try {
    const result = await tts.generate(text, VOICE_NAME, {
      outputFormat: "audio-24khz-96kbitrate-mono-mp3",
      rate: "-4%",
      pitch: "+2Hz",
      volume: "92%",
      timeout: 30000
    });
    await writeFile(outputPath, result.audio);
    manifest[key] = text;
  } catch (error) {
    if (attempt < 3) {
      console.warn(`Retrying ${key} (${attempt}/3)`);
      await new Promise((resolve) => setTimeout(resolve, 450 * attempt));
      return generateOne(key, text, attempt + 1);
    }
    const message = error instanceof EdgeTTSError ? `${error.code}: ${error.message}` : String(error);
    throw new Error(`Voice generation failed for ${key}: ${message}`);
  }
}

for (let index = 0; index < entries.length; index += 1) {
  const [key, text] = entries[index];
  await generateOne(key, text);
  console.log(`Voice pack: ${index + 1}/${entries.length}`);
}

await writeFile(
  path.join(outputDirectory, "manifest.json"),
  JSON.stringify({ voice: VOICE_NAME, lines: manifest }, null, 2),
  "utf8"
);
console.log(`Generated ${entries.length} local voice clips with ${VOICE_NAME}.`);



