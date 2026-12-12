import Image from "next/image";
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
        <Image src="/brand/mapa-ibarra.svg" alt="" width={520} height={260} loading="lazy" unoptimized />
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
            {english ? "Come visit us" : "Te esperamos"}{atMappedAddress && <><br />{english ? "in Ibarra" : "en Ibarra"}</>}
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
