import { KeyRound, Mail, Phone } from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import { RosiTour } from "./RosiTour";
import { RosineldaLogo } from "./RosineldaLogo";

type Store = Awaited<ReturnType<typeof getPublicCatalogData>>["store"];

export function ParlorFooter({ store, english = false }: { store: Store; english?: boolean }) {
  const phone = store.phone?.trim();
  const dial = phone?.replace(/[\s().-]/g, "");
  return (
    <footer className="parlor-footer" id="contactanos" aria-labelledby="contact-heading">
      <div className="footer-layout">
        <a className="footer-brand" href="#inicio" aria-label={english ? "La Rosinelda, back to top" : "La Rosinelda, volver al inicio"}>
          <RosineldaLogo variant="reverse" />
        </a>
        <h2 id="contact-heading">{english ? "Get in touch" : "Contáctanos"}</h2>
        <address className="footer-address">
          {dial && /^\+?\d{7,15}$/.test(dial) && (
            <a href={`tel:${dial}`}><Phone size={17} aria-hidden="true" />{phone}</a>
          )}
          {store.contactEmail && (
            <a href={`mailto:${store.contactEmail}`}><Mail size={17} aria-hidden="true" />{store.contactEmail}</a>
          )}
        </address>
        <div className="footer-channels">
          {store.facebookUrl && <a href={store.facebookUrl} target="_blank" rel="noreferrer" aria-label="Facebook" title="Facebook">
            <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true">
              <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.4c0-3.03 1.8-4.71 4.53-4.71 1.32 0 2.7.24 2.7.24V7.9h-1.52c-1.5 0-1.97.94-1.97 1.9v2.27h3.35l-.54 3.49h-2.81V24C19.61 23.1 24 18.1 24 12.07Z" />
            </svg>
          </a>}
          {store.instagramUrl && <a href={store.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram" title="Instagram">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4.25" /><circle cx="17.5" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
            </svg>
          </a>}
        </div>
        <div className="footer-service">
          <RosiTour area="public" english={english} />
          <a className="staff-entry" href="/login" hrefLang="es"><KeyRound size={15} aria-hidden="true" />{english ? "Staff sign-in" : "Acceso del personal"}</a>
        </div>
      </div>
    </footer>
  );
}
