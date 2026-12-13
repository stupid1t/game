import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const sampleRate = 22050;
const bpm = 82;
const beat = 60 / bpm;
const bars = 12;
const duration = bars * 4 * beat;
const sampleCount = Math.floor(duration * sampleRate);
const mix = new Float32Array(sampleCount);

const chords = [
  [130.81, 164.81, 196.0, 246.94],
  [110.0, 130.81, 164.81, 220.0],
  [98.0, 130.81, 164.81, 196.0],
  [116.54, 146.83, 174.61, 220.0]
];
const melody = [
  523.25, 659.25, 783.99, 659.25,
  587.33, 698.46, 587.33, 523.25,
  493.88, 587.33, 659.25, 587.33
];

function addTone(startSeconds, frequency, toneDuration, volume, brightness = 1) {
  const start = Math.floor(startSeconds * sampleRate);
  const length = Math.floor(toneDuration * sampleRate);
  for (let index = 0; index < length && start + index < sampleCount; index += 1) {
    const time = index / sampleRate;
    const attack = Math.min(1, time / 0.055);
    const release = Math.exp(-3.2 * time / toneDuration);
    const envelope = attack * release;
    const fundamental = Math.sin(2 * Math.PI * frequency * time);
    const second = Math.sin(2 * Math.PI * frequency * 2 * time + 0.2) * 0.17 * brightness;
    const third = Math.sin(2 * Math.PI * frequency * 3 * time) * 0.055 * brightness;
    mix[start + index] += (fundamental + second + third) * envelope * volume;
  }
}

function addPad(startSeconds, frequencies, toneDuration, volume) {
  for (const frequency of frequencies) {
    addTone(startSeconds, frequency, toneDuration, volume, 0.42);
  }
}

for (let bar = 0; bar < bars; bar += 1) {
  const barStart = bar * 4 * beat;
  const chord = chords[bar % chords.length];
  addPad(barStart, chord, 4 * beat + 0.7, 0.045);
  addTone(barStart, chord[0] * 0.5, 4 * beat, 0.07, 0.28);

  for (let eighth = 0; eighth < 8; eighth += 1) {
    if (eighth === 3 || eighth === 6) {
      const phrase = melody[(bar * 3 + eighth) % melody.length];
      addTone(barStart + eighth * beat * 0.5, phrase, 0.72, 0.026, 0.9);
    }
  }
}

let peak = 0;
for (const sample of mix) peak = Math.max(peak, Math.abs(sample));
const normalization = peak > 0 ? 0.3 / peak : 1;

const fadeSamples = Math.floor(0.13 * sampleRate);
const pcm = Buffer.alloc(sampleCount * 2);
for (let index = 0; index < sampleCount; index += 1) {
  let fade = 1;
  if (index < fadeSamples) fade = index / fadeSamples;
  if (index > sampleCount - fadeSamples) fade = (sampleCount - index) / fadeSamples;
  const value = Math.max(-1, Math.min(1, mix[index] * normalization * fade));
  pcm.writeInt16LE(Math.round(value * 32767), index * 2);
}

const header = Buffer.alloc(44);
header.write("RIFF", 0);
header.writeUInt32LE(36 + pcm.length, 4);
header.write("WAVE", 8);
header.write("fmt ", 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(1, 22);
header.writeUInt32LE(sampleRate, 24);
header.writeUInt32LE(sampleRate * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write("data", 36);
header.writeUInt32LE(pcm.length, 40);

const outputDirectory = path.resolve("public/audio/music");
await mkdir(outputDirectory, { recursive: true });
const outputPath = path.join(outputDirectory, "building-garden-loop.wav");
await writeFile(outputPath, Buffer.concat([header, pcm]));
console.log(`Generated original background loop: ${outputPath} (${duration.toFixed(1)}s)`);

const mazeSampleRate = 22050;
const mazeBpm = 66;
const mazeBeat = 60 / mazeBpm;
const mazeBars = 8;
const mazeDuration = mazeBars * 4 * mazeBeat;
const mazeSampleCount = Math.floor(mazeDuration * mazeSampleRate);
const mazeMix = new Float32Array(mazeSampleCount);
const mazeChords = [
  [110.0, 146.83, 164.81, 220.0],
  [98.0, 130.81, 146.83, 196.0],
  [87.31, 130.81, 164.81, 220.0],
  [82.41, 123.47, 146.83, 185.0]
];
const mazeMelody = [
  440.0, 523.25, 659.25, 523.25,
  392.0, 493.88, 587.33, 493.88,
  440.0, 523.25, 698.46, 587.33,
  369.99, 440.0, 523.25, 440.0
];

function addMazeTone(startSeconds, frequency, toneDuration, volume, brightness = 0.7) {
  const start = Math.floor(startSeconds * mazeSampleRate);
  const length = Math.floor(toneDuration * mazeSampleRate);
  for (let index = 0; index < length && start + index < mazeSampleCount; index += 1) {
    const time = index / mazeSampleRate;
    const attack = Math.min(1, time / 0.09);
    const release = Math.exp((-2.5 * time) / toneDuration);
    const shimmer = Math.sin(2 * Math.PI * frequency * 2.003 * time) * 0.13 * brightness;
    const low = Math.sin(2 * Math.PI * frequency * 0.5 * time) * 0.1;
    mazeMix[start + index] +=
      (Math.sin(2 * Math.PI * frequency * time) + shimmer + low) * attack * release * volume;
  }
}

for (let bar = 0; bar < mazeBars; bar += 1) {
  const barStart = bar * 4 * mazeBeat;
  const chord = mazeChords[bar % mazeChords.length];
  for (const frequency of chord) {
    addMazeTone(barStart, frequency, 4 * mazeBeat + 0.9, 0.024, 0.22);
  }
  addMazeTone(barStart, chord[0] * 0.5, 4 * mazeBeat, 0.052, 0.15);
  for (let quarter = 0; quarter < 4; quarter += 1) {
    const phrase = mazeMelody[(bar * 4 + quarter) % mazeMelody.length];
    addMazeTone(barStart + quarter * mazeBeat, phrase, 0.82, 0.019, 0.9);
    if (quarter % 2 === 1) {
      addMazeTone(barStart + quarter * mazeBeat + mazeBeat * 0.5, phrase * 1.5, 0.42, 0.009);
    }
  }
}

let mazePeak = 0;
for (const sample of mazeMix) mazePeak = Math.max(mazePeak, Math.abs(sample));
const mazeNormalization = mazePeak > 0 ? 0.24 / mazePeak : 1;
const mazeFadeSamples = Math.floor(0.18 * mazeSampleRate);
const mazePcm = Buffer.alloc(mazeSampleCount * 2);
for (let index = 0; index < mazeSampleCount; index += 1) {
  let fade = 1;
  if (index < mazeFadeSamples) fade = index / mazeFadeSamples;
  if (index > mazeSampleCount - mazeFadeSamples) {
    fade = (mazeSampleCount - index) / mazeFadeSamples;
  }
  const value = Math.max(-1, Math.min(1, mazeMix[index] * mazeNormalization * fade));
  mazePcm.writeInt16LE(Math.round(value * 32767), index * 2);
}

const mazeHeader = Buffer.alloc(44);
mazeHeader.write("RIFF", 0);
mazeHeader.writeUInt32LE(36 + mazePcm.length, 4);
mazeHeader.write("WAVE", 8);
mazeHeader.write("fmt ", 12);
mazeHeader.writeUInt32LE(16, 16);
mazeHeader.writeUInt16LE(1, 20);
mazeHeader.writeUInt16LE(1, 22);
mazeHeader.writeUInt32LE(mazeSampleRate, 24);
mazeHeader.writeUInt32LE(mazeSampleRate * 2, 28);
mazeHeader.writeUInt16LE(2, 32);
mazeHeader.writeUInt16LE(16, 34);
mazeHeader.write("data", 36);
mazeHeader.writeUInt32LE(mazePcm.length, 40);

const mazeOutputDirectory = path.resolve("public/audio/music/pulse-maze");
await mkdir(mazeOutputDirectory, { recursive: true });
const mazeOutputPath = path.join(mazeOutputDirectory, "pulse-maze-loop.wav");
await writeFile(mazeOutputPath, Buffer.concat([mazeHeader, mazePcm]));
console.log(`Generated pulse maze loop: ${mazeOutputPath} (${mazeDuration.toFixed(1)}s)`);
