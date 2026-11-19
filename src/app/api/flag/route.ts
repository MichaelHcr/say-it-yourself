import { addFlag, FlagInputSchema } from "@/lib/flags";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const input = FlagInputSchema.safeParse(body);
  if (!input.success) {
    return Response.json({ error: "Invalid report." }, { status: 400 });
  }
  try {
    const flag = await addFlag(input.data);
    return Response.json({ id: flag.id });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Could not save your report. Please try again." }, { status: 500 });
  }
}
