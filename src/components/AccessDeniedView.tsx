import React from "react";
import Link from "next/link";
import { Lock, ShoppingBag } from "lucide-react";
import { AppShell, type NavUser } from "./AppShell";

export function AccessDeniedView({ user, section }: { user: NavUser; section: string }) {
  return (
    <AppShell user={user}>
      <div className="max-w-lg mx-auto my-12 rounded-3xl border p-8 text-center space-y-4" style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}>
        <div className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center" style={{ backgroundColor: "var(--berry-soft)", color: "var(--brand-berry)" }}>
          <Lock className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-bold">Acceso Restringido</h1>
        <p className="text-xs leading-relaxed" style={{ color: "var(--text-muted)" }}>
          Tu cuenta tiene rol <strong>Cajero</strong>. La sección <strong>{section}</strong> está reservada exclusivamente para el rol <strong>Administrador</strong>.
        </p>
        <Link
          href="/pos"
          className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white"
          style={{ backgroundColor: "var(--brand-royal)" }}
        >
          <ShoppingBag className="w-4 h-4" />
          Volver al Punto de Venta
        </Link>
      </div>
    </AppShell>
  );
}
