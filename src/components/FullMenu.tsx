import { ArrowLeft, MapPin } from "lucide-react";
import { getPublicCatalogData } from "@/lib/catalog";
import { englishCatalog } from "@/lib/english-catalog";
import { menuCategories } from "@/lib/menu-categories";
import { publicPages, SITE_ORIGIN } from "@/lib/public-seo";
import { ParlorHeader } from "./ParlorHeader";
import { FullMenuItems } from "./FullMenuItems";
import { SupportAssistant } from "./SupportAssistant";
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
  const home = publicPages.home[language];

  return (
    <div className={styles.page + " pickup-page"}>
      <ParlorHeader english={english} ordering />
      <main className={styles.layout} itemScope itemType="https://schema.org/Menu" itemID={SITE_ORIGIN + publicPages.menu[language]}>
        <meta itemProp="inLanguage" content={language} />
        <div className={styles.intro}>
          <a href={home + "#catalogo"} className={styles.back}><ArrowLeft size={16} aria-hidden="true" /> {english ? "Back to the shop" : "Volver a la tienda"}</a>
          <h1 className="shop-heading" itemProp="name">{english ? "Order for pickup" : "Pide para recoger"}</h1>
          <p><MapPin size={17} aria-hidden="true" />{store.address}</p>
          <p className={styles.priceNote}>{english ? "Demo shop. Prices include VAT and current discounts." : "Tienda de demostración. Precios con IVA y descuentos incluidos."}</p>
        </div>
        <FullMenuItems sections={sections} products={products} taxRateBps={store.ivaRateBps} hours={catalog.store.hours} english={english} />
      </main>
      <SupportAssistant english={english} page="menu" />
    </div>
  );
}
