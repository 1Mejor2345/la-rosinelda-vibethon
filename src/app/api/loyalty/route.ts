import { ensureDb } from "@/db/client";
import { hashCard, stampBalance } from "@/db/loyalty";
import { cardCode } from "@/lib/loyalty";

export async function POST(req: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  const body = await req.json().catch(() => null);
  const code = cardCode(body?.code);
  if (!code) return Response.json({ error: "Código de huellas inválido." }, { status: 400, headers });
  try {
    const balance = await stampBalance(await ensureDb(), hashCard(code));
    return Response.json({ balance }, { headers });
  } catch {
    return Response.json({ error: "No pudimos consultar las huellas." }, { status: 503, headers });
  }
}
