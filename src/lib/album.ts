import { editorialFilms } from "./editorial-films";
import { editorialPhotos } from "./editorial-photos";

export type AlbumGroup = "portadas" | "fotografias" | "videos";
export type AlbumItem = {
  id: string;
  group: AlbumGroup;
  title: string;
  alt: string;
  src: string;
  preview: string;
  width: number;
  height: number;
  original: string;
  fallback?: string;
  duration?: number;
  productSlug?: string;
};

// The poster numbers are the designer's filenames. Keep the product link independent of its translated caption.
const posterProducts = [
  ["copa-frisky", "banana-split", "sanduches", "desayunos", "heladito-de-palo", "copa-rosinelda", "frozen-frutal", "copa-tropical", "copa-amor", "copa-mix", "copa-payaso", "fresas-con-crema"],
  ["duraznos-con-crema", "ensalada-frutas", "granizado-sabores", "granizado-natural", "crepe-frutas", "waffle-fresas-helado", "affogato-rosinelda", "latte-frio", "mocaccino"],
];
const photoAliases: Record<string, string> = {
  "frozen-sabores": "frozen-frutal", "granizados-sabores": "granizado-sabores", "helados-palo": "heladito-de-palo",
  crepes: "crepe-frutas", waffles: "waffle-fresas-helado", desayuno: "desayunos", affogato: "affogato-rosinelda", "late-frio": "latte-frio",
};
function photoProduct(id: string) {
  const poster = /^portada-(\d+)-(\d+)$/.exec(id);
  if (poster) return posterProducts[Number(poster[1]) - 1]?.[Number(poster[2]) - 1];
  const name = id.replace(/^foto-/, "").replace(/-detalle$/, "");
  return photoAliases[name] ?? name;
}

export function albumItems(english: boolean): AlbumItem[] {
  const lang = english ? "en" : "es";
  const photos: AlbumItem[] = editorialPhotos.map(photo => ({
    id: photo.kind + "-" + photo.id,
    group: photo.kind === "cover" ? "portadas" : "fotografias",
    productSlug: photoProduct(photo.id),
    title: photo.title[lang], alt: photo.alt[lang],
    preview: photo.thumbnail, src: photo.src, width: photo.width, height: photo.height, original: photo.sourceUrl,
  }));
  return [...photos, ...editorialFilms.map((film): AlbumItem => ({
    id: "film-" + film.id, group: "videos", title: english ? film.titleEn : film.title, alt: "",
    preview: film.poster, src: film.src, fallback: film.fallbackSrc, width: film.width, height: film.height,
    duration: film.duration, original: film.originalUrl,
    productSlug: film.id.startsWith("coleccion-") ? undefined : film.id,
  }))];
}
