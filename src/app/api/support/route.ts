import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import { requireAuth } from "@/lib/auth";
import { nowIso } from "@/lib/time";

export const dynamic = "force-dynamic";

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function trySendSupportEmail(params: {
  ticketCode: string;
  customerName: string;
  customerEmail: string;
  subject: string;
  message: string;
  aiContext: string;
}): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return false;

  const toEmail = process.env.SUPPORT_TO_EMAIL || "atencion@rosinelda.ec";
  const fromEmail = process.env.SUPPORT_FROM_EMAIL || "La Rosinelda <onboarding@resend.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${resendKey}`,
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: params.customerEmail,
        subject: `[${params.ticketCode}] ${params.subject}`,
        text:
          `Nueva consulta desde la web de La Rosinelda (${params.ticketCode})\n\n` +
          `Cliente: ${params.customerName} (${params.customerEmail})\n` +
          `Asunto: ${params.subject}\n\n` +
          `Mensaje:\n${params.message}\n\n` +
          (params.aiContext ? `Contexto del asistente:\n${params.aiContext}\n` : ""),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function GET() {
  const auth = await requireAuth();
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
      customerName?: string;
      customerEmail?: string;
      subject?: string;
      message?: string;
      aiContext?: string;
    };

    const customerName = String(body.customerName || "").trim();
    const customerEmail = String(body.customerEmail || "").trim();
    const subject = String(body.subject || "Consulta desde La Rosinelda Web").trim();
    const message = String(body.message || "").trim();
    const aiContext = String(body.aiContext || "").trim().slice(0, 500);

    if (customerName.length < 2) {
      return NextResponse.json({ error: "Ingresa tu nombre completo." }, { status: 400 });
    }
    if (!isValidEmail(customerEmail)) {
      return NextResponse.json({ error: "Ingresa un correo electrónico válido." }, { status: 400 });
    }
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
      args: [customerName, customerEmail, subject.slice(0, 120), message.slice(0, 1200), aiContext, ts],
    });

    const ticketId = Number(insertRes.lastInsertRowid);
    const ticketCode = `TKT-${String(ticketId).padStart(4, "0")}`;

    const emailSent = await trySendSupportEmail({
      ticketCode,
      customerName,
      customerEmail,
      subject,
      message,
      aiContext,
    });

    if (emailSent) {
      await db.execute({
        sql: "UPDATE support_tickets SET email_sent = 1 WHERE id = ?",
        args: [ticketId],
      });
    }

    const toEmail = process.env.SUPPORT_TO_EMAIL || "atencion@rosinelda.ec";
    const mailtoSubject = encodeURIComponent(`[${ticketCode}] ${subject}`);
    const mailtoBody = encodeURIComponent(
      `Hola equipo La Rosinelda,\n\nSoy ${customerName} (${customerEmail}).\n\n${message}\n\nReferencia: ${ticketCode}`
    );

    return NextResponse.json(
      {
        ok: true,
        ticketId,
        ticketCode,
        emailSent,
        mailtoUrl: `mailto:${toEmail}?subject=${mailtoSubject}&body=${mailtoBody}`,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/support error:", err);
    return NextResponse.json({ error: "No pudimos registrar tu consulta." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuth();
  if ("response" in auth) return auth.response;

  try {
    const body = (await req.json()) as { id?: number; status?: "open" | "resolved" };
    const id = Number(body.id);
    const status = body.status === "resolved" ? "resolved" : "open";
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: "ID de consulta inválido." }, { status: 400 });
    }

    const db = await ensureDb();
    await db.execute({
      sql: "UPDATE support_tickets SET status = ? WHERE id = ?",
      args: [status, id],
    });

    return NextResponse.json({ ok: true, id, status });
  } catch (err) {
    console.error("PATCH /api/support error:", err);
    return NextResponse.json({ error: "No se pudo actualizar la consulta." }, { status: 500 });
  }
}
