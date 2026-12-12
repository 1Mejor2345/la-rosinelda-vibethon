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
};

export function albumItems(english: boolean): AlbumItem[] {
  const lang = english ? "en" : "es";
  const photos: AlbumItem[] = editorialPhotos.map(photo => ({
    id: photo.kind + "-" + photo.id,
    group: photo.kind === "cover" ? "portadas" : "fotografias",
    title: photo.title[lang], alt: photo.alt[lang],
    preview: photo.thumbnail, src: photo.src, width: photo.width, height: photo.height, original: photo.sourceUrl,
  }));
  return [...photos, ...editorialFilms.map((film): AlbumItem => ({
    id: "film-" + film.id, group: "videos", title: english ? film.titleEn : film.title, alt: "",
    preview: film.poster, src: film.src, fallback: film.fallbackSrc, width: film.width, height: film.height,
    duration: film.duration, original: film.originalUrl,
  }))];
}
