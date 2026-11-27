# Say It Yourself: AI sentence judge (prototype)

Prototype of the PRD's MVP feature, the **AI quality judge** (PRD Part 1, Group 9): a lesson ends with the
learner writing an original sentence, and an AI tutor checks it with no penalty for mistakes.

## Summary

- **What it does:** Claude writes 5 beginner sentences in English for you to translate. You type your own
  translation, and Claude judges it: whether the meaning came across, grammar and readability scores (1–5),
  a corrected version, specific mistakes with explanations, praise and a tip.
- **Languages:** Chinese (HSK 1; characters or pinyin), Japanese (JLPT N5; kana, kanji or romaji), and an
  English "test mode" (rewrite in your own words) for trying the judge without a second language.
- **PRD guardrails:** unlimited retries, XP for every attempt, reference answers shown on request, and a
  "Feedback seems wrong?" button. Reports are saved to `data/flags.jsonl` and listed at `/review`
  (standing in for the human-reviewer queue).
- **Status:** works end to end with a real API key (tested on all three languages; each AI call takes about 2–10 s).
  Not built yet: speaking input, accounts, saving progress, deployment.

## Run it

```bash
npm install
cp .env.example .env.local   # then paste your Anthropic API key into .env.local
npm run dev                  # open http://localhost:3000
```

**No key?** The app runs in **demo mode**: fixed questions (about 10–15 per language) and a simple checker that
compares your answer with the reference answers. Good for trying the UI; the real feedback needs a key.
Set `LINGO_DEMO=1` to force demo mode.

## Code map

| File | What it is |
| --- | --- |
| `src/lib/ai.ts` | The two Claude calls (question writer and judge), with prompts and Zod output schemas |
| `src/lib/languages.ts` | Language list and per-language UI settings |
| `src/lib/demo.ts` | Offline demo mode (question pool and reference-based checker) |
| `src/app/api/*` | API routes: `questions`, `judge`, `flag`, `status` |
| `src/lib/flags.ts`, `src/app/review/page.tsx` | "Feedback seems wrong?" storage and review page |
| `src/app/page.tsx` | The whole UI: start screen, question, feedback, lesson summary |

Stack: Next.js 16 (App Router), TypeScript, Tailwind v4, Anthropic SDK (`claude-opus-5-5`).
