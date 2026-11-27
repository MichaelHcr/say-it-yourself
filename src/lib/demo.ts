import type { Judgement, Question } from "./ai";
import { LANGUAGES, type LanguageId } from "./languages";

// Offline demo mode: used when no Anthropic API key is set (or LINGO_DEMO=1).
// Questions come from a fixed pool per language and the "judge" compares the answer
// with the reference answers (characters for Chinese/Japanese, words for English).
// It is much simpler than the AI judge, but lets the whole lesson flow run without
// network access or an API key.

export function isDemoMode(): boolean {
  return process.env.LINGO_DEMO === "1" || !process.env.ANTHROPIC_API_KEY?.trim();
}

type DemoQuestion = Question & { topic: string };

const ZH_POOL: DemoQuestion[] = [
  {
    topic: "Everyday life",
    english: "I am a student.",
    reference: "我是学生。",
    reference_reading: "Wǒ shì xuéshēng.",
    alternatives: ["我是一个学生。"],
    hint_words: [{ text: "学生", reading: "xuéshēng", en: "student" }],
    grammar_focus: "是 sentences",
  },
  {
    topic: "Everyday life",
    english: "I'm fine, and you?",
    reference: "我很好，你呢？",
    reference_reading: "Wǒ hěn hǎo, nǐ ne?",
    alternatives: ["我很好，那你呢？"],
    hint_words: [
      { text: "很好", reading: "hěn hǎo", en: "very well" },
      { text: "呢", reading: "ne", en: "and…? (question word)" },
    ],
    grammar_focus: "呢 follow-up questions",
  },
  {
    topic: "Everyday life",
    english: "I don't have time today.",
    reference: "我今天没有时间。",
    reference_reading: "Wǒ jīntiān méiyǒu shíjiān.",
    alternatives: ["今天我没有时间。", "我今天没时间。"],
    hint_words: [
      { text: "今天", reading: "jīntiān", en: "today" },
      { text: "没有", reading: "méiyǒu", en: "don't have" },
      { text: "时间", reading: "shíjiān", en: "time" },
    ],
    grammar_focus: "没有 negation",
  },
  {
    topic: "Food & drinks",
    english: "This tea is very tasty.",
    reference: "这个茶很好喝。",
    reference_reading: "Zhège chá hěn hǎohē.",
    alternatives: ["这茶很好喝。"],
    hint_words: [
      { text: "茶", reading: "chá", en: "tea" },
      { text: "好喝", reading: "hǎohē", en: "tasty (drinks)" },
    ],
    grammar_focus: "很 + adjective",
  },
  {
    topic: "Food & drinks",
    english: "Do you like eating rice?",
    reference: "你喜欢吃米饭吗？",
    reference_reading: "Nǐ xǐhuan chī mǐfàn ma?",
    alternatives: ["你爱吃米饭吗？"],
    hint_words: [
      { text: "喜欢", reading: "xǐhuan", en: "like" },
      { text: "吃", reading: "chī", en: "eat" },
      { text: "米饭", reading: "mǐfàn", en: "rice" },
    ],
    grammar_focus: "吗 questions",
  },
  {
    topic: "Food & drinks",
    english: "I bought three apples.",
    reference: "我买了三个苹果。",
    reference_reading: "Wǒ mǎi le sān gè píngguǒ.",
    alternatives: [],
    hint_words: [
      { text: "买", reading: "mǎi", en: "buy" },
      { text: "个", reading: "gè", en: "(measure word)" },
      { text: "苹果", reading: "píngguǒ", en: "apple" },
    ],
    grammar_focus: "了 for completed actions",
  },
  {
    topic: "Family & friends",
    english: "I have two friends.",
    reference: "我有两个朋友。",
    reference_reading: "Wǒ yǒu liǎng gè péngyou.",
    alternatives: [],
    hint_words: [
      { text: "两", reading: "liǎng", en: "two" },
      { text: "朋友", reading: "péngyou", en: "friend" },
    ],
    grammar_focus: "有 + measure word 个",
  },
  {
    topic: "Family & friends",
    english: "My dad is not at home.",
    reference: "我爸爸不在家。",
    reference_reading: "Wǒ bàba bú zài jiā.",
    alternatives: ["爸爸不在家。", "我的爸爸不在家。"],
    hint_words: [
      { text: "爸爸", reading: "bàba", en: "dad" },
      { text: "在", reading: "zài", en: "be at" },
      { text: "家", reading: "jiā", en: "home" },
    ],
    grammar_focus: "不在 + place",
  },
  {
    topic: "Family & friends",
    english: "My mom doesn't drink coffee.",
    reference: "我妈妈不喝咖啡。",
    reference_reading: "Wǒ māma bù hē kāfēi.",
    alternatives: ["我的妈妈不喝咖啡。"],
    hint_words: [
      { text: "妈妈", reading: "māma", en: "mom" },
      { text: "喝", reading: "hē", en: "drink" },
      { text: "咖啡", reading: "kāfēi", en: "coffee" },
    ],
    grammar_focus: "不 negation",
  },
  {
    topic: "Travel",
    english: "I want to go to Beijing tomorrow.",
    reference: "我明天想去北京。",
    reference_reading: "Wǒ míngtiān xiǎng qù Běijīng.",
    alternatives: ["明天我想去北京。"],
    hint_words: [
      { text: "明天", reading: "míngtiān", en: "tomorrow" },
      { text: "想", reading: "xiǎng", en: "want to" },
      { text: "去", reading: "qù", en: "go" },
    ],
    grammar_focus: "Time words before the verb",
  },
  {
    topic: "Travel",
    english: "Where is the hotel?",
    reference: "饭店在哪儿？",
    reference_reading: "Fàndiàn zài nǎr?",
    alternatives: ["饭店在哪里？", "酒店在哪儿？"],
    hint_words: [
      { text: "饭店", reading: "fàndiàn", en: "hotel" },
      { text: "哪儿", reading: "nǎr", en: "where" },
    ],
    grammar_focus: "在 + 哪儿 questions",
  },
  {
    topic: "Travel",
    english: "I want to take a taxi.",
    reference: "我想坐出租车。",
    reference_reading: "Wǒ xiǎng zuò chūzūchē.",
    alternatives: ["我要坐出租车。"],
    hint_words: [
      { text: "坐", reading: "zuò", en: "take (a vehicle)" },
      { text: "出租车", reading: "chūzūchē", en: "taxi" },
    ],
    grammar_focus: "想 + verb",
  },
  {
    topic: "Weather & time",
    english: "It's very cold today.",
    reference: "今天很冷。",
    reference_reading: "Jīntiān hěn lěng.",
    alternatives: ["今天天气很冷。"],
    hint_words: [
      { text: "今天", reading: "jīntiān", en: "today" },
      { text: "冷", reading: "lěng", en: "cold" },
    ],
    grammar_focus: "很 + adjective (no 是)",
  },
  {
    topic: "Weather & time",
    english: "What time is it now?",
    reference: "现在几点？",
    reference_reading: "Xiànzài jǐ diǎn?",
    alternatives: ["现在几点了？"],
    hint_words: [
      { text: "现在", reading: "xiànzài", en: "now" },
      { text: "几点", reading: "jǐ diǎn", en: "what time" },
    ],
    grammar_focus: "几 questions",
  },
  {
    topic: "Weather & time",
    english: "It's raining now.",
    reference: "现在下雨了。",
    reference_reading: "Xiànzài xià yǔ le.",
    alternatives: ["现在在下雨。"],
    hint_words: [
      { text: "现在", reading: "xiànzài", en: "now" },
      { text: "下雨", reading: "xià yǔ", en: "to rain" },
    ],
    grammar_focus: "了 for a new situation",
  },
];

// Japanese readings use simple romaji (kyou, not kyō) so typed romaji can match.
const JA_POOL: DemoQuestion[] = [
  {
    topic: "Everyday life",
    english: "I am a student.",
    reference: "私は学生です。",
    reference_reading: "watashi wa gakusei desu",
    alternatives: ["学生です。"],
    hint_words: [
      { text: "私", reading: "watashi", en: "I" },
      { text: "学生", reading: "gakusei", en: "student" },
    ],
    grammar_focus: "は…です sentences",
  },
  {
    topic: "Everyday life",
    english: "I don't have time today.",
    reference: "今日は時間がありません。",
    reference_reading: "kyou wa jikan ga arimasen",
    alternatives: ["今日、時間がありません。"],
    hint_words: [
      { text: "今日", reading: "kyou", en: "today" },
      { text: "時間", reading: "jikan", en: "time" },
      { text: "ありません", reading: "arimasen", en: "don't have" },
    ],
    grammar_focus: "ありません negation",
  },
  {
    topic: "Food & drinks",
    english: "I want to drink coffee.",
    reference: "コーヒーが飲みたいです。",
    reference_reading: "koohii ga nomitai desu",
    alternatives: ["コーヒーを飲みたいです。"],
    hint_words: [
      { text: "コーヒー", reading: "koohii", en: "coffee" },
      { text: "飲みたい", reading: "nomitai", en: "want to drink" },
    ],
    grammar_focus: "～たい (want to)",
  },
  {
    topic: "Food & drinks",
    english: "This sushi is delicious.",
    reference: "このすしはおいしいです。",
    reference_reading: "kono sushi wa oishii desu",
    alternatives: ["この寿司はおいしいです。"],
    hint_words: [
      { text: "この", reading: "kono", en: "this" },
      { text: "おいしい", reading: "oishii", en: "delicious" },
    ],
    grammar_focus: "い adjective + です",
  },
  {
    topic: "Family & friends",
    english: "My mother is a teacher.",
    reference: "母は先生です。",
    reference_reading: "haha wa sensei desu",
    alternatives: ["私の母は先生です。"],
    hint_words: [
      { text: "母", reading: "haha", en: "my mother" },
      { text: "先生", reading: "sensei", en: "teacher" },
    ],
    grammar_focus: "は…です with family words",
  },
  {
    topic: "Family & friends",
    english: "I have one older brother.",
    reference: "兄が一人います。",
    reference_reading: "ani ga hitori imasu",
    alternatives: ["私は兄が一人います。"],
    hint_words: [
      { text: "兄", reading: "ani", en: "older brother" },
      { text: "一人", reading: "hitori", en: "one person" },
      { text: "います", reading: "imasu", en: "have (people)" },
    ],
    grammar_focus: "います + counter 人",
  },
  {
    topic: "Travel",
    english: "Where is the station?",
    reference: "駅はどこですか。",
    reference_reading: "eki wa doko desu ka",
    alternatives: ["駅はどこにありますか。"],
    hint_words: [
      { text: "駅", reading: "eki", en: "station" },
      { text: "どこ", reading: "doko", en: "where" },
    ],
    grammar_focus: "どこ…か questions",
  },
  {
    topic: "Travel",
    english: "I will go to Tokyo tomorrow.",
    reference: "明日東京へ行きます。",
    reference_reading: "ashita toukyou e ikimasu",
    alternatives: ["明日、東京に行きます。", "明日東京に行きます。"],
    hint_words: [
      { text: "明日", reading: "ashita", en: "tomorrow" },
      { text: "東京", reading: "toukyou", en: "Tokyo" },
      { text: "行きます", reading: "ikimasu", en: "go" },
    ],
    grammar_focus: "へ/に + 行きます",
  },
  {
    topic: "Weather & time",
    english: "It is hot today.",
    reference: "今日は暑いです。",
    reference_reading: "kyou wa atsui desu",
    alternatives: ["今日は暑い。"],
    hint_words: [
      { text: "今日", reading: "kyou", en: "today" },
      { text: "暑い", reading: "atsui", en: "hot" },
    ],
    grammar_focus: "い adjectives",
  },
  {
    topic: "Weather & time",
    english: "It rained yesterday.",
    reference: "昨日は雨でした。",
    reference_reading: "kinou wa ame deshita",
    alternatives: ["昨日は雨が降りました。", "昨日、雨が降りました。"],
    hint_words: [
      { text: "昨日", reading: "kinou", en: "yesterday" },
      { text: "雨", reading: "ame", en: "rain" },
    ],
    grammar_focus: "でした (past tense)",
  },
];

// English test mode: the learner rewrites the sentence in English. The original
// sentence itself also counts as a correct answer.
const EN_POOL: DemoQuestion[] = [
  {
    topic: "Everyday life",
    english: "I am very tired today.",
    reference: "I'm really tired today.",
    reference_reading: "",
    alternatives: ["Today I feel very tired."],
    hint_words: [
      { text: "really", reading: "", en: "very" },
      { text: "exhausted", reading: "", en: "very tired" },
    ],
    grammar_focus: "Synonyms",
  },
  {
    topic: "Everyday life",
    english: "I don't have time today.",
    reference: "I have no time today.",
    reference_reading: "",
    alternatives: ["Today I don't have any time."],
    hint_words: [{ text: "no", reading: "", en: "don't have" }],
    grammar_focus: "Rewording a negative",
  },
  {
    topic: "Food & drinks",
    english: "This soup is delicious.",
    reference: "This soup tastes great.",
    reference_reading: "",
    alternatives: ["The soup is really tasty."],
    hint_words: [
      { text: "tasty", reading: "", en: "delicious" },
      { text: "tastes great", reading: "", en: "is delicious" },
    ],
    grammar_focus: "Synonyms",
  },
  {
    topic: "Food & drinks",
    english: "Can I have a glass of water?",
    reference: "Could I get a glass of water?",
    reference_reading: "",
    alternatives: ["May I have some water?"],
    hint_words: [
      { text: "could", reading: "", en: "can" },
      { text: "get", reading: "", en: "have" },
    ],
    grammar_focus: "Polite requests",
  },
  {
    topic: "Family & friends",
    english: "My sister lives in Boston.",
    reference: "My sister is living in Boston.",
    reference_reading: "",
    alternatives: ["My sister's home is in Boston."],
    hint_words: [{ text: "home", reading: "", en: "lives" }],
    grammar_focus: "Changing the verb",
  },
  {
    topic: "Family & friends",
    english: "My parents are visiting us next week.",
    reference: "Next week my parents are coming to visit us.",
    reference_reading: "",
    alternatives: ["My parents will visit us next week."],
    hint_words: [
      { text: "coming to visit", reading: "", en: "visiting" },
      { text: "will", reading: "", en: "are …ing" },
    ],
    grammar_focus: "Future forms",
  },
  {
    topic: "Travel",
    english: "Where is the train station?",
    reference: "Can you tell me where the train station is?",
    reference_reading: "",
    alternatives: ["Where's the train station?"],
    hint_words: [{ text: "can you tell me", reading: "", en: "where is" }],
    grammar_focus: "Indirect questions",
  },
  {
    topic: "Travel",
    english: "We missed the bus this morning.",
    reference: "This morning we missed the bus.",
    reference_reading: "",
    alternatives: ["We didn't catch the bus this morning."],
    hint_words: [{ text: "catch", reading: "", en: "(not) miss" }],
    grammar_focus: "Word order",
  },
  {
    topic: "Weather & time",
    english: "It is very cold outside.",
    reference: "It's freezing outside.",
    reference_reading: "",
    alternatives: ["The weather outside is really cold."],
    hint_words: [{ text: "freezing", reading: "", en: "very cold" }],
    grammar_focus: "Stronger adjectives",
  },
  {
    topic: "Weather & time",
    english: "The meeting starts at three.",
    reference: "The meeting begins at 3 o'clock.",
    reference_reading: "",
    alternatives: ["The meeting is at three."],
    hint_words: [{ text: "begins", reading: "", en: "starts" }],
    grammar_focus: "Synonyms",
  },
];

const POOLS: Record<LanguageId, DemoQuestion[]> = { zh: ZH_POOL, ja: JA_POOL, en: EN_POOL };

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function demoQuestions(language: LanguageId, count: number, topic?: string): Question[] {
  const pool = POOLS[language];
  const onTopic = shuffle(pool.filter((q) => q.topic === topic));
  const rest = shuffle(pool.filter((q) => q.topic !== topic));
  return [...onTopic, ...rest]
    .slice(0, count)
    .sort((a, b) => tokens(language, a.reference).length - tokens(language, b.reference).length)
    .map((q): Question => {
      const copy: Partial<DemoQuestion> = { ...q };
      delete copy.topic;
      return copy as Question;
    });
}

// ---------- Judge ----------

const DEMO_NOTE = "(Demo mode compares your answer with the reference answers; the AI tutor explains the reason.)";

const PUNCTUATION = /[\s，。！？、,.!?；;：:"'“”‘’「」・…]/g;

// Units the checker compares: characters for Chinese/Japanese, lowercase words for English.
function tokens(language: LanguageId, s: string): string[] {
  if (language === "en") {
    return s
      .toLowerCase()
      .replace(/[’]/g, "'")
      .split(/[^a-z0-9']+/)
      .filter(Boolean);
  }
  return [...s.replace(PUNCTUATION, "")];
}

function stripRomanization(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

const HAS_CJK = /[一-鿿]/;
const HAS_KANA = /[぀-ヿ]/;
const HAS_LATIN = /[a-z]/i;

// Longest common subsequence, returned as a keep-mask for each side.
function lcs(a: string[], b: string[]) {
  const dp = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const keepA = new Array<boolean>(a.length).fill(false);
  const keepB = new Array<boolean>(b.length).fill(false);
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      keepA[i++] = true;
      keepB[j++] = true;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return { length: dp[0][0], keepA, keepB };
}

// Group the units that are not in the common subsequence into runs.
function runs(units: string[], keep: boolean[], joiner: string) {
  const out: string[] = [];
  let cur: string[] = [];
  units.forEach((u, k) => {
    if (!keep[k]) cur.push(u);
    else if (cur.length) {
      out.push(cur.join(joiner));
      cur = [];
    }
  });
  if (cur.length) out.push(cur.join(joiner));
  return out;
}

function missed(question: Question, tip: string): Judgement {
  return {
    meaning: "missed",
    grammar_score: 1,
    readability_score: 1,
    verdict: "needs_work",
    corrected: question.reference,
    corrected_reading: question.reference_reading,
    issues: [],
    praise: "Thanks for having a go, every attempt helps.",
    tip,
  };
}

export function demoJudge(language: LanguageId, question: Question, answer: string): Judgement {
  const lang = LANGUAGES[language];
  const refs = [question.reference, ...question.alternatives, ...(lang.testMode ? [question.english] : [])];

  if (language === "en") {
    if (!HAS_LATIN.test(answer) || HAS_CJK.test(answer) || HAS_KANA.test(answer)) {
      return missed(question, `Try rewriting it in English. One way to say it: ${question.reference}`);
    }
  } else {
    const nativeScript = HAS_CJK.test(answer) || (language === "ja" && HAS_KANA.test(answer));
    if (!nativeScript) {
      // Romanized answer (pinyin or romaji): compare with the reference reading, ignoring tones and spaces.
      if (stripRomanization(answer) === stripRomanization(question.reference_reading)) {
        return {
          meaning: "conveyed",
          grammar_score: 5,
          readability_score: 5,
          verdict: "good",
          corrected: question.reference,
          corrected_reading: question.reference_reading,
          issues: [
            {
              type: "characters",
              learner_text: answer.trim(),
              suggestion: question.reference,
              explanation: `Your ${lang.readingName?.toLowerCase()} is right! Here it is in ${lang.name} script. Try typing it that way next time.`,
            },
          ],
          praise: "The words and their order are exactly right.",
          tip: `Most phone and computer keyboards turn ${lang.readingName?.toLowerCase()} into ${lang.name} script as you type.`,
        };
      }
      return missed(
        question,
        `Try writing it in ${lang.name} script or ${lang.readingName?.toLowerCase()}. One way to say it: ${question.reference}`,
      );
    }
  }

  // Find the closest reference answer.
  const input = tokens(language, answer);
  let best = { ref: refs[0], ratio: 0, keepA: [] as boolean[], keepB: [] as boolean[] };
  for (const ref of refs) {
    const b = tokens(language, ref);
    const m = lcs(input, b);
    const ratio = (2 * m.length) / (input.length + b.length);
    if (ratio > best.ratio) best = { ref, ratio, keepA: m.keepA, keepB: m.keepB };
  }
  const readingFor = (ref: string) => (ref === question.reference ? question.reference_reading : "");

  if (best.ratio === 1) {
    return {
      meaning: "conveyed",
      grammar_score: 5,
      readability_score: 5,
      verdict: "excellent",
      corrected: answer.trim(),
      corrected_reading: readingFor(best.ref),
      issues: [],
      praise: `Correct and natural, and you used the pattern "${question.grammar_focus}".`,
      tip: "",
    };
  }

  const joiner = language === "en" ? " " : "";
  const extra = runs(input, best.keepA, joiner);
  const missing = runs(tokens(language, best.ref), best.keepB, joiner);
  const issues: Judgement["issues"] = [
    ...missing.map((m) => ({
      type: "missing_word" as const,
      learner_text: "",
      suggestion: m,
      explanation: `The reference answer has "${m}" here. ${DEMO_NOTE}`,
    })),
    ...extra.map((x) => ({
      type: "extra_word" as const,
      learner_text: x,
      suggestion: "",
      explanation: `The reference answer doesn't use "${x}". ${DEMO_NOTE}`,
    })),
  ].slice(0, 4);

  const corrected = { corrected: best.ref, corrected_reading: readingFor(best.ref) };
  if (best.ratio >= 0.75) {
    return {
      meaning: "conveyed",
      grammar_score: 4,
      readability_score: 4,
      verdict: "good",
      ...corrected,
      issues,
      praise: "Most of your sentence matches a natural answer.",
      tip: `Compare your sentence with the better version: the pattern here is "${question.grammar_focus}".`,
    };
  }
  if (best.ratio >= 0.4) {
    return {
      meaning: "partly",
      grammar_score: 3,
      readability_score: 2,
      verdict: "needs_work",
      ...corrected,
      issues,
      praise: "You have some of the key words.",
      tip: "Peek at the hint words, then try again.",
    };
  }
  return {
    meaning: "missed",
    grammar_score: 2,
    readability_score: 1,
    verdict: "needs_work",
    ...corrected,
    issues: issues.slice(0, 2),
    praise: "Thanks for having a go, every attempt helps.",
    tip: "Peek at the hint words, then try again.",
  };
}
