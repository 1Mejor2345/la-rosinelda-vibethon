import { ArrowLeft, Globe2 } from "lucide-react";
import { albumItems } from "@/lib/album";
import { getPublicCatalogData } from "@/lib/catalog";
import { salePriceWithTax } from "@/lib/money";
import { PickupCartLink } from "./PickupCartLink";
import { publicPages } from "@/lib/public-seo";
import { RosineldaLogo } from "./RosineldaLogo";
import { ThemeToggle } from "./ThemeToggle";
import { AlbumBrowser } from "./AlbumBrowser";
import { SupportAssistant } from "./SupportAssistant";
import styles from "./album.module.css";

export async function AlbumPage({ english = false, initialId }: { english?: boolean; initialId?: string }) {
  const items = albumItems(english);
  const { products, store } = await getPublicCatalogData();
  const albumSlugs = new Set(items.map(item => item.productSlug));
  const orderables = Object.fromEntries(products.filter(product => albumSlugs.has(product.slug)).map(product =>
    [product.slug, { id: product.id, maxProducible: product.maxProducible, price: salePriceWithTax(product, store.ivaRateBps) }]));
  const language = english ? "en" : "es";
  const other = english ? "es" : "en";
  const home = publicPages.home[language] + "#galeria";
  const selected = items.find(item => item.id === initialId);
  return <div className={styles.page}>
    <header className={styles.bar}>
      <a href={home} aria-label={english ? "La Rosinelda, home" : "La Rosinelda, inicio"}><RosineldaLogo variant="reverse" /></a>
      <div>
        <PickupCartLink english={english} compact />
        <a href={publicPages.gallery[other] + (selected ? "?pieza=" + encodeURIComponent(selected.id) : "")} lang={other} hrefLang={other}>
          <Globe2 size={17} aria-hidden="true" /> {english ? "Español" : "English"}
        </a>
        <ThemeToggle english={english} />
      </div>
    </header>
    <main className={styles.spread}>
      <a className={styles.back} href={home}><ArrowLeft size={16} aria-hidden="true" /> {english ? "Back to the shop" : "Volver a la heladería"}</a>
      <h1 className="shop-heading">{english ? "Between scoops" : "Entre cucharadas"}</h1>
      <p className={styles.intro}>{english ? "The visual archive of La Rosinelda, Ibarra." : "El archivo visual de La Rosinelda, Ibarra."}</p>
      <AlbumBrowser items={items} initialId={selected?.id} english={english} orderables={orderables} />
    </main>
    <SupportAssistant english={english} page="album" />
  </div>;
}
