export const VOICE_NAME = "zh-CN-XiaoxiaoNeural";
export const MAX_FLOOR_VOICE = 20;

export const WORD_VOICES = [
  { hanzi: "山", key: "word-shan" },
  { hanzi: "水", key: "word-shui" },
  { hanzi: "木", key: "word-mu" },
  { hanzi: "火", key: "word-huo" },
  { hanzi: "日", key: "word-ri" },
  { hanzi: "月", key: "word-yue" },
  { hanzi: "大", key: "word-da" },
  { hanzi: "小", key: "word-xiao" },
  { hanzi: "人", key: "word-ren" },
  { hanzi: "口", key: "word-kou" },
  { hanzi: "天", key: "word-tian" },
  { hanzi: "云", key: "word-yun" }
];

export const WORD_VOICE_BY_HANZI = Object.fromEntries(
  WORD_VOICES.map((word) => [word.hanzi, word.key])
);

export function floorVoiceKey(floor) {
  const safeFloor = Math.max(1, Math.min(MAX_FLOOR_VOICE, floor));
  return `floor-${safeFloor}`;
}

export const FIXED_VOICE_LINES = {
  start: "嗨，小工程师，我们来盖一栋高高的楼房吧。",
  controls: "先用左摇杆移动房子，再按 A 键把它放下。",
  undo: "好，我们把刚才那一层收回来。",
  collapse: "哎呀，高楼歪倒啦。没关系，我们把重心往里挪一点，再来一次。",
  stable: "放得真稳！",
  balance_good: "重心很稳。",
  balance_warn: "有点晃，慢慢往中间移。",
  balance_danger: "重心很危险，往中间移一点。",
  balance_fall: "重心跑到外面了，要倒了。"
};

export function buildVoiceLines() {
  const lines = { ...FIXED_VOICE_LINES };
  for (let floor = 1; floor <= MAX_FLOOR_VOICE; floor += 1) {
    lines[floorVoiceKey(floor)] = `第${floor}层。`;
  }
  for (const word of WORD_VOICES) {
    lines[word.key] = `${word.hanzi}字的小房子。`;
  }
  return lines;
}


