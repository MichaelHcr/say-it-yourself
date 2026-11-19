import { describeError, judgeAnswer, QuestionSchema } from "@/lib/ai";
import { demoJudge, isDemoMode } from "@/lib/demo";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const question = QuestionSchema.safeParse(body?.question);
  const answer = typeof body?.answer === "string" ? body.answer.trim().slice(0, 300) : "";
  if (!question.success || !answer) {
    return Response.json({ error: "Missing question or answer." }, { status: 400 });
  }
  if (isDemoMode()) {
    return Response.json({ judgement: demoJudge(question.data, answer), demo: true });
  }
  try {
    const judgement = await judgeAnswer(question.data, answer);
    return Response.json({ judgement, demo: false });
  } catch (error) {
    console.error(error);
    return Response.json({ error: describeError(error) }, { status: 500 });
  }
}
