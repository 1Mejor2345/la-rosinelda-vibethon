import { ArrowUpRight, Clock3, MapPin, Navigation } from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import { NeighborhoodMap } from "./NeighborhoodMap";
import "./parlor-visit.css";

type Store = Awaited<ReturnType<typeof getPublicCatalogData>>["store"];

export function ParlorVisit({ store, english = false }: {
  store: Store; english?: boolean;
}) {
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
            {english ? "Come visit us" : "Te esperamos"}{atMappedAddress && <><br /> <span>{english ? "in Ibarra" : "en Ibarra"}</span></>}
          </h2>
          <address className="parlor-visit-details">
            <p><MapPin size={21} aria-hidden="true" /><span><strong>{english ? "Address" : "Dirección"}</strong>{store.address}</span></p>
            <p><Clock3 size={21} aria-hidden="true" /><span><strong>{english ? "Opening hours" : "Horario"}</strong>{store.hours}</span></p>
          </address>
          <a href={mapLink} className="parlor-visit-link" target="_blank" rel="noreferrer">
            <Navigation size={17} aria-hidden="true" />{english ? "View on Google Maps" : "Ver en Google Maps"} <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </div>
        {atMappedAddress && <NeighborhoodMap listing={mapLink} english={english} />}
      </div>
    </section>
  );
}
