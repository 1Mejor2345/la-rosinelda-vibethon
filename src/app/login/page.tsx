"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Store, UserRound } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import "@/components/workroom.css";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function signIn(email: string, password: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Revisa el correo y la contraseña e intenta otra vez.");
        setBusy(false);
        return;
      }
      router.replace(data.user.role === "admin" ? "/admin/panel" : "/pos");
      router.refresh();
    } catch {
      setError("Revisa tu conexión e intenta otra vez.");
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void signIn(String(form.get("email")), String(form.get("password")));
  }

  return (
    <main className="wr-login">
      <div className="wr-photo">
        <Image src="/images/products/copa_rosinelda.webp" alt="La copa de la casa con fruta fresca y helado" fill priority unoptimized sizes="(min-width: 800px) 50vw, 100vw" />
        <div className="wr-photo-caption"><span>Copa Rosinelda</span><span>Ibarra · Desde 1988</span></div>
      </div>
      <div className="wr-entry">
        <header>
          <Link href="/"><ArrowLeft size={16} aria-hidden="true" /> Volver a la carta</Link>
          <ThemeToggle />
        </header>
        <div className="wr-form">
          <Image className="wr-logo" src="/brand/rosinelda_logo_Color.svg" width={80} height={80} alt="La Rosinelda" unoptimized />
          <h1>Acceso del equipo</h1>
          <form onSubmit={submit}>
            <label htmlFor="email">Correo electrónico</label>
            <input name="email" id="email" type="email" autoComplete="username" spellCheck={false} required />
            <label htmlFor="password">Contraseña</label>
            <input name="password" id="password" type="password" autoComplete="current-password" required />
            {error && <p role="alert" className="wr-error">{error}</p>}
            <button className="wr-submit" type="submit" disabled={busy}>{busy ? "Entrando…" : "Iniciar sesión"} <ArrowRight size={17} aria-hidden="true" /></button>
          </form>
          <fieldset className="wr-demo">
            <legend>Probar la demostración</legend>
            <button type="button" disabled={busy} onClick={() => signIn("cajero@rosinelda.ec", "Cajero123!")}><Store size={17} />Caja</button>
            <button type="button" disabled={busy} onClick={() => signIn("admin@rosinelda.ec", "Admin123!")}><UserRound size={17} />Administración</button>
          </fieldset>
        </div>
      </div>
    </main>
  );
}
