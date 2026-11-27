import { describeError, generateQuestions } from "@/lib/ai";
import { demoQuestions, isDemoMode } from "@/lib/demo";
import { isLanguageId } from "@/lib/languages";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const language = isLanguageId(body.language) ? body.language : "zh";
  const count = Math.min(Math.max(Number(body.count) || 5, 1), 10);
  const topic = typeof body.topic === "string" ? body.topic.slice(0, 100) : undefined;
  if (isDemoMode()) {
    return Response.json({ questions: demoQuestions(language, count, topic), demo: true });
  }
  try {
    const questions = await generateQuestions(language, count, topic);
    return Response.json({ questions, demo: false });
  } catch (error) {
    console.error(error);
    return Response.json({ error: describeError(error) }, { status: 500 });
  }
}
