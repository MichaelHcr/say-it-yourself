import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { JudgementSchema, QuestionSchema } from "./ai";

// "Feedback seems wrong?" reports. In the PRD these go to a human reviewer; in the
// prototype they are appended to a local JSON Lines file and listed at /review.

const FILE = path.join(process.cwd(), "data", "flags.jsonl");

export const FlagInputSchema = z.object({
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
        return [JSON.parse(line) as Flag];
      } catch {
        return [];
      }
    })
    .reverse();
}
