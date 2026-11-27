import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { JudgementSchema, QuestionSchema } from "./ai";
import { LANGUAGE_IDS } from "./languages";

// "Feedback seems wrong?" reports. In the PRD these go to a human reviewer; in the
// prototype they are appended to a local JSON Lines file and listed at /review.

const FILE = path.join(process.cwd(), "data", "flags.jsonl");

export const FlagInputSchema = z.object({
  language: z.enum(LANGUAGE_IDS).default("zh"),
  question: QuestionSchema,
  answer: z.string().min(1).max(300),
  judgement: JudgementSchema,
  note: z.string().max(500).default(""),
  demo: z.boolean().default(false),
});

export type Flag = z.infer<typeof FlagInputSchema> & { id: string; created_at: string };

export async function addFlag(input: z.infer<typeof FlagInputSchema>): Promise<Flag> {
  const flag: Flag = { ...input, id: crypto.randomUUID(), created_at: new Date().toISOString() };
  await mkdir(path.dirname(FILE), { recursive: true });
  await appendFile(FILE, JSON.stringify(flag) + "\n", "utf8");
  return flag;
}

export async function listFlags(): Promise<Flag[]> {
  const text = await readFile(FILE, "utf8").catch(() => "");
  return text
    .split("\n")
    .filter(Boolean)
    .flatMap((line) => {
      try {
        return [upgradeLegacy(JSON.parse(line))];
      } catch {
        return [];
      }
    })
    .reverse();
}

// Reports saved before multi-language support used Chinese-specific field names.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function upgradeLegacy(raw: any): Flag {
  if (raw.language) return raw as Flag;
  const q = raw.question ?? {};
  const j = raw.judgement ?? {};
  return {
    ...raw,
    language: "zh",
    question: {
      ...q,
      reference: q.reference ?? q.reference_zh ?? "",
      reference_reading: q.reference_reading ?? q.reference_pinyin ?? "",
      hint_words: (q.hint_words ?? []).map((w: Record<string, string>) => ({
        text: w.text ?? w.zh ?? "",
        reading: w.reading ?? w.pinyin ?? "",
        en: w.en ?? "",
      })),
    },
    judgement: {
      ...j,
      corrected: j.corrected ?? j.corrected_zh ?? "",
      corrected_reading: j.corrected_reading ?? j.corrected_pinyin ?? "",
    },
  } as Flag;
}
