"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Globe2, IceCreamCone, Images, KeyRound, MapPin, Menu, ShoppingBag, Store, Ticket, X } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { RosineldaLogo } from "./RosineldaLogo";
import { currentStorefrontSection } from "./storefront-section";
import { PickupCartLink } from "./PickupCartLink";
import { pickupCount, usePickupCart } from "@/lib/pickup-cart";
import { publicPages } from "@/lib/public-seo";
import "./parlor-header.css";

export function ParlorHeader({ english = false, ordering = false }: { english?: boolean; ordering?: boolean }) {
  const [active, setActive] = useState("");
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const cart = usePickupCart();
  const quantity = pickupCount(cart.lines);
  const hasOrder = cart.lines.length > 0 || !!cart.receipt?.trackingToken || !!cart.history?.length;
  useEffect(() => {
    if (!expanded) return;
    function closeOutside(event: Event) {
      const target = event.target as Node;
      if (!tools.current?.contains(target) && !trigger.current?.contains(target)) setExpanded(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setExpanded(false);
      trigger.current?.focus({ preventScroll: true });
    }
    const compact = matchMedia("(max-width: 760px), (max-width: 1024px) and (orientation: portrait)");
    const close = () => setExpanded(false);
    compact.addEventListener("change", close);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      compact.removeEventListener("change", close);
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, [expanded]);

  useEffect(() => {
    if (ordering) return;
    let frame = 0;
    function update() {
      frame = 0;
      setActive(currentStorefrontSection());
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    function alignFragment() {
      const section = document.getElementById(window.location.hash.slice(1));
      if (section?.getClientRects().length) {
        arriving.disconnect();
        section.scrollIntoView();
        schedule();
      } else if (!section && document.getElementById("catalogo")?.getClientRects().length &&
                 document.getElementById("contactanos")?.getClientRects().length) {
        arriving.disconnect();
      }
    }
    const arriving = new MutationObserver(alignFragment);
    function followFragment() {
      arriving.disconnect();
      if (!window.location.hash) return;
      // Streamed elements already have IDs while React is holding them in a hidden container.
      arriving.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
      alignFragment();
    }
    followFragment();
    schedule();
    window.addEventListener("hashchange", followFragment);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      arriving.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", followFragment);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ordering]);

  const locale = english ? "en" : "es";
  const other = english ? "es" : "en";
  const home = publicPages.home[locale];
  const store = ordering ? home : "";
  const order = publicPages.menu[locale] + (hasOrder ? "#pedido" : "");
  const switchLabel = ordering ? (english ? "Shop" : "Tienda") : (english ? "Cart" : "Carrito");
  const unit = english ? (quantity === 1 ? "item" : "items") : (quantity === 1 ? "artículo" : "artículos");
  const items = [
    { id: "catalogo", name: english ? "Menu" : "La carta", Icon: BookOpen },
    { id: "arma-tu-helado", name: english ? "Build a sundae" : "Arma tu helado", compactName: english ? "Build" : "Tu helado", Icon: IceCreamCone },
    { id: "switch", name: switchLabel, Icon: ordering ? Store : ShoppingBag },
    { id: "promociones", name: english ? "Offers" : "Promociones", compactName: english ? "Offers" : "Ofertas", Icon: Ticket },
    { id: "galeria", name: english ? "Album" : "Álbum", Icon: Images },
  ];
  const language = english ? "Español" : "English";
  const languagePath = ordering ? publicPages.menu[other] : publicPages.home[other];
  const staff = english ? "Staff sign-in" : "Acceso del personal";
  const staffLink = <Link className="nav-staff" href="/login" prefetch={false} hrefLang="es" aria-label={staff} title={staff}>
    <KeyRound size={15} aria-hidden="true" />
    <span>{english ? "Staff" : "Personal"}</span>
  </Link>;
  return (
    <header className="parlor-header">
      <div className="parlor-nav">
        <div className="parlor-identity">
          <a href={ordering ? home : "#inicio"} className="parlor-brand" aria-label={english ? "La Rosinelda, home" : "La Rosinelda, inicio"}>
            <RosineldaLogo variant="reverse" />
          </a>
          {staffLink}
        </div>
        <nav aria-label={english ? "Main navigation" : "Navegación principal"} id="parlor-main-nav">
          {items.map(({ id, name, compactName, Icon }) => id === "switch" ? (
            <a key={id} className="dock-switch" href={ordering ? home : order}
              aria-label={ordering ? (english ? "Back to the shop" : "Volver a la tienda") : name + ", " + quantity + " " + unit}>
              <span className="dock-disc">
                <Icon size={22} aria-hidden="true" />
                {!ordering && quantity > 0 && <span className="nav-count" aria-hidden="true">{quantity}</span>}
              </span>
              {name}
            </a>
          ) : (
            <a key={id} href={store + "#" + id} aria-current={active === id ? "location" : undefined}>
              <Icon size={16} aria-hidden="true" />
              {compactName ? <><span className="dock-label-long">{name}</span><span className="dock-label-short">{compactName}</span></> : name}
            </a>
          ))}
        </nav>
        <button ref={trigger} type="button" className="nav-trigger" aria-expanded={expanded} aria-controls="parlor-tools"
          onClick={() => setExpanded(open => !open)}>
          {expanded ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
          {english ? "Menu" : "Menú"}
          {quantity > 0 && <span className="nav-count" aria-hidden="true">{quantity}</span>}
        </button>
        <div ref={tools} id="parlor-tools" className="nav-tools" data-has-order={hasOrder || undefined}
          data-open={expanded || undefined} onClick={event => { if ((event.target as Element).closest("a")) setExpanded(false); }}>
          <PickupCartLink english={english} compact local={ordering} />
          <a className="nav-language" href={languagePath + (active && active !== "portada" ? "#" + active : "")}
            onClick={event => {
              if (ordering) {
                event.currentTarget.hash = window.location.hash;
                return;
              }
              if (active !== "promociones") return;
              const id = document.getElementById(active)?.dataset.offerId;
              if (id) event.currentTarget.search = new URLSearchParams({ oferta: id }).toString();
            }}
            hrefLang={other} lang={other} title={language}>
            <Globe2 size={15} aria-hidden="true" />
            <span className="nav-lang-long">{language}</span>
            <span className="nav-lang-short">{other.toUpperCase()}<span className="sr-only"> · {language}</span></span>
          </a>
          <ThemeToggle english={english} />
          <a className="nav-visit" href={store + "#contacto"} aria-label={english ? "Visit us" : "Visítanos"} title={english ? "Visit us" : "Visítanos"}>
            <MapPin size={15} aria-hidden="true" />
            <span>{english ? "Visit us" : "Visítanos"}</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
          {staffLink}
        </div>
      </div>
    </header>
  );
}
