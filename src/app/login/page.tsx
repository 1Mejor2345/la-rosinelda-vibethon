"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, ShieldCheck, UserCheck } from "lucide-react";
import { RosineldaLogo } from "@/components/RosineldaLogo";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submitCredentials = async (targetEmail: string, targetPassword: string) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, password: targetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "No se pudo iniciar sesión.");
        setLoading(false);
        return;
      }
      if (data.user?.role === "admin") {
        router.push("/admin/panel");
      } else {
        router.push("/pos");
      }
      router.refresh();
    } catch {
      setError("Error de conexión con el servidor.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between p-4" style={{ backgroundColor: "var(--bg-page)" }}>
      <div className="mx-auto max-w-5xl w-full flex items-center justify-between py-2">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold rounded-full px-3.5 py-2 border"
          style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-surface)" }}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Sitio Público
        </Link>
        <ThemeToggle />
      </div>

      <main className="mx-auto max-w-md w-full my-8">
        <div
          className="rounded-3xl border p-6 sm:p-8 shadow-xl space-y-6"
          style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
        >
          <div className="text-center space-y-2">
            <div className="flex justify-center">
              <RosineldaLogo size="md" />
            </div>
            <h1 className="font-display text-2xl font-bold pt-2">Acceso al Sistema</h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Ingresa según tu rol para operar caja o administración.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitCredentials(email, password);
            }}
            className="space-y-4"
          >
            <div>
              <label htmlFor="email" className="block text-xs font-bold mb-1.5">
                Correo
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@rosinelda.ec"
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:ring-2"
                style={{
                  backgroundColor: "var(--bg-page)",
                  borderColor: "var(--border-subtle)",
                }}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-bold mb-1.5">
                Contraseña
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:ring-2"
                style={{
                  backgroundColor: "var(--bg-page)",
                  borderColor: "var(--border-subtle)",
                }}
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl px-3.5 py-2.5 text-xs font-semibold bg-red-50 text-red-700 border border-red-200"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl py-3 text-sm font-bold text-white shadow cursor-pointer inline-flex items-center justify-center gap-2 transition-transform active:scale-99"
              style={{ backgroundColor: "var(--brand-royal)" }}
            >
              <KeyRound className="w-4 h-4" />
              {loading ? "Verificando..." : "Iniciar Sesión"}
            </button>
          </form>

          {/* Accesos rápidos de demostración */}
          <div className="pt-4 border-t space-y-2.5" style={{ borderColor: "var(--border-subtle)" }}>
            <p className="text-[11px] font-bold text-center" style={{ color: "var(--text-muted)" }}>
              Acceso rápido de demostración (1 clic)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setEmail("admin@rosinelda.ec");
                  setPassword("Admin123!");
                  submitCredentials("admin@rosinelda.ec", "Admin123!");
                }}
                className="rounded-xl p-2.5 border text-left hover:opacity-90 cursor-pointer transition-colors"
                style={{ backgroundColor: "var(--berry-soft)", borderColor: "var(--brand-berry)" }}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold" style={{ color: "var(--brand-berry)" }}>
                  <ShieldCheck className="w-4 h-4" />
                  Administrador
                </div>
                <p className="text-[10px] mt-0.5 truncate" style={{ color: "var(--text-muted)" }}>
                  admin@rosinelda.ec / Admin123!
                </p>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() => {
                  setEmail("cajero@rosinelda.ec");
                  setPassword("Cajero123!");
                  submitCredentials("cajero@rosinelda.ec", "Cajero123!");
                }}
                className="rounded-xl p-2.5 border text-left hover:opacity-90 cursor-pointer transition-colors"
                style={{ backgroundColor: "var(--royal-soft)", borderColor: "var(--brand-royal)" }}
              >
                <div className="flex items-center gap-1.5 text-xs font-extrabold" style={{ color: "var(--brand-royal)" }}>
                  <UserCheck className="w-4 h-4" />
                  Cajero
                </div>
                <p className="text-[10px] mt-0.5 truncate" style={{ color: "var(--text-muted)" }}>
                  cajero@rosinelda.ec / Cajero123!
                </p>
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="text-center text-[11px] pb-4" style={{ color: "var(--text-muted)" }}>
        La Rosinelda · Ibarra · Sistema de Gestión y Punto de Venta
      </footer>
    </div>
  );
}
