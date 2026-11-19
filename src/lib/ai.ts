import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";

// Two AI calls power the demo:
// 1. generateQuestions: writes short English sentences for the learner to translate,
//    each with a reference answer (stand-in for the PRD's expert-written references).
// 2. judgeAnswer: checks whether the learner got the meaning across, then grades
//    grammar and readability and suggests a corrected version.

const client = new Anthropic();
const MODEL = "claude-opus-5-5";

// ---------- Question generation ----------

export const QuestionSchema = z.object({
  english: z.string().describe("The English sentence the learner translates"),
  reference_zh: z.string().describe("A natural reference translation in simplified Chinese"),
  reference_pinyin: z.string().describe("Pinyin with tone marks for reference_zh"),
  alternatives: z
    .array(z.string())
    .describe("1-3 other correct translations in simplified Chinese (different word choice or order)"),
  hint_words: z
    .array(
      z.object({
        zh: z.string(),
        pinyin: z.string(),
        en: z.string(),
      }),
    )
    .describe("2-4 key words the learner may need, in the order they appear"),
  grammar_focus: z.string().describe("The one grammar point this sentence practices, in a few English words"),
});

export type Question = z.infer<typeof QuestionSchema>;

const QuestionSetSchema = z.object({ questions: z.array(QuestionSchema) });

export async function generateQuestions(count: number, topic?: string): Promise<Question[]> {
  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: "low", format: betaZodOutputFormat(QuestionSetSchema) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: `You write translation exercises for an English speaker learning Mandarin Chinese at a beginner level (about HSK 1).

Rules for each sentence:
- 4 to 9 Chinese characters in the reference answer; one clause.
- Only HSK 1 vocabulary, plus at most one very common HSK 2 word.
- Practice one basic pattern, such as 是 sentences, 有/没有, 很 + adjective, 吗 / 呢 questions, 不 negation, 想/要/喜欢 + verb, time words before the verb, 在 + place, measure word 个, or 了 for completed actions.
- Everyday situations a traveller or new friend would meet: food, family, weather, plans, places.
- The English must have one clear meaning, so a learner knows what to say.
- Vary the patterns across the set; no two sentences should practice the same thing.
- Use simplified characters and pinyin with tone marks.`,
    messages: [
      {
        role: "user",
        content: `Write ${count} exercises${topic ? ` about: ${topic}` : ""}. Order them from easiest to hardest.`,
      },
    ],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new Error("The AI could not write questions this time. Please try again.");
  }
  return response.parsed_output.questions.slice(0, count);
}

// ---------- Judge ----------

export const JudgementSchema = z.object({
  meaning: z
    .enum(["conveyed", "partly", "missed"])
    .describe("Would a native speaker understand the intended meaning?"),
  grammar_score: z.number().int().min(1).max(5).describe("1 = many grammar errors, 5 = grammatically correct"),
  readability_score: z
    .number()
    .int()
    .min(1)
    .max(5)
    .describe("1 = hard to read or unnatural, 5 = reads like something a native speaker would say"),
  verdict: z
    .enum(["excellent", "good", "needs_work"])
    .describe("excellent = correct and natural; good = understandable with small issues; needs_work = meaning missed or major errors"),
  corrected_zh: z
    .string()
    .describe("The learner's sentence with the fewest changes needed to be correct and natural. Same as the input if it is already correct."),
  corrected_pinyin: z.string().describe("Pinyin with tone marks for corrected_zh"),
  issues: z
    .array(
      z.object({
        type: z.enum(["grammar", "word_choice", "word_order", "missing_word", "extra_word", "characters", "naturalness"]),
        learner_text: z.string().describe("The part of the learner's sentence with the problem (empty if something is missing)"),
        suggestion: z
          .string()
          .describe(
            "Only the Chinese words that replace learner_text (or that are missing), not the whole sentence. For word order, the reordered phrase. Empty if the fix is to delete learner_text.",
          ),
        explanation: z.string().describe("One or two short, friendly English sentences explaining why"),
      }),
    )
    .describe("Specific problems, most important first. Empty if none."),
  praise: z.string().describe("One short, specific sentence on what the learner did well, in English"),
  tip: z.string().describe("One short English tip for next time, or empty if none is needed"),
});

export type Judgement = z.infer<typeof JudgementSchema>;

export async function judgeAnswer(question: Question, answer: string): Promise<Judgement> {
  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    output_config: { effort: "low", format: betaZodOutputFormat(JudgementSchema) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: `You are a warm, precise Mandarin Chinese tutor checking a beginner's translation (about HSK 1). The learner speaks English.

How to judge:
1. Meaning first. Decide whether a native speaker would understand what the English sentence means. Many translations are correct: accept any natural wording, not only the reference answers.
2. Then grammar and readability. Point out real errors (word order, missing 的/了/吗, wrong measure word, wrong character, unnatural wording). Do not invent problems; if the sentence is correct, return no issues.
3. The corrected version keeps the learner's own words wherever possible. Do not swap in the reference answer if the learner's version is fine.
4. Explanations are short and in plain English for a beginner, with no grammar jargon beyond basics.
5. Encourage the learner: mistakes are part of learning and cost them nothing here.

Special cases:
- If the learner wrote pinyin instead of characters, judge the meaning and grammar from the pinyin, add one "characters" issue showing the characters, and do not lower the scores for it.
- Ignore punctuation and spaces.
- If the answer is empty, in English, or unrelated, set meaning to "missed", verdict to "needs_work", and gently say what was expected.`,
    messages: [
      {
        role: "user",
        content: `English sentence: ${question.english}
Reference answers: ${[question.reference_zh, ...question.alternatives].join(" / ")}
Grammar focus: ${question.grammar_focus}

Learner's answer:
<answer>${answer}</answer>`,
      },
    ],
  });

  if (response.stop_reason === "refusal" || !response.parsed_output) {
    throw new Error("The AI could not check this answer. Please try again.");
  }
  return response.parsed_output;
}

export function describeError(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) return "The Anthropic API key is missing or invalid (check .env.local).";
  if (error instanceof Anthropic.RateLimitError) return "Too many requests right now. Wait a moment and try again.";
  if (error instanceof Anthropic.APIError) return `AI service error (${error.status}). Please try again.`;
  if (error instanceof Error && error.message.includes("Could not resolve authentication method")) {
    return "No Anthropic API key found. Add ANTHROPIC_API_KEY to .env.local, or leave it empty for demo mode.";
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}
