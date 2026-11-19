import type { Judgement, Question } from "./ai";

// Offline demo mode: used when no Anthropic API key is set (or LINGO_DEMO=1).
// Questions come from a fixed pool and the "judge" compares the answer with the
// reference answers. It is much simpler than the AI judge, but lets the whole
// lesson flow run without network access or an API key.

export function isDemoMode(): boolean {
  return process.env.LINGO_DEMO === "1" || !process.env.ANTHROPIC_API_KEY?.trim();
}

type DemoQuestion = Question & { topic: string };

const POOL: DemoQuestion[] = [
  {
    topic: "Everyday life",
    english: "I am a student.",
    reference_zh: "我是学生。",
    reference_pinyin: "Wǒ shì xuéshēng.",
    alternatives: ["我是一个学生。"],
    hint_words: [{ zh: "学生", pinyin: "xuéshēng", en: "student" }],
    grammar_focus: "是 sentences",
  },
  {
    topic: "Everyday life",
    english: "I'm fine, and you?",
    reference_zh: "我很好，你呢？",
    reference_pinyin: "Wǒ hěn hǎo, nǐ ne?",
    alternatives: ["我很好，那你呢？"],
    hint_words: [
      { zh: "很好", pinyin: "hěn hǎo", en: "very well" },
      { zh: "呢", pinyin: "ne", en: "and…? (question word)" },
    ],
    grammar_focus: "呢 follow-up questions",
  },
  {
    topic: "Everyday life",
    english: "I don't have time today.",
    reference_zh: "我今天没有时间。",
    reference_pinyin: "Wǒ jīntiān méiyǒu shíjiān.",
    alternatives: ["今天我没有时间。", "我今天没时间。"],
    hint_words: [
      { zh: "今天", pinyin: "jīntiān", en: "today" },
      { zh: "没有", pinyin: "méiyǒu", en: "don't have" },
      { zh: "时间", pinyin: "shíjiān", en: "time" },
    ],
    grammar_focus: "没有 negation",
  },
  {
    topic: "Food & drinks",
    english: "This tea is very tasty.",
    reference_zh: "这个茶很好喝。",
    reference_pinyin: "Zhège chá hěn hǎohē.",
    alternatives: ["这茶很好喝。"],
    hint_words: [
      { zh: "茶", pinyin: "chá", en: "tea" },
      { zh: "好喝", pinyin: "hǎohē", en: "tasty (drinks)" },
    ],
    grammar_focus: "很 + adjective",
  },
  {
    topic: "Food & drinks",
    english: "Do you like eating rice?",
    reference_zh: "你喜欢吃米饭吗？",
    reference_pinyin: "Nǐ xǐhuan chī mǐfàn ma?",
    alternatives: ["你爱吃米饭吗？"],
    hint_words: [
      { zh: "喜欢", pinyin: "xǐhuan", en: "like" },
      { zh: "吃", pinyin: "chī", en: "eat" },
      { zh: "米饭", pinyin: "mǐfàn", en: "rice" },
    ],
    grammar_focus: "吗 questions",
  },
  {
    topic: "Food & drinks",
    english: "I bought three apples.",
    reference_zh: "我买了三个苹果。",
    reference_pinyin: "Wǒ mǎi le sān gè píngguǒ.",
    alternatives: [],
    hint_words: [
      { zh: "买", pinyin: "mǎi", en: "buy" },
      { zh: "个", pinyin: "gè", en: "(measure word)" },
      { zh: "苹果", pinyin: "píngguǒ", en: "apple" },
    ],
    grammar_focus: "了 for completed actions",
  },
  {
    topic: "Family & friends",
    english: "I have two friends.",
    reference_zh: "我有两个朋友。",
    reference_pinyin: "Wǒ yǒu liǎng gè péngyou.",
    alternatives: [],
    hint_words: [
      { zh: "两", pinyin: "liǎng", en: "two" },
      { zh: "朋友", pinyin: "péngyou", en: "friend" },
    ],
    grammar_focus: "有 + measure word 个",
  },
  {
    topic: "Family & friends",
    english: "My dad is not at home.",
    reference_zh: "我爸爸不在家。",
    reference_pinyin: "Wǒ bàba bú zài jiā.",
    alternatives: ["爸爸不在家。", "我的爸爸不在家。"],
    hint_words: [
      { zh: "爸爸", pinyin: "bàba", en: "dad" },
      { zh: "在", pinyin: "zài", en: "be at" },
      { zh: "家", pinyin: "jiā", en: "home" },
    ],
    grammar_focus: "不在 + place",
  },
  {
    topic: "Family & friends",
    english: "My mom doesn't drink coffee.",
    reference_zh: "我妈妈不喝咖啡。",
    reference_pinyin: "Wǒ māma bù hē kāfēi.",
    alternatives: ["我的妈妈不喝咖啡。"],
    hint_words: [
      { zh: "妈妈", pinyin: "māma", en: "mom" },
      { zh: "喝", pinyin: "hē", en: "drink" },
      { zh: "咖啡", pinyin: "kāfēi", en: "coffee" },
    ],
    grammar_focus: "不 negation",
  },
  {
    topic: "Travel",
    english: "I want to go to Beijing tomorrow.",
    reference_zh: "我明天想去北京。",
    reference_pinyin: "Wǒ míngtiān xiǎng qù Běijīng.",
    alternatives: ["明天我想去北京。"],
    hint_words: [
      { zh: "明天", pinyin: "míngtiān", en: "tomorrow" },
      { zh: "想", pinyin: "xiǎng", en: "want to" },
      { zh: "去", pinyin: "qù", en: "go" },
    ],
    grammar_focus: "Time words before the verb",
  },
  {
    topic: "Travel",
    english: "Where is the hotel?",
    reference_zh: "饭店在哪儿？",
    reference_pinyin: "Fàndiàn zài nǎr?",
    alternatives: ["饭店在哪里？", "酒店在哪儿？"],
    hint_words: [
      { zh: "饭店", pinyin: "fàndiàn", en: "hotel" },
      { zh: "哪儿", pinyin: "nǎr", en: "where" },
    ],
    grammar_focus: "在 + 哪儿 questions",
  },
  {
    topic: "Travel",
    english: "I want to take a taxi.",
    reference_zh: "我想坐出租车。",
    reference_pinyin: "Wǒ xiǎng zuò chūzūchē.",
    alternatives: ["我要坐出租车。"],
    hint_words: [
      { zh: "坐", pinyin: "zuò", en: "take (a vehicle)" },
      { zh: "出租车", pinyin: "chūzūchē", en: "taxi" },
    ],
    grammar_focus: "想 + verb",
  },
  {
    topic: "Weather & time",
    english: "It's very cold today.",
    reference_zh: "今天很冷。",
    reference_pinyin: "Jīntiān hěn lěng.",
    alternatives: ["今天天气很冷。"],
    hint_words: [
      { zh: "今天", pinyin: "jīntiān", en: "today" },
      { zh: "冷", pinyin: "lěng", en: "cold" },
    ],
    grammar_focus: "很 + adjective (no 是)",
  },
  {
    topic: "Weather & time",
    english: "What time is it now?",
    reference_zh: "现在几点？",
    reference_pinyin: "Xiànzài jǐ diǎn?",
    alternatives: ["现在几点了？"],
    hint_words: [
      { zh: "现在", pinyin: "xiànzài", en: "now" },
      { zh: "几点", pinyin: "jǐ diǎn", en: "what time" },
    ],
    grammar_focus: "几 questions",
  },
  {
    topic: "Weather & time",
    english: "It's raining now.",
    reference_zh: "现在下雨了。",
    reference_pinyin: "Xiànzài xià yǔ le.",
    alternatives: ["现在在下雨。"],
    hint_words: [
      { zh: "现在", pinyin: "xiànzài", en: "now" },
      { zh: "下雨", pinyin: "xià yǔ", en: "to rain" },
    ],
    grammar_focus: "了 for a new situation",
  },
];

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function demoQuestions(count: number, topic?: string): Question[] {
  const onTopic = shuffle(POOL.filter((q) => q.topic === topic));
  const rest = shuffle(POOL.filter((q) => q.topic !== topic));
  return [...onTopic, ...rest]
    .slice(0, count)
    .sort((a, b) => clean(a.reference_zh).length - clean(b.reference_zh).length)
    .map((q): Question => {
      const copy: Partial<DemoQuestion> = { ...q };
      delete copy.topic;
      return copy as Question;
    });
}

// ---------- Judge ----------

const DEMO_NOTE = "(Demo mode compares your answer with the reference answers; the AI tutor explains the reason.)";

function clean(s: string) {
  return s.replace(/[\s，。！？、,.!?；;：:"'“”‘’]/g, "");
}

function stripPinyin(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

const HAS_CJK = /[一-鿿]/;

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

// Group the characters that are not in the common subsequence into runs.
function runs(chars: string[], keep: boolean[]) {
  const out: string[] = [];
  let cur = "";
  chars.forEach((c, k) => {
    if (!keep[k]) cur += c;
    else if (cur) {
      out.push(cur);
      cur = "";
    }
  });
  if (cur) out.push(cur);
  return out;
}

export function demoJudge(question: Question, answer: string): Judgement {
  const refs = [question.reference_zh, ...question.alternatives];
  const input = clean(answer);

  // Pinyin answer: compare with the reference pinyin, ignoring tones and spaces.
  if (!HAS_CJK.test(input)) {
    const isMatch = stripPinyin(answer) === stripPinyin(question.reference_pinyin);
    if (isMatch) {
      return {
        meaning: "conveyed",
        grammar_score: 5,
        readability_score: 5,
        verdict: "good",
        corrected_zh: question.reference_zh,
        corrected_pinyin: question.reference_pinyin,
        issues: [
          {
            type: "characters",
            learner_text: answer.trim(),
            suggestion: question.reference_zh,
            explanation: "Your pinyin is right! Here it is in characters. Try typing the characters next time.",
          },
        ],
        praise: "The words and their order are exactly right.",
        tip: "Most phone and computer keyboards turn pinyin into characters as you type.",
      };
    }
    return {
      meaning: "missed",
      grammar_score: 1,
      readability_score: 1,
      verdict: "needs_work",
      corrected_zh: question.reference_zh,
      corrected_pinyin: question.reference_pinyin,
      issues: [],
      praise: "Thanks for having a go, every attempt helps.",
      tip: `Try writing it in Chinese characters or pinyin. One way to say it: ${question.reference_zh}`,
    };
  }

  // Characters: find the closest reference answer.
  let best = { ref: refs[0], ratio: 0, keepA: [] as boolean[], keepB: [] as boolean[] };
  for (const ref of refs) {
    const a = [...input];
    const b = [...clean(ref)];
    const m = lcs(a, b);
    const ratio = (2 * m.length) / (a.length + b.length);
    if (ratio > best.ratio) best = { ref, ratio, keepA: m.keepA, keepB: m.keepB };
  }

  const isReference = best.ratio === 1;
  if (isReference) {
    return {
      meaning: "conveyed",
      grammar_score: 5,
      readability_score: 5,
      verdict: "excellent",
      corrected_zh: answer.trim(),
      corrected_pinyin: best.ref === question.reference_zh ? question.reference_pinyin : "",
      issues: [],
      praise: `Correct and natural, and you used the pattern "${question.grammar_focus}".`,
      tip: "",
    };
  }

  const extra = runs([...input], best.keepA);
  const missing = runs([...clean(best.ref)], best.keepB);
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

  const corrected = {
    corrected_zh: best.ref,
    corrected_pinyin: best.ref === question.reference_zh ? question.reference_pinyin : "",
  };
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
