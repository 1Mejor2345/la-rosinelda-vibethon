"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ChefHat,
  FileText,
  IceCreamCone,
  LogOut,
  Menu,
  PackageCheck,
  ShoppingBag,
  Store,
  UserCheck,
  X,
} from "lucide-react";
import { RosineldaLogo } from "./RosineldaLogo";
import { ThemeToggle } from "./ThemeToggle";
import type { UserRole } from "@/lib/auth";

export interface NavUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

interface AppShellProps {
  user: NavUser;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/pos", label: "Punto de Venta", icon: ShoppingBag, adminOnly: false },
  { href: "/facturacion", label: "Facturación", icon: FileText, adminOnly: false },
  { href: "/cocina", label: "Cocina", icon: ChefHat, adminOnly: false },
  { href: "/admin/panel", label: "Panel de Gestión", icon: BarChart3, adminOnly: false },
  { href: "/admin/catalogo", label: "Catálogo y Promos", icon: IceCreamCone, adminOnly: true },
  { href: "/admin/inventario", label: "Inventario y Recetas", icon: PackageCheck, adminOnly: false },
];

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const drawerRef = useRef<HTMLDialogElement>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const openDrawer = () => drawerRef.current?.showModal();
  const closeDrawer = () => drawerRef.current?.close();

  const handleLogout = async () => {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const renderLinks = (closeOnClick: boolean) => (
    <nav className="flex flex-col gap-1.5 px-3 py-4" aria-label="Menú interno">
      {NAV_ITEMS.map((item) => {
        const locked = item.adminOnly && user.role !== "admin";
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={closeOnClick ? () => drawerRef.current?.close() : undefined}
            className="flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors"
            style={{
              backgroundColor: active ? "var(--brand-royal)" : "transparent",
              color: active ? "#ffffff" : locked ? "var(--text-muted)" : "var(--text-main)",
              opacity: locked ? 0.65 : 1,
            }}
          >
            <span className="flex items-center gap-2.5">
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </span>
            {locked && (
              <span
                className="rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                style={{ backgroundColor: "var(--bg-muted)", color: "var(--text-muted)" }}
              >
                Admin
              </span>
            )}
          </Link>
        );
      })}

      <div className="my-2 border-t" style={{ borderColor: "var(--border-subtle)" }} />

      <Link
        href="/"
        onClick={closeOnClick ? () => drawerRef.current?.close() : undefined}
        className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors"
        style={{
          backgroundColor: "var(--berry-soft)",
          color: "var(--brand-berry)",
        }}
      >
        <Store className="w-4 h-4 shrink-0" />
        <span>Ver Sitio Público</span>
      </Link>
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row" style={{ backgroundColor: "var(--bg-page)" }}>
      {/* Header móvil */}
      <header
        className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-2.5 border-b no-print"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={openDrawer}
            aria-label="Abrir menú lateral"
            className="inline-flex items-center justify-center rounded-xl p-2 border cursor-pointer"
            style={{ borderColor: "var(--border-subtle)", backgroundColor: "var(--bg-subtle)" }}
          >
            <Menu className="w-5 h-5" />
          </button>
          <RosineldaLogo size="sm" showSubtitle={false} />
        </div>
        <div className="flex items-center gap-2">
          <span
            className="rounded-full px-2.5 py-1 text-[11px] font-bold"
            style={{
              backgroundColor: user.role === "admin" ? "var(--berry-soft)" : "var(--royal-soft)",
              color: user.role === "admin" ? "var(--brand-berry)" : "var(--brand-royal)",
            }}
          >
            {user.role === "admin" ? "Admin" : "Cajero"}
          </span>
          <ThemeToggle />
        </div>
      </header>

      {/* Sidebar fijo Desktop */}
      <aside
        className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r sticky top-0 h-screen no-print"
        style={{ backgroundColor: "var(--bg-surface)", borderColor: "var(--border-subtle)" }}
      >
        <div>
          <div className="px-4 py-5 border-b" style={{ borderColor: "var(--border-subtle)" }}>
            <RosineldaLogo size="sm" />
          </div>
          {renderLinks(false)}
        </div>

        <div className="p-3 border-t space-y-2.5" style={{ borderColor: "var(--border-subtle)" }}>
          <div
            className="rounded-xl p-3 flex items-center gap-2.5"
            style={{ backgroundColor: "var(--bg-subtle)" }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: user.role === "admin" ? "var(--brand-berry)" : "var(--brand-royal)",
                color: "#fff",
              }}
            >
              <UserCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold truncate">{user.name}</p>
              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                Rol: {user.role === "admin" ? "Administrador" : "Cajero"}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border cursor-pointer"
              style={{ borderColor: "var(--border-subtle)", color: "var(--text-muted)" }}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{loggingOut ? "Saliendo..." : "Salir"}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Drawer animado móvil nativo (<dialog>) */}
      <dialog
        ref={drawerRef}
        aria-label="Menú de navegación"
        className="drawer-dialog no-print"
        onClick={(e) => {
          if (e.target === drawerRef.current) closeDrawer();
        }}
      >
        <div className="drawer-panel flex flex-col justify-between">
          <div>
            <div
              className="flex items-center justify-between px-4 py-4 border-b"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <RosineldaLogo size="sm" />
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Cerrar menú"
                autoFocus
                className="rounded-xl p-2 border cursor-pointer"
                style={{ borderColor: "var(--border-subtle)" }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderLinks(true)}
          </div>

          <div className="p-4 border-t flex items-center justify-between" style={{ borderColor: "var(--border-subtle)" }}>
            <div>
              <p className="text-xs font-bold">{user.name}</p>
              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                {user.role === "admin" ? "Administrador" : "Cajero"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold border cursor-pointer"
              style={{ borderColor: "var(--border-subtle)" }}
            >
              <LogOut className="w-3.5 h-3.5" />
              Salir
            </button>
          </div>
        </div>
      </dialog>

      {/* Contenido principal */}
      <main key={pathname} className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 page-enter">
        {children}
      </main>
    </div>
  );
}
