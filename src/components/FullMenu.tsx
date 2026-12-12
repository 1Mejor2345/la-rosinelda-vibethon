import Image from "next/image";
import menuCover from "@/assets/carta-copa.webp";
import { ArrowLeft, Globe2 } from "lucide-react";
import { getPublicCatalogData } from "@/lib/catalog";
import { englishCatalog } from "@/lib/english-catalog";
import { menuCategories } from "@/lib/menu-categories";
import { formatUsd, saleUnitPrice } from "@/lib/money";
import { publicPages } from "@/lib/public-seo";
import { RosineldaLogo } from "./RosineldaLogo";
import { ProductFilm } from "./ProductFilm";
import { ThemeToggle } from "./ThemeToggle";
import styles from "./full-menu.module.css";

export async function FullMenu({ english = false }: { english?: boolean }) {
  const catalog = await getPublicCatalogData();
  const { products } = english ? await englishCatalog(catalog) : catalog;
  const sections = menuCategories(english).map(category => ({
    ...category, products: products.filter(product => product.category === category.id),
  })).filter(category => category.products.length);
  const language = english ? "en" : "es";
  const otherLanguage = english ? "es" : "en";
  const home = publicPages.home[language];

  return (
    <div className={styles.page}>
      <header className={styles.bar}>
        <a href={home} aria-label={english ? "La Rosinelda, home" : "La Rosinelda, inicio"}><RosineldaLogo variant="reverse" alt="" /></a>
        <div>
          <a href={publicPages.menu[otherLanguage]} hrefLang={otherLanguage} lang={otherLanguage}><Globe2 size={16} aria-hidden="true" /> {english ? "Español" : "English"}</a>
          <ThemeToggle english={english} />
        </div>
      </header>
      <main className={styles.layout}>
        <div className={styles.index}>
          <a href={home + "#catalogo"} className={styles.back}><ArrowLeft size={16} aria-hidden="true" /> {english ? "Back to the shop" : "Volver a la tienda"}</a>
          <h1>{english ? "Full menu" : "Carta completa"}</h1>
          <p className={styles.priceNote}>{english ? "Prices before VAT. Current offers are included." : "Precios antes de IVA, con las promociones vigentes aplicadas."}</p>
          <Image src={menuCover} unoptimized preload fetchPriority="high"
            alt={english ? "The Rosinelda sundae with ice cream and fresh fruit" : "Copa Rosinelda con helado y fruta fresca"} />
          <nav aria-label={english ? "Menu categories" : "Categorías de la carta"}>
            {sections.map(section => <a key={section.id} href={"#" + section.id}>{section.label}</a>)}
          </nav>
        </div>
        <div className={styles.groups}>
          {sections.map(section => (
            <section key={section.id} aria-labelledby={section.id}>
              <h2 id={section.id}>{section.label}</h2>
              <ul>
                {section.products.map(product => (
                  <li key={product.id} id={"producto-" + product.slug}>
                    <div><h3>{product.name}</h3><span>{formatUsd(saleUnitPrice(product))}</span></div>
                    {product.offerPercent > 0 && <p className={styles.offer}>{english ? "Was" : "Antes"} <del>{formatUsd(product.priceCents)}</del> · −{product.offerPercent}%</p>}
                    <p>{product.description}</p>
                    {product.videoUrl && <ProductFilm url={product.videoUrl} slug={product.slug} name={product.name} english={english} />}
                    {product.maxProducible <= 0 && <strong>{english ? "Sold out" : "Agotado"}</strong>}
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {!sections.length && <p>{english ? "There are no items on the menu yet." : "Aún no hay productos en la carta."}</p>}
        </div>
      </main>
    </div>
  );
}
