import { connection } from "next/server";
import { isDemoMode } from "@/lib/demo";

export async function GET() {
  await connection(); // read the environment at request time, not build time
  return Response.json({ demo: isDemoMode() });
}
