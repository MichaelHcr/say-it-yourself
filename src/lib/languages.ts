// Target languages the learner can practise. Safe to import from client components:
// AI prompt details live in ai.ts.

export const LANGUAGE_IDS = ["zh", "ja", "en"] as const;
export type LanguageId = (typeof LANGUAGE_IDS)[number];

export type LanguageInfo = {
  id: LanguageId;
  /** Name shown to the learner, e.g. "Write this in Japanese". */
  name: string;
  /** Short level label for the start screen. */
  level: string;
  /** What the pronunciation line is called, or null when there is none. */
  readingName: string | null;
  placeholder: string;
  /** BCP 47 tag for speech synthesis. */
  speechLang: string;
  /** Label for the "characters" issue type (script or spelling problems). */
  charactersLabel: string;
  /** True for the English-to-English mode used to try out the judge. */
  testMode: boolean;
};

export const LANGUAGES: Record<LanguageId, LanguageInfo> = {
  zh: {
    id: "zh",
    name: "Chinese",
    level: "Beginner · HSK 1",
    readingName: "Pinyin",
    placeholder: "Type in Chinese (characters or pinyin)",
    speechLang: "zh-CN",
    charactersLabel: "Characters",
    testMode: false,
  },
  ja: {
    id: "ja",
    name: "Japanese",
    level: "Beginner · JLPT N5",
    readingName: "Romaji",
    placeholder: "Type in Japanese (kana, kanji or romaji)",
    speechLang: "ja-JP",
    charactersLabel: "Writing",
    testMode: false,
  },
  en: {
    id: "en",
    name: "English",
    level: "Test mode · rewrite in English",
    readingName: null,
    placeholder: "Rewrite it in English, in your own words",
    speechLang: "en-US",
    charactersLabel: "Spelling",
    testMode: true,
  },
};

export function isLanguageId(value: unknown): value is LanguageId {
  return typeof value === "string" && (LANGUAGE_IDS as readonly string[]).includes(value);
}
