"use client";

import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  MapPin,
  Clock3,
  IceCreamBowl,
  Coffee,
  Cherry,
  X,
  Plus,
  UserRound,
} from "lucide-react";
import type { getPublicCatalogData } from "@/lib/catalog";
import { CATEGORIES } from "@/db/schema";
import { formatUsd } from "@/lib/money";
import blobs from "@/db/blob-urls.json";
import { ThemeToggle } from "./ThemeToggle";
import { RosiMascot } from "./RosiMascot";
import { SupportAssistant } from "./SupportAssistant";
import "./storefront.css";

type Storefront = Awaited<ReturnType<typeof getPublicCatalogData>>;
type Product = Storefront["products"][number];

const localPhotos = new Map(
  Object.entries(blobs).map(([name, url]) => [url, "/images/products/" + name]),
);
function Photo({
  src,
  alt = "",
  ...props
}: ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  // Official Blob images have bundled copies for offline demonstrations.
  return (
    <img
      {...props}
      src={src}
      alt={alt}
      width={1400}
      height={785}
      onError={(event) => {
        const image = event.currentTarget;
        const fallback = localPhotos.get(src);
        if (fallback && image.getAttribute("src") !== fallback)
          image.src = fallback;
      }}
    />
  );
}

const specialties = ["copa-rosinelda", "copa-tropical", "fresas-con-crema"];
const specialtyFiles = [
  "copa_rosinelda.webp",
  "copa_tropical.webp",
  "fresas_con_crema.webp",
];

function SundaeBuilder({ products }: { products: Product[] }) {
  const available = products.filter((p) => p.maxProducible > 0);
  const bases = available.filter((p) =>
    ["conos", "copas"].includes(p.category),
  );
  const flavors = available.filter((p) => p.category === "sabores");
  const toppings = available.filter((p) => p.category === "toppings");
  const [baseId, setBase] = useState(bases[0]?.id);
  const [flavorIds, setFlavors] = useState<number[]>([]);
  const [toppingIds, setToppings] = useState<number[]>([]);
  const chosen = available.filter(
    (p) =>
      p.id === baseId || flavorIds.includes(p.id) || toppingIds.includes(p.id),
  );
  return (
    <section className="parlor-builder" id="arma-tu-helado">
      <div className="parlor-width builder-layout">
        <div>
          <IceCreamBowl size={38} aria-hidden="true" />
          <h2>Arma tu helado</h2>
          <p>
            Elige una base y combina hasta tres sabores. Calcula el precio antes
            de pedir en el local.
          </p>
          <div className="builder-total">
            <span>Tu combinación</span>
            <output aria-live="polite">
              {formatUsd(chosen.reduce((sum, p) => sum + p.priceCents, 0))}
            </output>
          </div>
        </div>
        {bases.length ? (
          <div className="builder-fields">
            <label htmlFor="ice-base">Base</label>
            <select
              id="ice-base"
              value={baseId}
              onChange={(e) => setBase(Number(e.target.value))}
            >
              {bases.map((p) => (
                <option value={p.id} key={p.id}>
                  {p.name} · {formatUsd(p.priceCents)}
                </option>
              ))}
            </select>
            {[
              {
                name: "Sabores",
                list: flavors,
                ids: flavorIds,
                set: setFlavors,
                limit: 3,
              },
              {
                name: "Toppings",
                list: toppings,
                ids: toppingIds,
                set: setToppings,
                limit: Infinity,
              },
            ].map((group) => (
              <fieldset key={group.name}>
                <legend>{group.name}</legend>
                <div>
                  {group.list.map((p) => (
                    <label key={p.id}>
                      <input
                        type="checkbox"
                        checked={group.ids.includes(p.id)}
                        disabled={
                          !group.ids.includes(p.id) &&
                          group.ids.length >= group.limit
                        }
                        onChange={(e) =>
                          group.set(
                            e.target.checked
                              ? [...group.ids, p.id]
                              : group.ids.filter((id) => id !== p.id),
                          )
                        }
                      />
                      {p.name} <small>+{formatUsd(p.priceCents)}</small>
                    </label>
                  ))}
                  {!group.list.length && <span>Sin opciones disponibles.</span>}
                </div>
              </fieldset>
            ))}
          </div>
        ) : (
          <p>Las bases están agotadas por el momento.</p>
        )}
      </div>
    </section>
  );
}

export function PublicStorefront({
  store,
  products,
  promotions,
  iceCreamOfTheDay,
}: Storefront) {
  const featured = specialties
    .map((slug) => products.find((p) => p.slug === slug))
    .filter((p): p is Product => !!p);
  const slides = featured.length ? featured : products.slice(0, 3);
  const [slide, setSlide] = useState(0);
  const current = slides[slide % (slides.length || 1)];
  const cut = current ? specialties.indexOf(current.slug) : -1;
  const signature =
    cut >= 0 && current.imageUrl.split("/").pop() === specialtyFiles[cut];
  const [category, setCategory] = useState("all");
  const [limit, setLimit] = useState(6);
  const [detail, setDetail] = useState<Product | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const categories = CATEGORIES.filter((c) =>
    products.some((p) => p.category === c.id),
  );
  const filtered =
    category === "all"
      ? products
      : products.filter((p) => p.category === category);
  function chooseCategory(id: string) {
    setCategory(id);
    setLimit(6);
  }
  useEffect(() => {
    if (detail) dialog.current?.showModal();
  }, [detail]);
  function openDetail(p: Product) {
    setDetail(p);
  }
  const maps =
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(store.name + ", " + store.address);
  return (
    <div className="parlor" id="inicio">
      <a className="parlor-skip" href="#catalogo">
        Saltar a la carta
      </a>
      <header className="parlor-header">
        <div className="parlor-width parlor-nav">
          <a
            href="#inicio"
            aria-label="La Rosinelda, inicio"
            className="parlor-brand"
          >
            <img
              src="/brand/rosinelda_logo_Color.svg"
              alt="La Rosinelda"
              width="68"
              height="70"
            />
            <span>
              Heladería
              <br />
              de Ibarra
            </span>
          </a>
          <nav aria-label="Navegación principal">
            <a href="#catalogo">La carta</a>
            <a href="#arma-tu-helado">Arma tu helado</a>
            <a href="#contacto">Visítanos</a>
          </nav>
          <div className="nav-tools">
            <ThemeToggle />
            <Link href="/login" className="staff-link" aria-label="Acceso personal">
              <UserRound size={16} aria-hidden="true" />
              <span>Acceso personal</span>
            </Link>
          </div>
        </div>
      </header>
      <main>
        <section className="parlor-hero">
          <div className="parlor-width hero-layout">
            <div className="hero-copy">
              <p className="origin">
                <span aria-hidden="true" /> Ibarra, Ecuador · Desde 1988
              </p>
              <h1>
                Ibarra, a<br />
                cucharadas.
              </h1>
              <p className="hero-intro">
                Helados artesanales, fruta fresca y esas copas que reúnen a toda
                la familia.
              </p>
              <div className="hero-actions">
                <a className="cherry-button" href="#catalogo">
                  Explorar la carta <ArrowDown size={17} />
                </a>
                <a className="underlink" href="#contacto">
                  Cómo llegar <ArrowUpRight size={16} />
                </a>
              </div>
            </div>
            {current && (
              <div
                className={"sundae-showcase plate-" + (cut < 0 ? 0 : cut)}
                aria-label="Especialidades de la casa"
              >
                <div className="plate-field" aria-hidden="true" />
                <span className="plate-glint one" aria-hidden="true">
                  ✦
                </span>
                <span className="plate-glint two" aria-hidden="true">
                  ✧
                </span>
                <div
                  key={current.id}
                  className={
                    "plate-photo " + (signature ? "cut-" + cut : "uncut")
                  }
                >
                  <Photo
                    src={current.imageUrl}
                    alt={current.name}
                    fetchPriority="high"
                  />
                </div>
                <div className="plate-controls">
                  <button
                    type="button"
                    aria-label="Especialidad anterior"
                    disabled={slides.length < 2}
                    onClick={() =>
                      setSlide((slide + slides.length - 1) % slides.length)
                    }
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    type="button"
                    className="plate-caption"
                    onClick={() => openDetail(current)}
                    aria-live="polite"
                  >
                    {current.name}
                    <ArrowUpRight size={14} />
                  </button>
                  <button
                    type="button"
                    aria-label="Especialidad siguiente"
                    disabled={slides.length < 2}
                    onClick={() => setSlide((slide + 1) % slides.length)}
                  >
                    <ChevronRight />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
        <div className="counter-strip">
          <div className="parlor-width">
            {[
              { label: "Heladería", id: "copas", Icon: IceCreamBowl },
              { label: "Frutería", id: "postres", Icon: Cherry },
              { label: "Cafetería", id: "bebidas", Icon: Coffee },
            ].map(({ label, id, Icon }) => (
              <a href="#catalogo" key={id} onClick={() => chooseCategory(id)}>
                <Icon aria-hidden="true" />
                {label}
              </a>
            ))}
          </div>
        </div>
        <section
          id="catalogo"
          className="parlor-width menu-section"
        >
          <div className="menu-heading">
            <h2>La carta</h2>
            {iceCreamOfTheDay &&
              products.some((p) => p.id === iceCreamOfTheDay.id) && (
                <button
                  type="button"
                  className="menu-pick"
                  onClick={() =>
                    openDetail(
                      products.find((p) => p.id === iceCreamOfTheDay.id)!,
                    )
                  }
                >
                  Sugerencia de la casa <ArrowUpRight size={15} />
                </button>
              )}
          </div>
          <div
            className="menu-filters"
            role="group"
            aria-label="Filtrar la carta"
          >
            {[{ id: "all", label: "Todo" }, ...categories].map((c) => (
              <button
                type="button"
                key={c.id}
                aria-pressed={category === c.id}
                onClick={() => chooseCategory(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className="product-grid">
            {filtered.slice(0, limit).map((p) => (
              <button
                type="button"
                className="product-tile"
                key={p.id}
                onClick={() => openDetail(p)}
              >
                <div className="tile-photo">
                  <Photo src={p.imageUrl} alt="" loading="lazy" />
                  <span className="tile-plus">
                    <Plus size={18} />
                  </span>
                </div>
                <span className="tile-meta">
                  {p.maxProducible <= 0
                    ? "Agotado"
                    : categories.find((c) => c.id === p.category)?.label}
                </span>
                <span className="tile-name">
                  <strong>{p.name}</strong>
                  <span>{formatUsd(p.priceCents)}</span>
                </span>
              </button>
            ))}
          </div>
          {!filtered.length && <p>Aún no hay productos en esta sección.</p>}
          {limit < filtered.length && (
            <button
              type="button"
              className="more-menu"
              onClick={() => setLimit(limit + 6)}
            >
              Ver más productos <ChevronDown size={17} />
            </button>
          )}
        </section>
        {!!promotions.length && (
          <section id="promociones" className="promos parlor-width">
            <h2>Promociones</h2>
            <div className="promo-list">
              {promotions.map((p) => (
                <article key={p.id}>
                  <Photo src={p.imageUrl} alt="" loading="lazy" />
                  <div>
                    <h3>{p.title}</h3>
                    <p>{p.subtitle}</p>
                    {p.discountPercent > 0 && (
                      <small>{p.discountPercent}% de descuento</small>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}
        <SundaeBuilder products={products} />
        <section className="visit parlor-width" id="contacto">
          <div>
            <p className="origin">
              <MapPin size={16} /> Ibarra, Imbabura
            </p>
            <h2>Ven por una copa.</h2>
            <p>
              Desde 1988, nuestra historia se cuenta entre helados, fruta y café
              en Ibarra.
            </p>
          </div>
          <div className="visit-detail">
            <p>
              <MapPin />
              {store.address}
            </p>
            <p>
              <Clock3 />
              {store.hours}
            </p>
            {store.phone && !/demo/i.test(store.phone) && <p>{store.phone}</p>}
            <a
              className="underlink"
              href={maps}
              target="_blank"
              rel="noreferrer"
            >
              Abrir mapa <ArrowUpRight size={16} />
            </a>
          </div>
        </section>
      </main>
      <footer className="parlor-footer">
        <div className="parlor-width">
          <div className="footer-links">
            <a href="#inicio">Volver al inicio ↑</a>
            {!!promotions.length && <a href="#promociones">Promociones</a>}
            <Link href="/login">Acceso del personal</Link>
          </div>
          <RosiMascot />
        </div>
      </footer>
      <SupportAssistant avatarSrc="/mascot/clay-avatar.webp" />
      <dialog
        className="dish-dialog"
        ref={dialog}
        onClose={() => setDetail(null)}
        aria-labelledby="dish-name"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        {detail && (
          <div>
            <Photo src={detail.imageUrl} alt={detail.name} />
            <button
              className="dish-close"
              type="button"
              aria-label="Cerrar ficha"
              onClick={() => dialog.current?.close()}
            >
              <X size={20} />
            </button>
            <div className="dish-copy">
              <p>{categories.find((c) => c.id === detail.category)?.label}</p>
              <h2 id="dish-name">{detail.name}</h2>
              <p>{detail.description}</p>
              <div>
                <strong>{formatUsd(detail.priceCents)}</strong>
                <span>
                  {detail.maxProducible > 0
                    ? "Disponible en el local"
                    : "Agotado"}
                </span>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
