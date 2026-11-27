import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { listFlags } from "@/lib/flags";
import { LANGUAGES } from "@/lib/languages";

export const metadata: Metadata = { title: "Flagged feedback · Review" };

export default function ReviewPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-4 py-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <div className="text-sm font-extrabold uppercase tracking-widest text-green">Human review</div>
          <h1 className="text-3xl font-black text-ink">Flagged feedback</h1>
        </div>
        <Link href="/" className="btn btn-ghost">
          Back to lesson
        </Link>
      </div>
      <p className="text-muted">
        Learners flag AI feedback that looks wrong. In the product a language expert reviews each one; here they
        are stored in <code className="rounded bg-soft px-1">data/flags.jsonl</code>.
      </p>
      <Suspense fallback={<p className="text-muted">Loading reports…</p>}>
        <FlagList />
      </Suspense>
    </main>
  );
}

async function FlagList() {
  await connection(); // read the file on every request
  const flags = await listFlags();
  if (flags.length === 0) {
    return <div className="card p-6 text-center font-bold text-muted">No flagged feedback yet.</div>;
  }
  return (
    <ul className="flex flex-col gap-4">
      {flags.map((f) => (
        <li key={f.id} className="card flex flex-col gap-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
            <span>{new Date(f.created_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</span>
            <span className="flex gap-2">
              <span className="rounded-md bg-[#ddf4ff] px-2 py-0.5 font-bold text-blue">{LANGUAGES[f.language].name}</span>
              {f.demo && <span className="rounded-md bg-soft px-2 py-0.5 font-bold">Demo checker</span>}
              <span className="rounded-md bg-amber-light px-2 py-0.5 font-bold text-amber-dark">
                Verdict: {f.judgement.verdict.replace("_", " ")}
              </span>
            </span>
          </div>
          <div>
            <div className="font-bold text-ink">{f.question.english}</div>
            <div className="text-sm text-muted">Reference: {f.question.reference}</div>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px]">
            <dt className="font-bold text-muted">Learner</dt>
            <dd className="text-lg text-ink">{f.answer}</dd>
            <dt className="font-bold text-muted">AI fix</dt>
            <dd className="text-lg text-ink">{f.judgement.corrected}</dd>
            <dt className="font-bold text-muted">Scores</dt>
            <dd className="text-ink">
              Meaning {f.judgement.meaning} · grammar {f.judgement.grammar_score}/5 · readability{" "}
              {f.judgement.readability_score}/5
            </dd>
            {f.judgement.issues.length > 0 && (
              <>
                <dt className="font-bold text-muted">Issues</dt>
                <dd className="text-ink">
                  {f.judgement.issues.map((i) => `${i.learner_text || "∅"} → ${i.suggestion || "∅"}`).join(" · ")}
                </dd>
              </>
            )}
          </dl>
          {f.note && (
            <p className="rounded-xl bg-[#ddf4ff] px-3 py-2 text-[15px] font-semibold text-[#1899d6]">“{f.note}”</p>
          )}
        </li>
      ))}
    </ul>
  );
}
