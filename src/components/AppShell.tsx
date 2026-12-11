"use client";

import { useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUpRight, BarChart3, ChefHat, FileText, IceCreamCone, LogOut, Menu, PackageCheck, ShoppingBag, X } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { RosiTour } from "./RosiTour";
import type { UserRole } from "@/lib/auth";
import "./workroom.css";

export interface NavUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

const destinations = [
  { href: "/pos", label: "Punto de venta", icon: ShoppingBag },
  { href: "/cocina", label: "Cocina", icon: ChefHat },
  { href: "/facturacion", label: "Facturación", icon: FileText },
  { href: "/admin/panel", label: "Resumen de ventas", icon: BarChart3, admin: true },
  { href: "/admin/catalogo", label: "Carta y promociones", icon: IceCreamCone, admin: true },
  { href: "/admin/inventario", label: "Inventario", icon: PackageCheck },
];

export function AppShell({ user, children }: { user: NavUser; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const drawer = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const role = user.role === "admin" ? "Administración" : "Caja";
  const closeDrawer = () => drawer.current?.close();

  async function logout() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error();
      router.replace("/login");
      router.refresh();
    } catch {
      setError("No pudimos cerrar la sesión. Intenta otra vez.");
      setBusy(false);
    }
  }

  function navigation() {
    return (
      <>
        <nav aria-label="Herramientas del equipo" className="wr-nav">
          {destinations.filter((item) => !item.admin || user.role === "admin").map(({ href, label, icon: Icon }) => (
            <Link href={href} key={href} onClick={closeDrawer} aria-current={path === href ? "page" : undefined}>
              <Icon size={18} aria-hidden="true" />{label}
            </Link>
          ))}
          <Link href="/" className="wr-to-shop">Ver la heladería <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </nav>
        <div className="wr-session">
          <div className="wr-person">
            <span aria-hidden="true">{user.name.trim().charAt(0)}</span>
            <div><strong>{user.name}</strong><small>{role}</small></div>
          </div>
          <button type="button" className="wr-logout" onClick={logout} disabled={busy}>
            <LogOut size={16} aria-hidden="true" />{busy ? "Cerrando sesión…" : "Cerrar sesión"}
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      </>
    );
  }

  const logo = <Image src="/brand/rosinelda_logo_Color.svg" width={90} height={90} alt="La Rosinelda" unoptimized />;
  return (
    <div className="workroom">
      <a className="wr-skip" href="#contenido-interno">Saltar al contenido</a>
      <aside className="wr-sidebar no-print">
        <div className="wr-brand">{logo}<span>Equipo de la casa</span></div>
        {navigation()}
      </aside>
      <div className="wr-column">
        <header className="wr-top no-print">
          <button type="button" className="wr-mobile-open" aria-label="Abrir menú del equipo" onClick={() => drawer.current?.showModal()}>
            <Menu size={22} aria-hidden="true" />
          </button>
          <span className="wr-desktop-label">Heladería, frutería y cafetería</span>
          <span className="wr-mobile-label">Equipo de la casa</span>
          <RosiTour area="staff" path={path} />
          <ThemeToggle />
        </header>
        <main key={path} id="contenido-interno" tabIndex={-1} className="wr-main">
          {children}
        </main>
      </div>
      <dialog className="wr-drawer no-print" ref={drawer} aria-label="Menú del equipo" onClick={(event) => {
        if (event.target === drawer.current) {
          const rect = drawer.current.getBoundingClientRect();
          if (event.clientX > rect.right || event.clientY > rect.bottom) closeDrawer();
        }
      }}>
        <div className="wr-brand">
          {logo}<span>Equipo de la casa</span>
          <button type="button" aria-label="Cerrar menú" onClick={closeDrawer}><X size={18} /></button>
        </div>
        {navigation()}
      </dialog>
    </div>
  );
}
