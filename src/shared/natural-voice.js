const MANDARIN_HINTS = [
  /natural/i, /online/i, /neural/i,
  /mandarin/i, /mainland/i, /普通话/i, /简体/i,
  /xiaoxiao/i, /xiaoyi/i, /yunxi/i, /yunyang/i, /xiaobei/i,
  /xiaohan/i, /xiaomeng/i, /xiaoqiu/i, /xiaorui/i, /xiaoshuang/i,
  /xiaoxuan/i, /xiaoyan/i, /xiaoyou/i, /xiaozhen/i
];
const CANTONESE_HINTS = [
  /cantonese/i, /hong\s*kong/i, /粤语/i, /粵語/i, /yue/i,
  /hiugaai/i, /hiumaan/i, /wanlung/i, /\bzh[-_]hk\b/i, /^yue\b/i
];
const MECHANICAL_HINTS = [/huihui/i, /kangkang/i, /yaoyao/i, /tracy/i, /sam/i, /robot/i];

function normalizeLanguage(voice) {
  return String(voice?.lang || "").toLowerCase().replaceAll("_", "-");
}

function isCantoneseVoice(voice) {
  const name = String(voice?.name || "");
  const language = normalizeLanguage(voice);
  return CANTONESE_HINTS.some((pattern) => pattern.test(name)) ||
    language.includes("zh-hk") || language.includes("zh-mo") || language.startsWith("yue");
}

function isMandarinVoice(voice) {
  if (!voice || isCantoneseVoice(voice)) return false;
  const name = String(voice?.name || "");
  const language = normalizeLanguage(voice);
  const explicitlyMandarin = /mandarin|mainland|普通话|简体|chinese\s*\(mainland\)/i.test(name);
  const chineseLanguage = language.startsWith("zh-") || language.startsWith("cmn");
  const chineseName = /Chinese|中文|普通话|国语/i.test(name);
  return explicitlyMandarin || chineseLanguage || chineseName;
}

function isMicrosoftVoice(voice) {
  return /microsoft/i.test(String(voice?.name || ""));
}

function isMainlandMandarin(voice) {
  const language = normalizeLanguage(voice);
  const name = String(voice?.name || "");
  return language === "zh-cn" || language === "cmn-hans-cn" ||
    /mainland|普通话|简体|chinese\s*\(mainland\)/i.test(name);
}

function isNaturalVoice(voice) {
  if (!voice || !isMandarinVoice(voice) || !isMicrosoftVoice(voice)) return false;
  const name = String(voice.name || "");
  return MANDARIN_HINTS.some((pattern) => pattern.test(name)) &&
    !MECHANICAL_HINTS.some((pattern) => pattern.test(name));
}

function scoreVoice(voice) {
  if (!isMandarinVoice(voice)) return -1000;
  const name = String(voice.name || "");
  let score = 0;
  if (isMainlandMandarin(voice)) score += 240;
  if (isMicrosoftVoice(voice)) score += 100;
  if (MANDARIN_HINTS.some((pattern) => pattern.test(name))) score += 120;
  if (MECHANICAL_HINTS.some((pattern) => pattern.test(name))) score -= 200;
  if (normalizeLanguage(voice).startsWith("zh-tw")) score -= 30;
  return score;
}

export class NaturalChineseVoice {
  constructor() {
    this.synthesis = "speechSynthesis" in window ? window.speechSynthesis : null;
    this.voice = null;
    this.availableVoices = [];
    this.listener = null;

    if (!this.synthesis) return;
    this.refresh = () => {
      this.availableVoices = this.synthesis.getVoices().filter(isMandarinVoice);
      this.voice = this.availableVoices
        .filter((voice) => isNaturalVoice(voice))
        .sort((left, right) => scoreVoice(right) - scoreVoice(left))
        .at(0) || null;
    };
    this.refresh();
    this.listener = () => this.refresh();
    if (typeof this.synthesis.addEventListener === "function") {
      this.synthesis.addEventListener("voiceschanged", this.listener);
    } else {
      this.synthesis.onvoiceschanged = this.listener;
    }
  }

  speak(text, options = {}) {
    if (!this.synthesis || !text) return false;
    this.refresh();
    if (!this.voice) return false;
    try {
      this.synthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = this.voice;
      utterance.lang = this.voice.lang || "zh-CN";
      utterance.rate = options.rate ?? 0.92;
      utterance.pitch = options.pitch ?? 1.03;
      utterance.volume = options.volume ?? 0.9;
      this.synthesis.speak(utterance);
      return true;
    } catch {
      return false;
    }
  }

  cancel() {
    if (this.synthesis) this.synthesis.cancel();
  }

  getState() {
    return {
      supported: Boolean(this.synthesis),
      naturalVoiceAvailable: Boolean(this.voice),
      mandarin: Boolean(this.voice && isMandarinVoice(this.voice)),
      selectedVoice: this.voice?.name || null,
      selectedLanguage: this.voice?.lang || null,
      mandarinVoices: this.availableVoices.map((voice) => ({
        name: voice.name,
        lang: voice.lang,
        mainland: isMainlandMandarin(voice)
      }))
    };
  }

  destroy() {
    this.cancel();
    if (this.synthesis && this.listener) {
      if (typeof this.synthesis.removeEventListener === "function") {
        this.synthesis.removeEventListener("voiceschanged", this.listener);
      } else if (this.synthesis.onvoiceschanged === this.listener) {
        this.synthesis.onvoiceschanged = null;
      }
    }
  }
}
