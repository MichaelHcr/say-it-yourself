# Lingo Judge (prototype)

Demo of the PRD feature "AI quality judge": each lesson ends with the learner writing an
original sentence, and an AI tutor checks it. This prototype assumes an English speaker
learning beginner Chinese (about HSK 1).

- Claude writes 5 short English sentences to translate, each with reference answers and hint words.
- The learner types a translation in Chinese characters or pinyin.
- Claude judges it: was the meaning conveyed, grammar and readability scores (1–5), a
  corrected version, specific issues with explanations, praise and a tip.
- No penalty: unlimited retries, XP for every attempt, and a "Feedback seems wrong?" button.
  Reports (with an optional note) are saved to `data/flags.jsonl` and listed at `/review`,
  standing in for the PRD's human-reviewer queue.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env.local` and paste your Anthropic API key.
3. `npm run dev`, then open http://localhost:3000

No key? The app runs in **demo mode**: a fixed pool of 15 HSK 1 sentences and a simple checker that
compares the answer with the reference answers (pinyin accepted). It's for trying the UI offline;
the feedback quality of the real AI judge needs a key. Set `LINGO_DEMO=1` to force demo mode.

## Code

- `src/lib/ai.ts`: the two Claude calls (question generator and judge), with Zod schemas for structured output.
- `src/app/api/questions/route.ts`, `src/app/api/judge/route.ts`: API routes.
- `src/lib/demo.ts`: offline demo mode (question pool and reference-based checker).
- `src/lib/flags.ts`, `src/app/api/flag/route.ts`, `src/app/review/page.tsx`: flagged-feedback storage and review page.
- `src/app/page.tsx`: the whole UI (start screen, question, feedback, lesson summary).
