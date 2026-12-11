import { ArrowUpRight, Clock3, MapPin } from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import "./parlor-visit.css";

type Store = Awaited<ReturnType<typeof getPublicCatalogData>>["store"];

function NeighborhoodMap({ href, english }: { href: string; english: boolean }) {
  // Local cartography derived from OpenStreetMap. The pin uses the shop's Google Maps location.
  return (
    <figure className="parlor-location-map" aria-label={english ? "Location of La Rosinelda in Ibarra" : "Ubicación de La Rosinelda en Ibarra"}>
      <a
        className="parlor-location-art"
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label={english ? "View La Rosinelda on Google Maps" : "Ver La Rosinelda en Google Maps"}
        tabIndex={-1}
      >
        <svg viewBox="0 0 520 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="520" height="260" fill="var(--map-paper)" />
          <path fill="var(--map-block)" d="M145 207 136 253 237 270 245 225Z M260 230 347 246 340 288 252 272Z M22 195 16 242 114 255 120 208Z M-33 88 38 100 30 150 -42 138Z M155 130 256 147 250 189 148 169Z M274 150 358 165 353 205 269 189Z M372 172 477 188 471 228 368 212Z M419 -58 520 -48 481 181 377 165Z M363 247 458 261 410 555 314 540Z" />
          <path fill="var(--map-building)" d="M371 187 411 191 408 216 368 212Z M453 -51 444 9 504 18 513 -42Z M469 17 448 131 483 138 505 24Z M448 136 442 171 477 177 483 142Z M527 74 515 138 554 144 567 80Z M513 143 508 185 560 192 565 150Z M504 191 503 226 542 227 543 192Z M450 188 446 220 467 223 472 191Z M417 190 413 214 440 218 444 194Z" />
          <path fill="var(--map-park)" d="M84 -96 174 -81 155 30 65 15Z" />
          <path fill="var(--map-trees)" d="M121 -6 127 -7 142 21 116 17Z M109 -8 103 -11 80 10 106 15Z M70 5 77 -36 94 -32 99 -23Z" />
          <g fill="none" stroke="var(--map-road)" strokeWidth="10" strokeLinejoin="round">
            <path d="M79-104 59 19 31 159 21 186 6 270 M187-90 164 37 137 181 133 204 120 280 M307-81 286 57 258 202 255 224 247 273 M407-61 383 70 359 216 355 238 349 278 M530-58 484 225 482 239 474 252 469 272" />
            <path d="m-27 3 86 16 105 18 122 20 97 13" />
          </g>
          <path d="m-7 153 38 6 106 22 121 21 101 14 123 23 76 6 M-7 181l28 5 112 18 122 20 100 14 116 22 87 6" stroke="var(--map-avenue-edge)" strokeWidth="12" fill="none" />
          <path d="m-7 153 38 6 106 22 121 21 101 14 123 23 76 6 M-7 181l28 5 112 18 122 20 100 14 116 22 87 6" stroke="var(--map-avenue)" strokeWidth="10" fill="none" />
          <g fill="var(--map-letter)" fontFamily="system-ui, sans-serif" fontSize="14" fontWeight="600">
            <text transform="translate(107 31) rotate(10)">Luis Toro Moreno</text>
            <text transform="translate(286 122) rotate(-80)" fontSize="13.5">Bartolomé García</text>
            <text transform="translate(379 179) rotate(-80)">Calixto Miranda</text>
            <text transform="translate(96 183) rotate(9.5)">Av. Teodoro Gómez de la Torre</text>
          </g>
          <g transform="translate(258 143)">
            <ellipse cy="2" rx="11" ry="4" fill="#70421d" opacity=".19" />
            <path d="M0 0S-18-18-18-32a18 18 0 1 1 36 0C18-18 0 0 0 0Z" fill="var(--map-pin)" stroke="var(--map-road)" strokeWidth="3" />
            <circle cy="-32" r="5" fill="light-dark(#fffdfa, #fff2d4)" />
            <rect x="-66" y="9" width="132" height="28" rx="14" fill="var(--map-tag)" stroke="var(--map-tag-edge)" />
            <text y="28" textAnchor="middle" fontFamily="system-ui, sans-serif" fontWeight="750" fill="var(--map-tag-text)" fontSize="15">La Rosinelda</text>
          </g>
        </svg>
      </a>
      <figcaption>
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
      </figcaption>
    </figure>
  );
}

export function ParlorVisit({ store, english = false }: { store: Store; english?: boolean }) {
  const address = store.address
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  const atMappedAddress =
    /bartolome garcia\s+(?:n[º°.]?\s*)?3[- ]?45\b/.test(address) &&
    address.includes("teodoro gomez") &&
    address.includes("ibarra");
  const mapLink = atMappedAddress
    ? "https://maps.app.goo.gl/UY7VBBdhLwzWZHse6"
    : "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent(`${store.name}, ${store.address}`);
  return (
    <section className="parlor-visit" id="contacto" aria-labelledby="visit-heading">
      <div className="parlor-width parlor-visit-layout">
        <div className="parlor-visit-copy">
          <h2 id="visit-heading">
            {english ? "Come visit us" : "Te esperamos"}{atMappedAddress && <><br />{english ? "in Ibarra" : "en Ibarra"}</>}.
          </h2>
          <address className="parlor-visit-details">
            <p><MapPin size={19} aria-hidden="true" />{store.address}</p>
            <p><Clock3 size={19} aria-hidden="true" />{store.hours}</p>
          </address>
          <a href={mapLink} className="parlor-visit-link" target="_blank" rel="noreferrer">
            {english ? "View on Google Maps" : "Ver en Google Maps"} <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </div>
        {atMappedAddress && <NeighborhoodMap href={mapLink} english={english} />}
      </div>
    </section>
  );
}
