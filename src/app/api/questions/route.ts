import { describeError, generateQuestions } from "@/lib/ai";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const count = Math.min(Math.max(Number(body.count) || 5, 1), 10);
  const topic = typeof body.topic === "string" ? body.topic.slice(0, 100) : undefined;
  try {
    const questions = await generateQuestions(count, topic);
    return Response.json({ questions });
  } catch (error) {
    console.error(error);
    return Response.json({ error: describeError(error) }, { status: 500 });
  }
}
