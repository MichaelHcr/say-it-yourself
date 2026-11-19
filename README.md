# Lingo Judge (prototype)

Demo of the PRD feature "AI quality judge": each lesson ends with the learner writing an
original sentence, and an AI tutor checks it. This prototype assumes an English speaker
learning beginner Chinese (about HSK 1).

- Claude writes 5 short English sentences to translate, each with reference answers and hint words.
- The learner types a translation in Chinese characters or pinyin.
- Claude judges it: was the meaning conveyed, grammar and readability scores (1–5), a
  corrected version, specific issues with explanations, praise and a tip.
- No penalty: unlimited retries, XP for every attempt, and a "Feedback seems wrong?" button
  (a stub for now; in the PRD it routes to a human reviewer).

## Run it

1. `npm install`
2. Copy `.env.example` to `.env.local` and paste your Anthropic API key.
3. `npm run dev`, then open http://localhost:3000

## Code

- `src/lib/ai.ts`: the two Claude calls (question generator and judge), with Zod schemas for structured output.
- `src/app/api/questions/route.ts`, `src/app/api/judge/route.ts`: API routes.
- `src/app/page.tsx`: the whole UI (start screen, question, feedback, lesson summary).
