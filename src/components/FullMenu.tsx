import { ArrowLeft, Globe2, Images, MapPin } from "lucide-react";
import { getPublicCatalogData } from "@/lib/catalog";
import { englishCatalog } from "@/lib/english-catalog";
import { menuCategories } from "@/lib/menu-categories";
import { publicPages, SITE_ORIGIN } from "@/lib/public-seo";
import { RosineldaLogo } from "./RosineldaLogo";
import { FullMenuItems } from "./FullMenuItems";
import { ThemeToggle } from "./ThemeToggle";
import { SupportAssistant } from "./SupportAssistant";
import { PickupCartLink } from "./PickupCartLink";
import { builderVessel, isMenuProduct } from "@/lib/menu-products";
import styles from "./full-menu.module.css";

export async function FullMenu({ english = false }: { english?: boolean }) {
  const catalog = await getPublicCatalogData();
  const { products, store } = english ? await englishCatalog(catalog) : catalog;
  const sections = menuCategories(english).map(category => ({
    ...category,
    products: products.filter(product => product.category === category.id && isMenuProduct(product)),
    vessel: builderVessel(category.id, products),
  })).filter(category => category.products.length || category.vessel);
  const language = english ? "en" : "es";
  const otherLanguage = english ? "es" : "en";
  const home = publicPages.home[language];

  return (
    <div className={styles.page}>
      <header className={styles.bar}>
        <a href={home} aria-label={english ? "La Rosinelda, home" : "La Rosinelda, inicio"}><RosineldaLogo variant="reverse" alt="" /></a>
        <div>
          <a className={styles.albumShortcut} href={publicPages.gallery[language]}><Images size={17} aria-hidden="true" /> {english ? "Album" : "Álbum"}</a>
          <a href={publicPages.menu[otherLanguage]} hrefLang={otherLanguage} lang={otherLanguage} aria-label={english ? "Español" : "English"}><Globe2 size={16} aria-hidden="true" /> {english ? "ES" : "EN"}</a>
          <ThemeToggle english={english} />
          <PickupCartLink english={english} local />
          <SupportAssistant english={english} page="menu" />
        </div>
      </header>
      <main className={styles.layout} itemScope itemType="https://schema.org/Menu" itemID={SITE_ORIGIN + publicPages.menu[language]}>
        <meta itemProp="inLanguage" content={language} />
        <div className={styles.intro}>
          <a href={home + "#catalogo"} className={styles.back}><ArrowLeft size={16} aria-hidden="true" /> {english ? "Back to the shop" : "Volver a la tienda"}</a>
          <h1 itemProp="name">{english ? "Order for pickup" : "Pide para recoger"}</h1>
          <p><MapPin size={17} aria-hidden="true" />{store.address}</p>
          <p className={styles.priceNote}>{english ? "Demo shop. Prices before VAT, with current offers applied." : "Tienda de demostración. Precios antes de IVA, con las promociones aplicadas."}</p>
        </div>
        <FullMenuItems sections={sections} products={products} taxRateBps={store.ivaRateBps} english={english} />
      </main>
    </div>
  );
}
