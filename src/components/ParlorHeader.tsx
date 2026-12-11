"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  Menu,
  X,
  MapPin,
  ArrowUpRight,
  BookOpen,
  IceCreamCone,
  Ticket,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

export function ParlorHeader({ hasOffers }: { hasOffers: boolean }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("");
  const header = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const sections = document.querySelectorAll<HTMLElement>("main section[id]");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-12% 0px -55% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!open) return;
    function dismiss(e: PointerEvent) {
      if (e.target instanceof Node && !header.current?.contains(e.target))
        setOpen(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const items = [
    { id: "catalogo", name: "La carta", Icon: BookOpen },
    { id: "arma-tu-helado", name: "Arma tu helado", Icon: IceCreamCone },
    ...(hasOffers
      ? [{ id: "promociones", name: "Promociones", Icon: Ticket }]
      : []),
  ];
  return (
    <header className="parlor-header" ref={header}>
      <div className="parlor-width parlor-nav">
        <a
          href="#inicio"
          className="parlor-brand"
          aria-label="La Rosinelda, inicio"
          onClick={() => setOpen(false)}
        >
          <Image
            src="/brand/rosinelda_logo_Color.svg"
            alt=""
            width={66}
            height={68}
            unoptimized
          />
          <span>
            Heladería
            <br />
            artesanal
          </span>
        </a>
        <button
          className="nav-trigger"
          ref={trigger}
          aria-expanded={open}
          aria-controls="parlor-main-nav"
          onClick={() => setOpen(!open)}
        >
          {open ? <X size={17} /> : <Menu size={17} />} Menú
        </button>
        <nav
          aria-label="Navegación principal"
          id="parlor-main-nav"
          data-open={open}
        >
          {items.map(({ id, name, Icon }) => (
            <a
              key={id}
              aria-current={active === id ? "location" : undefined}
              href={"#" + id}
              onClick={() => setOpen(false)}
            >
              <Icon size={15} aria-hidden="true" />
              {name}
            </a>
          ))}
        </nav>
        <div className="nav-tools">
          <ThemeToggle />
          <a
            className="nav-visit"
            href="#contacto"
            onClick={() => setOpen(false)}
          >
            <MapPin size={15} />
            <span>Visítanos</span>
            <ArrowUpRight size={14} />
          </a>
        </div>
      </div>
    </header>
  );
}
