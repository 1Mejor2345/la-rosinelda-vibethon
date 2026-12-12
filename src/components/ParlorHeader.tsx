"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Globe2, IceCreamCone, Images, KeyRound, MapPin, Ticket } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { RosineldaLogo } from "./RosineldaLogo";
import { currentStorefrontSection } from "./storefront-section";
import { PickupCartLink } from "./PickupCartLink";
import { usePickupCart } from "@/lib/pickup-cart";

export function ParlorHeader({ english = false }: { english?: boolean }) {
  const [active, setActive] = useState("");
  const cart = usePickupCart();
  const hasOrder = cart.lines.length > 0 || !!cart.receipt?.trackingToken;
  useEffect(() => {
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
  }, []);

  const items = [
    { id: "catalogo", name: english ? "Menu" : "La carta", Icon: BookOpen },
    { id: "arma-tu-helado", name: english ? "Build a sundae" : "Arma tu helado", compactName: english ? "Build" : "Tu helado", Icon: IceCreamCone },
    { id: "promociones", name: english ? "Offers" : "Promociones", Icon: Ticket },
    { id: "galeria", name: english ? "Album" : "Álbum", Icon: Images },
  ];
  const language = english ? "Español" : "English";
  const languagePath = english ? "/" : "/en";
  const staff = english ? "Staff sign-in" : "Acceso del personal";
  return (
    <header className="parlor-header">
      <div className="parlor-width parlor-nav">
        <div className="parlor-identity">
          <a href="#inicio" className="parlor-brand" aria-label={english ? "La Rosinelda, home" : "La Rosinelda, inicio"}>
            <RosineldaLogo variant="reverse" alt="" />
          </a>
          <Link className="nav-staff" href="/login" prefetch={false} hrefLang="es" aria-label={staff} title={staff}>
            <KeyRound size={15} aria-hidden="true" />
            <span>{english ? "Staff" : "Personal"}</span>
          </Link>
        </div>
        <nav aria-label={english ? "Main navigation" : "Navegación principal"} id="parlor-main-nav">
          {items.map(({ id, name, compactName, Icon }) => (
            <a key={id} href={"#" + id} aria-label={compactName ? name : undefined} aria-current={active === id ? "location" : undefined}>
              <Icon size={16} aria-hidden="true" />
              {compactName ? <><span className="dock-label-long">{name}</span><span className="dock-label-short">{compactName}</span></> : name}
            </a>
          ))}
        </nav>
        <div className="nav-tools" data-has-order={hasOrder || undefined}>
          {hasOrder && <PickupCartLink english={english} compact />}
          <a className="nav-language" href={languagePath + (active && active !== "portada" ? "#" + active : "")}
            onClick={event => {
              if (active !== "promociones") return;
              const id = document.getElementById(active)?.dataset.offerId;
              if (id) event.currentTarget.search = new URLSearchParams({ oferta: id }).toString();
            }}
            hrefLang={english ? "es" : "en"} lang={english ? "es" : "en"} aria-label={language} title={language}>
            <Globe2 size={15} aria-hidden="true" />
            <span className="nav-lang-long">{language}</span><span className="nav-lang-short">{english ? "ES" : "EN"}</span>
          </a>
          <ThemeToggle english={english} />
          <a className="nav-visit" href="#contacto" aria-label={english ? "Visit us" : "Visítanos"} title={english ? "Visit us" : "Visítanos"}>
            <MapPin size={15} aria-hidden="true" />
            <span>{english ? "Visit us" : "Visítanos"}</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
}
