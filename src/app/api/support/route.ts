import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import { requireAdmin } from "@/lib/auth";
import { nowIso } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  try {
    const db = await ensureDb();
    const res = await db.execute(
      `SELECT id, customer_name, customer_email, subject, message, ai_context, status, email_sent, created_at
       FROM support_tickets
       ORDER BY CASE WHEN status = 'open' THEN 0 ELSE 1 END, id DESC
       LIMIT 30`
    );

    return NextResponse.json({
      tickets: res.rows.map((r) => ({
        id: Number(r.id),
        ticketCode: `TKT-${String(r.id).padStart(4, "0")}`,
        customerName: String(r.customer_name),
        customerEmail: String(r.customer_email),
        subject: String(r.subject),
        message: String(r.message),
        aiContext: String(r.ai_context || ""),
        status: String(r.status) as "open" | "resolved",
        emailSent: Number(r.email_sent) === 1,
        createdAt: String(r.created_at),
      })),
    });
  } catch (err) {
    console.error("GET /api/support error:", err);
    return NextResponse.json({ error: "Error cargando consultas." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      subject?: string;
      message?: string;
      aiContext?: string;
    };

    const subject = String(body.subject || "Consulta desde La Rosinelda Web").trim();
    const message = String(body.message || "").trim();
    const aiContext = String(body.aiContext || "").trim().slice(0, 500);

    if (message.length < 6) {
      return NextResponse.json(
        { error: "Cuéntanos brevemente tu consulta (mínimo 6 caracteres)." },
        { status: 400 }
      );
    }

    const db = await ensureDb();
    const ts = nowIso();
    const insertRes = await db.execute({
      sql: `INSERT INTO support_tickets (customer_name, customer_email, subject, message, ai_context, status, email_sent, created_at)
            VALUES (?, ?, ?, ?, ?, 'open', 0, ?)`,
      args: ["Visitante de demostración", "", subject.slice(0, 120), message.slice(0, 1200), aiContext, ts],
    });

    const ticketId = Number(insertRes.lastInsertRowid);
    const ticketCode = `TKT-${String(ticketId).padStart(4, "0")}`;

    return NextResponse.json(
      {
        ok: true,
        ticketId,
        ticketCode,
        emailSent: false,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/support error:", err);
    return NextResponse.json({ error: "No pudimos registrar tu consulta." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin();
  if ("response" in auth) return auth.response;

  try {
    const body = (await req.json()) as { id?: number; status?: "open" | "resolved" };
    const id = Number(body.id);
    const status = body.status;
    if (status !== "open" && status !== "resolved") {
      return NextResponse.json({ error: "Estado de consulta inválido." }, { status: 400 });
    }
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID de consulta inválido." }, { status: 400 });
    }

    const db = await ensureDb();
    const update = await db.execute({
      sql: "UPDATE support_tickets SET status = ? WHERE id = ?",
      args: [status, id],
    });

    if (!update.rowsAffected) {
      return NextResponse.json({ error: "Consulta no encontrada." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, id, status });
  } catch (err) {
    console.error("PATCH /api/support error:", err);
    return NextResponse.json({ error: "No se pudo actualizar la consulta." }, { status: 500 });
  }
}
