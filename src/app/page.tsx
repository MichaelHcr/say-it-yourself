"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Judgement, Question } from "@/lib/ai";
import { isLanguageId, LANGUAGE_IDS, LANGUAGES, type LanguageId, type LanguageInfo } from "@/lib/languages";

type Phase = "start" | "loading" | "lesson" | "done";

type Result = {
  question: Question;
  attempts: number;
  best: Judgement["verdict"] | "skipped";
  firstTry: Judgement["verdict"] | "skipped";
};

const TOPICS = ["Everyday life", "Food & drinks", "Family & friends", "Travel", "Weather & time"];
const LESSON_LENGTH = 5;
const VERDICT_RANK = { skipped: 0, needs_work: 1, good: 2, excellent: 3 } as const;
const LANGUAGE_KEY = "lingo-judge:language";

// The chosen language is remembered per browser. Reading it through
// useSyncExternalStore keeps server render ("zh") and hydration consistent.
const languageListeners = new Set<() => void>();

function readSavedLanguage(): LanguageId {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    if (isLanguageId(saved)) return saved;
  } catch {}
  return "zh";
}

function saveLanguage(id: LanguageId) {
  try {
    localStorage.setItem(LANGUAGE_KEY, id);
  } catch {}
  memoryLanguage = id;
  languageListeners.forEach((l) => l());
}

// Fallback when storage is unavailable (private mode, blocked site data).
let memoryLanguage: LanguageId | null = null;

function useSavedLanguage(): LanguageId {
  return useSyncExternalStore(
    (listener) => {
      languageListeners.add(listener);
      return () => languageListeners.delete(listener);
    },
    () => memoryLanguage ?? readSavedLanguage(),
    () => "zh",
  );
}

export default function Home() {
  const [phase, setPhase] = useState<Phase>("start");
  const [topic, setTopic] = useState(TOPICS[0]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [demo, setDemo] = useState(false);
  const language = useSavedLanguage();
  const lang = LANGUAGES[language];

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => setDemo(Boolean(d.demo)))
      .catch(() => {});
  }, []);

  async function startLesson() {
    setPhase("loading");
    setError(null);
    try {
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language, count: LESSON_LENGTH, topic }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not load questions.");
      setQuestions(data.questions);
      setDemo(Boolean(data.demo));
      setIndex(0);
      setResults([]);
      setPhase("lesson");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load questions.");
      setPhase("start");
    }
  }

  function finishQuestion(result: Result) {
    const next = [...results, result];
    setResults(next);
    if (index + 1 >= questions.length) setPhase("done");
    else setIndex(index + 1);
  }

  if (phase === "start" || phase === "loading") {
    return (
      <StartScreen
        topic={topic}
        setTopic={setTopic}
        language={language}
        setLanguage={saveLanguage}
        onStart={startLesson}
        loading={phase === "loading"}
        error={error}
        demo={demo}
      />
    );
  }
  if (phase === "done") {
    return <DoneScreen results={results} lang={lang} onRestart={() => setPhase("start")} />;
  }
  return (
    <LessonQuestion
      key={index}
      question={questions[index]}
      index={index}
      total={questions.length}
      lang={lang}
      demo={demo}
      onFinish={finishQuestion}
      onQuit={() => setPhase("start")}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Start screen                                                        */
/* ------------------------------------------------------------------ */

function StartScreen({
  topic,
  setTopic,
  language,
  setLanguage,
  onStart,
  loading,
  error,
  demo,
}: {
  topic: string;
  setTopic: (t: string) => void;
  language: LanguageId;
  setLanguage: (id: LanguageId) => void;
  onStart: () => void;
  loading: boolean;
  error: string | null;
  demo: boolean;
}) {
  const lang = LANGUAGES[language];
  return (
    <main className="flex flex-1 flex-col items-center px-4 py-10">
      <div className="flex w-full max-w-md flex-col items-center gap-6 text-center">
        <div className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-widest text-green">
          <span className="rounded-lg bg-green-light px-2 py-1">Prototype</span> {lang.name} · {lang.level}
        </div>
        <Mascot className="h-32 w-32 animate-bob" />
        <h1 className="text-3xl font-black text-ink">Say it yourself</h1>
        <p className="text-[17px] leading-relaxed text-muted">
          {lang.testMode
            ? `Test mode for trying the app without a second language: rewrite ${LESSON_LENGTH} short English sentences in your own words.`
            : `Translate ${LESSON_LENGTH} short sentences into ${lang.name} in your own words.`}{" "}
          An AI tutor checks your meaning, grammar and readability, and shows you a better version.
        </p>

        <div className="flex items-center gap-2 rounded-2xl bg-green-light px-4 py-3 text-left text-sm font-bold text-green-dark">
          <Heart className="h-5 w-5 shrink-0" />
          No hearts lost here. Mistakes are free, and you can retry as many times as you like.
        </div>

        <div className="w-full text-left">
          <div id="language-label" className="mb-2 text-sm font-extrabold uppercase tracking-wide text-muted">
            I want to practise
          </div>
          <div role="radiogroup" aria-labelledby="language-label" className="grid grid-cols-3 gap-2">
            {LANGUAGE_IDS.map((id) => {
              const l = LANGUAGES[id];
              const selected = id === language;
              return (
                <button
                  key={id}
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setLanguage(id)}
                  disabled={loading}
                  className={`flex flex-col items-center gap-0.5 rounded-xl border-2 border-b-4 px-2 py-2.5 transition-colors ${
                    selected ? "border-blue bg-[#ddf4ff]" : "border-line bg-white hover:bg-soft"
                  }`}
                >
                  <span lang={l.speechLang} className={`text-2xl font-black ${selected ? "text-blue" : "text-ink"}`}>
                    {id === "zh" ? "中" : id === "ja" ? "あ" : "Aa"}
                  </span>
                  <span className={`text-sm font-bold ${selected ? "text-blue" : "text-ink"}`}>{l.name}</span>
                  {l.testMode && <span className="text-[11px] font-bold uppercase text-muted">Test mode</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="w-full text-left">
          <div className="mb-2 text-sm font-extrabold uppercase tracking-wide text-muted">Pick a topic</div>
          <div className="flex flex-wrap gap-2">
            {TOPICS.map((t) => (
              <button
                key={t}
                onClick={() => setTopic(t)}
                disabled={loading}
                className={`rounded-xl border-2 border-b-4 px-3 py-2 text-sm font-bold transition-colors ${
                  topic === t
                    ? "border-blue bg-[#ddf4ff] text-blue"
                    : "border-line bg-white text-ink hover:bg-soft"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {demo && <DemoNotice />}

        {error && (
          <div className="w-full rounded-2xl bg-red-light px-4 py-3 text-left text-sm font-bold text-red-dark">
            {error}
          </div>
        )}

        <button className="btn btn-green w-full" onClick={onStart} disabled={loading}>
          {loading ? "Writing your lesson…" : "Start lesson"}
        </button>
      </div>
    </main>
  );
}

/* ------------------------------------------------------------------ */
/* One question                                                        */
/* ------------------------------------------------------------------ */

function LessonQuestion({
  question,
  index,
  total,
  lang,
  demo,
  onFinish,
  onQuit,
}: {
  question: Question;
  index: number;
  total: number;
  lang: LanguageInfo;
  demo: boolean;
  onFinish: (r: Result) => void;
  onQuit: () => void;
}) {
  const [answer, setAnswer] = useState("");
  const [checking, setChecking] = useState(false);
  const [judgement, setJudgement] = useState<Judgement | null>(null);
  const [submitted, setSubmitted] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [best, setBest] = useState<Result["best"]>("skipped");
  const [firstTry, setFirstTry] = useState<Result["firstTry"] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [showRefs, setShowRefs] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function check() {
    const text = answer.trim();
    if (!text || checking) return;
    setChecking(true);
    setError(null);
    try {
      const res = await fetch("/api/judge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: lang.id, question, answer: text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not check your answer.");
      const j: Judgement = data.judgement;
      setJudgement(j);
      setSubmitted(text);
      setAttempts((a) => a + 1);
      setFirstTry((f) => f ?? j.verdict);
      setBest((b) => (VERDICT_RANK[j.verdict] > VERDICT_RANK[b] ? j.verdict : b));
      setShowRefs(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not check your answer.");
    } finally {
      setChecking(false);
    }
  }

  function retry() {
    setJudgement(null);
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function next(skipped = false) {
    onFinish({
      question,
      attempts,
      best: skipped && best === "skipped" ? "skipped" : best,
      firstTry: firstTry ?? "skipped",
    });
  }

  const progress = ((index + (judgement ? 1 : 0)) / total) * 100;

  return (
    <div className="flex min-h-dvh flex-col">
      {/* Top bar */}
      <header className="mx-auto flex w-full max-w-3xl items-center gap-4 px-4 pt-6">
        <button onClick={onQuit} aria-label="Quit lesson" className="text-[#afafaf] hover:text-muted">
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-line">
          <div
            className="relative h-full rounded-full bg-green transition-[width] duration-500"
            style={{ width: `${Math.max(progress, 3)}%` }}
          >
            <div className="absolute inset-x-2 top-1 h-1 rounded-full bg-white/30" />
          </div>
        </div>
        {demo && (
          <span className="rounded-lg bg-soft px-2 py-1 text-xs font-extrabold uppercase text-muted" title="No API key: offline demo checker">
            Demo
          </span>
        )}
        <div className="flex items-center gap-1 font-extrabold text-red" title="No-penalty practice">
          <Heart className="h-6 w-6" /> ∞
        </div>
      </header>

      {/* Body */}
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pb-64 pt-8">
        <div>
          <div className="mb-1 flex items-center gap-2 text-sm font-extrabold uppercase tracking-wide text-[#ce82ff]">
            <span className="rounded-md bg-[#f6e6ff] px-2 py-0.5">New</span> Say it in your own words
          </div>
          <h2 className="text-2xl font-black text-ink sm:text-3xl">
            {lang.testMode ? "Rewrite this in your own words" : `Write this in ${lang.name}`}
          </h2>
        </div>

        {/* Mascot + speech bubble */}
        <div className="flex items-end gap-3">
          <Mascot className="h-24 w-24 shrink-0" />
          <div className="relative mb-6 rounded-2xl border-2 border-line px-4 py-3">
            <div className="absolute -left-[9px] bottom-4 h-4 w-4 rotate-45 border-b-2 border-l-2 border-line bg-white" />
            <p className="text-lg font-bold text-ink">{question.english}</p>
          </div>
        </div>

        {/* Hint chips */}
        <div>
          <div className="mb-2 text-xs font-extrabold uppercase tracking-wide text-[#afafaf]">
            Need a word? Tap to peek
          </div>
          <div className="flex flex-wrap gap-2">
            {question.hint_words.map((w, i) => {
              const open = revealed.has(i);
              return (
                <button
                  key={i}
                  onClick={() => setRevealed((s) => new Set(s).add(i))}
                  className="rounded-xl border-2 border-b-4 border-line bg-white px-3 py-1.5 text-left text-sm font-bold hover:bg-soft"
                >
                  {open ? (
                    <span>
                      <span lang={lang.speechLang} className="text-base text-ink">{w.text}</span>{" "}
                      {w.reading && <span className="text-muted">{w.reading}</span>}
                    </span>
                  ) : (
                    <span className="text-blue">{w.en}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Answer box */}
        <textarea
          ref={inputRef}
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (!judgement) check();
            }
          }}
          readOnly={!!judgement || checking}
          placeholder={lang.placeholder}
          lang={lang.speechLang}
          rows={3}
          className="w-full resize-none rounded-2xl border-2 border-line bg-soft p-4 text-xl text-ink outline-none placeholder:text-[#afafaf] focus:border-blue focus:bg-white read-only:opacity-80"
        />

        {error && (
          <div className="rounded-2xl bg-red-light px-4 py-3 text-sm font-bold text-red-dark">{error}</div>
        )}

        {/* Detailed feedback */}
        {judgement && (
          <FeedbackDetail
            judgement={judgement}
            submitted={submitted}
            question={question}
            showRefs={showRefs}
            setShowRefs={setShowRefs}
            lang={lang}
            demo={demo}
          />
        )}
      </main>

      {/* Bottom bar */}
      <BottomBar
        judgement={judgement}
        checking={checking}
        canCheck={answer.trim().length > 0}
        onCheck={check}
        onSkip={() => next(true)}
        onRetry={retry}
        onContinue={() => next()}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Feedback                                                            */
/* ------------------------------------------------------------------ */

const ISSUE_LABEL: Record<Judgement["issues"][number]["type"], string> = {
  grammar: "Grammar",
  word_choice: "Word choice",
  word_order: "Word order",
  missing_word: "Missing word",
  extra_word: "Extra word",
  characters: "Characters",
  naturalness: "Sounds more natural",
};

const MEANING_LABEL = {
  conveyed: { text: "Meaning got across", tone: "text-green-dark bg-green-light" },
  partly: { text: "Meaning partly clear", tone: "text-amber-dark bg-amber-light" },
  missed: { text: "Meaning didn't come through", tone: "text-red-dark bg-red-light" },
} as const;

function FeedbackDetail({
  judgement: j,
  submitted,
  question,
  showRefs,
  setShowRefs,
  lang,
  demo,
}: {
  judgement: Judgement;
  submitted: string;
  question: Question;
  showRefs: boolean;
  setShowRefs: (v: boolean) => void;
  lang: LanguageInfo;
  demo: boolean;
}) {
  const [flag, setFlag] = useState<"idle" | "open" | "sending" | "sent">("idle");
  const [note, setNote] = useState("");
  const [flagError, setFlagError] = useState<string | null>(null);

  async function sendFlag() {
    setFlag("sending");
    setFlagError(null);
    try {
      const res = await fetch("/api/flag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: lang.id,
          question,
          answer: submitted,
          judgement: j,
          note: note.trim(),
          demo,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not send your report.");
      setFlag("sent");
    } catch (e) {
      setFlagError(e instanceof Error ? e.message : "Could not send your report.");
      setFlag("open");
    }
  }

  const changed = normalize(j.corrected) !== normalize(submitted);
  return (
    <section className="card flex flex-col gap-5 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-lg px-2.5 py-1 text-sm font-extrabold ${MEANING_LABEL[j.meaning].tone}`}>
          {MEANING_LABEL[j.meaning].text}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <ScoreBar label="Grammar" score={j.grammar_score} />
        <ScoreBar label="Readability" score={j.readability_score} />
      </div>

      {j.praise && (
        <p className="flex gap-2 text-[15px] font-semibold text-ink">
          <span aria-hidden>👏</span>
          {j.praise}
        </p>
      )}

      {changed && (
        <div>
          <div className="mb-1 text-xs font-extrabold uppercase tracking-wide text-muted">A better version</div>
          <div className="flex items-start gap-3 rounded-xl bg-soft p-3">
            <SpeakButton text={j.corrected} lang={lang.speechLang} />
            <div>
              <div lang={lang.speechLang} className="text-xl font-bold text-ink">
                {j.corrected}
              </div>
              {j.corrected_reading && <div className="text-sm text-muted">{j.corrected_reading}</div>}
            </div>
          </div>
        </div>
      )}

      {j.issues.length > 0 && (
        <ul className="flex flex-col gap-3">
          {j.issues.map((issue, i) => (
            <li key={i} className="rounded-xl border-2 border-line p-3">
              <div className="mb-1 text-xs font-extrabold uppercase tracking-wide text-blue">
                {issue.type === "characters" ? lang.charactersLabel : ISSUE_LABEL[issue.type]}
              </div>
              <div className="mb-1 flex flex-wrap items-center gap-2 text-lg">
                {issue.learner_text && (
                  <span lang={lang.speechLang} className="text-red-dark line-through decoration-2">
                    {issue.learner_text}
                  </span>
                )}
                {issue.learner_text && issue.suggestion && <span className="text-muted">→</span>}
                {issue.suggestion && (
                  <span lang={lang.speechLang} className="font-bold text-green-dark">
                    {issue.suggestion}
                  </span>
                )}
              </div>
              <p className="text-[15px] text-muted">{issue.explanation}</p>
            </li>
          ))}
        </ul>
      )}

      {j.tip && (
        <p className="rounded-xl bg-[#ddf4ff] px-3 py-2 text-[15px] font-semibold text-[#1899d6]">
          💡 {j.tip}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-line pt-4 text-sm font-bold">
        <button className="text-blue hover:underline" onClick={() => setShowRefs(!showRefs)}>
          {showRefs ? "Hide" : "Show"} other ways to say it
        </button>
        {flag === "sent" ? (
          <span className="text-muted">Thanks! Sent to a human reviewer.</span>
        ) : flag === "idle" ? (
          <button className="flex items-center gap-1 text-muted hover:text-ink" onClick={() => setFlag("open")}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 21V4h11l-2 4 2 4H5" />
            </svg>
            Feedback seems wrong?
          </button>
        ) : null}
      </div>

      {(flag === "open" || flag === "sending") && (
        <div className="-mt-2 flex flex-col gap-2">
          <label htmlFor="flag-note" className="text-sm font-bold text-ink">
            What looks wrong? <span className="font-semibold text-muted">(optional)</span>
          </label>
          <textarea
            id="flag-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={2}
            autoFocus
            placeholder="e.g. My answer is also correct"
            className="w-full resize-none rounded-xl border-2 border-line bg-soft p-3 text-[15px] text-ink outline-none focus:border-blue focus:bg-white"
          />
          {flagError && <div className="text-sm font-bold text-red-dark">{flagError}</div>}
          <div className="flex justify-end gap-2">
            <button className="btn btn-ghost btn-sm" onClick={() => setFlag("idle")} disabled={flag === "sending"}>
              Cancel
            </button>
            <button className="btn btn-blue btn-sm" onClick={sendFlag} disabled={flag === "sending"}>
              {flag === "sending" ? "Sending…" : "Send to reviewer"}
            </button>
          </div>
        </div>
      )}

      {showRefs && (
        <ul className="-mt-2 flex flex-col gap-2">
          {[question.reference, ...question.alternatives].map((s, i) => (
            <li key={i} className="flex items-center gap-3">
              <SpeakButton text={s} lang={lang.speechLang} small />
              <span lang={lang.speechLang} className="text-lg text-ink">
                {s}
              </span>
              {i === 0 && question.reference_reading && (
                <span className="text-sm text-muted">{question.reference_reading}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ScoreBar({ label, score }: { label: string; score: number }) {
  const color = score >= 4 ? "bg-green" : score === 3 ? "bg-amber" : "bg-red";
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm font-extrabold text-ink">
        <span>{label}</span>
        <span className="text-muted">{score}/5</span>
      </div>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <div key={n} className={`h-2.5 flex-1 rounded-full ${n <= score ? color : "bg-line"}`} />
        ))}
      </div>
    </div>
  );
}

const PANEL = {
  excellent: { title: "Excellent!", bg: "bg-green-light", text: "text-green-dark", btn: "btn-green" },
  good: { title: "Nice, almost perfect!", bg: "bg-green-light", text: "text-green-dark", btn: "btn-green" },
  needs_work: { title: "Good try, let's polish it", bg: "bg-amber-light", text: "text-amber-dark", btn: "btn-amber" },
} as const;

function BottomBar({
  judgement,
  checking,
  canCheck,
  onCheck,
  onSkip,
  onRetry,
  onContinue,
}: {
  judgement: Judgement | null;
  checking: boolean;
  canCheck: boolean;
  onCheck: () => void;
  onSkip: () => void;
  onRetry: () => void;
  onContinue: () => void;
}) {
  if (!judgement) {
    return (
      <footer className="fixed inset-x-0 bottom-0 border-t-2 border-line bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-5">
          <button className="btn btn-ghost" onClick={onSkip} disabled={checking}>
            Skip
          </button>
          <button className="btn btn-green min-w-40" onClick={onCheck} disabled={!canCheck || checking}>
            {checking ? "Checking…" : "Check"}
          </button>
        </div>
      </footer>
    );
  }
  const p = PANEL[judgement.verdict];
  return (
    <footer className={`fixed inset-x-0 bottom-0 animate-slide-up ${p.bg}`}>
      <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white ${p.text}`}>
            {judgement.verdict === "needs_work" ? (
              <span className="text-2xl font-black">!</span>
            ) : (
              <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            )}
          </div>
          <div>
            <div className={`text-2xl font-black ${p.text}`}>{p.title}</div>
            <div className={`text-sm font-bold ${p.text} opacity-80`}>
              {judgement.verdict === "excellent" ? "+15 XP · you nailed it" : "+10 XP · no penalty for retrying"}
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <button className="btn btn-ghost flex-1 sm:flex-none" onClick={onRetry}>
            Try again
          </button>
          <button className={`btn ${p.btn} flex-1 sm:min-w-40 sm:flex-none`} onClick={onContinue} autoFocus>
            Continue
          </button>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------------------------------------------ */
/* Done screen                                                         */
/* ------------------------------------------------------------------ */

function DoneScreen({
  results,
  lang,
  onRestart,
}: {
  results: Result[];
  lang: LanguageInfo;
  onRestart: () => void;
}) {
  const xp = results.reduce((sum, r) => sum + (r.best === "skipped" ? 0 : r.best === "excellent" ? 15 : 10), 0);
  const attempted = results.filter((r) => r.best !== "skipped").length;
  const polished = results.filter((r) => r.best === "excellent").length;
  const improved = results.filter(
    (r) => r.firstTry !== "skipped" && VERDICT_RANK[r.best] > VERDICT_RANK[r.firstTry],
  ).length;

  return (
    <main className="flex flex-1 flex-col items-center px-4 py-10">
      <div className="flex w-full max-w-md flex-col items-center gap-6 text-center">
        <Mascot className="h-32 w-32 animate-bob" happy />
        <h1 className="text-3xl font-black text-amber-dark">Lesson complete!</h1>
        <div className="grid w-full grid-cols-3 gap-3">
          <Stat label="Total XP" value={String(xp)} color="#ffc800" />
          <Stat label="Sentences" value={`${attempted}/${results.length}`} color="#58cc02" />
          <Stat label="Improved" value={String(improved)} color="#1cb0f6" />
        </div>
        <p className="text-muted">
          You wrote {attempted} original {attempted === 1 ? "sentence" : "sentences"} in {lang.name}
          {polished > 0 ? `, and ${polished} ended up excellent` : ""}.
          {improved > 0 ? ` Retrying paid off on ${improved}.` : ""}
        </p>
        <ul className="card w-full divide-y-2 divide-line text-left">
          {results.map((r, i) => (
            <li key={i} className="flex items-center justify-between gap-3 px-4 py-3">
              <div>
                <div className="font-bold text-ink">{r.question.english}</div>
                <div className="text-sm text-muted">{r.question.reference}</div>
              </div>
              <VerdictBadge v={r.best} />
            </li>
          ))}
        </ul>
        <button className="btn btn-green w-full" onClick={onRestart}>
          New lesson
        </button>
      </div>
    </main>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border-2" style={{ borderColor: color }}>
      <div className="py-1 text-xs font-extrabold uppercase text-white" style={{ background: color }}>
        {label}
      </div>
      <div className="py-3 text-2xl font-black" style={{ color }}>
        {value}
      </div>
    </div>
  );
}

function VerdictBadge({ v }: { v: Result["best"] }) {
  const map = {
    excellent: ["Excellent", "bg-green-light text-green-dark"],
    good: ["Good", "bg-green-light text-green-dark"],
    needs_work: ["Keep practicing", "bg-amber-light text-amber-dark"],
    skipped: ["Skipped", "bg-soft text-muted"],
  } as const;
  const [text, tone] = map[v];
  return <span className={`shrink-0 rounded-lg px-2 py-1 text-xs font-extrabold ${tone}`}>{text}</span>;
}

/* ------------------------------------------------------------------ */
/* Small pieces                                                        */
/* ------------------------------------------------------------------ */

function normalize(s: string) {
  return s.replace(/[\s，。！？、,.!?「」]/g, "").toLowerCase();
}

function SpeakButton({ text, lang, small = false }: { text: string; lang: string; small?: boolean }) {
  function speak() {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.85;
    window.speechSynthesis.speak(u);
  }
  return (
    <button
      onClick={speak}
      aria-label="Listen"
      className={`flex shrink-0 items-center justify-center rounded-xl bg-blue text-white ${small ? "h-8 w-8" : "h-10 w-10"} border-b-4 border-[#1899d6] active:translate-y-0.5`}
    >
      <svg viewBox="0 0 24 24" className={small ? "h-4 w-4" : "h-5 w-5"} fill="currentColor">
        <path d="M4 9v6h4l5 4V5L8 9H4z" />
        <path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );
}

function DemoNotice() {
  return (
    <div className="w-full rounded-2xl border-2 border-dashed border-line px-4 py-3 text-left text-sm text-muted">
      <span className="font-extrabold text-ink">Demo mode.</span> No Anthropic API key is set, so lessons use a
      fixed set of sentences and a simple checker that compares with reference answers. Add a key to{" "}
      <code className="rounded bg-soft px-1">.env.local</code> for AI-written questions and the AI tutor.
    </div>
  );
}

function Heart({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.2 5.4 3.2 1.8-2 3.3-3.2 5.4-3.2 3.6 0 5.8 3.7 4.2 7.3C19.5 16.4 12 21 12 21z" />
    </svg>
  );
}

// Original mascot: "Bao", a little green steamed bun.
function Mascot({ className, happy = false }: { className?: string; happy?: boolean }) {
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <ellipse cx="60" cy="108" rx="34" ry="6" fill="#000" opacity="0.08" />
      <path d="M14 78c0-30 20-54 46-54s46 24 46 54c0 14-12 24-46 24S14 92 14 78z" fill="#58cc02" />
      <path d="M14 78c0 14 12 24 46 24s46-10 46-24c0 8-14 16-46 16S14 86 14 78z" fill="#46a302" />
      <path d="M60 24c-4 6-4 12 0 16 4-4 4-10 0-16z" fill="#89e219" />
      <path d="M48 30c2 6 6 9 12 10M72 30c-2 6-6 9-12 10" stroke="#46a302" strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx="44" cy="64" rx="9" ry="10" fill="#fff" />
      <ellipse cx="76" cy="64" rx="9" ry="10" fill="#fff" />
      {happy ? (
        <>
          <path d="M38 65q6-7 12 0M70 65q6-7 12 0" stroke="#3c3c3c" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="46" cy="66" r="4.5" fill="#3c3c3c" />
          <circle cx="78" cy="66" r="4.5" fill="#3c3c3c" />
          <circle cx="47.5" cy="64.5" r="1.5" fill="#fff" />
          <circle cx="79.5" cy="64.5" r="1.5" fill="#fff" />
        </>
      )}
      <ellipse cx="34" cy="80" rx="6" ry="3.5" fill="#ff9ebb" opacity="0.7" />
      <ellipse cx="86" cy="80" rx="6" ry="3.5" fill="#ff9ebb" opacity="0.7" />
      <path d="M53 80q7 7 14 0" stroke="#3c3c3c" strokeWidth="3.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}
