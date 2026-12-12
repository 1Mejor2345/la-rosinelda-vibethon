import Image from "next/image";
import { ArrowRight, Play } from "lucide-react";
import { editorialPhotos } from "@/lib/editorial-photos";
import { publicPages } from "@/lib/public-seo";
import styles from "./album-preview.module.css";

export function AlbumPreview({ english }: { english: boolean }) {
  const lang = english ? "en" : "es";
  const gallery = publicPages.gallery[lang];
  const covers = ["portada-1-06", "portada-2-03"].map(id => editorialPhotos.find(photo => photo.id === id));
  return <section className={styles.album} id="galeria" aria-labelledby="album-title">
    <div className={styles.layout}>
      <div className={styles.copy}>
        <h2 id="album-title">{english ? "Between scoops" : "Entre cucharadas"}</h2>
        <p>{english ? "Original posters, photographs and films from our ice cream shop in Ibarra." :
          "Las portadas originales, las fotografías y los videos de nuestra heladería en Ibarra."}</p>
        <div className={styles.links}>
          <a className={styles.open} href={gallery}>{english ? "Open the album" : "Abrir el álbum"} <ArrowRight size={18} /></a>
          <a className={styles.films} href={gallery + "#videos"}><Play size={16} />{english ? "Watch the films" : "Ver los videos"}</a>
        </div>
      </div>
      <div className={styles.prints}>
        {covers.map(photo => photo && <a key={photo.id} href={gallery + "?pieza=cover-" + encodeURIComponent(photo.id)}
          aria-label={(english ? "Open poster: " : "Abrir portada de ") + photo.title[lang]}>
          <Image src={photo.thumbnail} unoptimized width={photo.width} height={photo.height} alt={photo.alt[lang]} loading="lazy" />
        </a>)}
      </div>
    </div>
  </section>;
}
