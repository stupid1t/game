export const VOICE_NAME = "zh-CN-XiaoxiaoNeural";

export const PULSE_MAZE_VOICE_LINES = {
  "pulse_start": "小灯芽，走进苔藓小迷宫吧。",
  "pulse_controls": "推动摇杆，找到三颗萤光种子，再去开花的门口。",
  "pulse_pure_start": "小灯芽，我们来安静地走迷宫吧。",
  "pulse_pure_controls": "这里没有影团，也没有星星。每层只有一条正确路线，找到发光的小门就好。",
  "pulse_seed": "找到一颗萤光种子！",
  "pulse_seed_all": "三颗种子都亮了，小门开花啦！",
  "pulse_clear": "这一层走通了，下一座迷宫出现了。",
  "pulse_caught": "小影团追上来了。没关系，我们重新出发。"
};

export function buildVoiceLines() {
  return { ...PULSE_MAZE_VOICE_LINES };
}
