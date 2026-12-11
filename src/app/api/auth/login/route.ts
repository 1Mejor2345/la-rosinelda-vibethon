import { NextResponse } from "next/server";
import { ensureDb } from "@/db/client";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  type UserRole,
  verifyPassword,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = (body.email || "").trim().toLowerCase();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Ingresa tu correo y contraseña." },
        { status: 400 }
      );
    }

    const db = await ensureDb();
    const res = await db.execute({
      sql: "SELECT id, name, email, password_hash, role, active FROM users WHERE LOWER(email) = ?",
      args: [email],
    });

    const row = res.rows[0];
    if (!row || Number(row.active) !== 1) {
      return NextResponse.json(
        { error: "Credenciales inválidas o usuario inactivo." },
        { status: 401 }
      );
    }

    const valid = verifyPassword(password, String(row.password_hash));
    if (!valid) {
      return NextResponse.json(
        { error: "Credenciales inválidas." },
        { status: 401 }
      );
    }

    const user = {
      id: Number(row.id),
      email: String(row.email),
      name: String(row.name),
      role: String(row.role) as UserRole,
    };

    const token = createSessionToken(user);
    const response = NextResponse.json({ user });
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (err) {
    console.error("POST /api/auth/login error:", err);
    return NextResponse.json(
      { error: "No se pudo iniciar sesión." },
      { status: 500 }
    );
  }
}
