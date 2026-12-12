import productClips from "@/db/product-clips.json";

export type EditorialFilm = {
  id: string;
  title: string;
  titleEn: string;
  orientation: "landscape" | "portrait";
  kind: "collection" | "product";
  src: string;
  fallbackSrc: string;
  poster: string;
  originalUrl: string;
  width: number;
  height: number;
  duration: number;
};

const editorialDirectory = "/escenas/editorial";
const sources = {
  ...productClips,
  "coleccion-horizontal": "https://ksfqqygte5j5jk6b.public.blob.vercel-storage.com/rosinelda/escenas/editorial/coleccion-horizontal-bb497d98750a3a7a.mp4",
  "coleccion-vertical": "https://ksfqqygte5j5jk6b.public.blob.vercel-storage.com/rosinelda/escenas/editorial/coleccion-vertical-4eb52ef63f7a3a0b.mp4",
  "desayunos": "https://ksfqqygte5j5jk6b.public.blob.vercel-storage.com/rosinelda/escenas/editorial/desayunos-782a6fd47ae0a6ae.mp4",
  "granizado-natural": "https://ksfqqygte5j5jk6b.public.blob.vercel-storage.com/rosinelda/escenas/editorial/granizado-natural-3e8e27725b6f5216.mp4",
  "mocaccino": "https://ksfqqygte5j5jk6b.public.blob.vercel-storage.com/rosinelda/escenas/editorial/mocaccino-269a514463295cf7.mp4",
  "sanduches": "https://ksfqqygte5j5jk6b.public.blob.vercel-storage.com/rosinelda/escenas/editorial/sanduches-f8f307a89c144876.mp4",
};

type FilmCredit = {
  id: keyof typeof sources;
  title: string;
  titleEn: string;
  driveId: string;
  duration: number;
};

const credits: FilmCredit[] = [
  { id: "coleccion-horizontal", title: "Un recorrido por la carta", titleEn: "A tour of the menu",
    driveId: "1CqwgcIH3ZIoDhnNCe22eRhMB1BCWVW0R", duration: 83.984 },
  { id: "coleccion-vertical", title: "La carta en vertical", titleEn: "The menu in portrait",
    driveId: "1Nz9qWWSrTUtmRWQiGmOpStkQFryJGro4", duration: 84.017 },
  { id: "copa-rosinelda", title: "Copa Rosinelda", titleEn: "Rosinelda sundae",
    driveId: "1QxUsdzag2XXUDA-eZ8N8d183Of9yvgp3", duration: 4.171 },
  { id: "copa-tropical", title: "Copa Tropical", titleEn: "Tropical sundae",
    driveId: "1G80I5a_v3aUpfT3B7WQmH02YzX9ECTok", duration: 4.137 },
  { id: "copa-amor", title: "Copa Amor", titleEn: "Amor sundae",
    driveId: "1YQKF9TJyS-v33JWm-4krz-mDFfd0rHJH", duration: 4.171 },
  { id: "copa-mix", title: "Copa Mix", titleEn: "Mix sundae",
    driveId: "15w0-FERZmanQMqSPQ_LccEL2q56euFAJ", duration: 4.171 },
  { id: "copa-payaso", title: "Copa Payaso", titleEn: "Clown sundae",
    driveId: "1kxhhEEN9LuXVepPPFk3vlEO-WsMc0N1y", duration: 4.171 },
  { id: "banana-split", title: "Banana split", titleEn: "Banana split",
    driveId: "1d7P7ny531YmKyqtbXHODvRWlM5Ka9G-9", duration: 4.171 },
  { id: "fresas-con-crema", title: "Fresas con crema", titleEn: "Strawberries and cream",
    driveId: "1wwFVh9vXHtvH8FuNNgn10hjzUpQTb_VK", duration: 4.204 },
  { id: "duraznos-con-crema", title: "Duraznos con crema", titleEn: "Peaches and cream",
    driveId: "1P0npqYGWZ-Buw7ejp1IK-K8i_PIGLrZR", duration: 4.137 },
  { id: "ensalada-frutas", title: "Ensalada de frutas", titleEn: "Fruit salad",
    driveId: "13LDYEoafT5pq1_AJp_iD7c4qnnimesEJ", duration: 4.271 },
  { id: "copa-frisky", title: "Copa Frisky", titleEn: "Frisky sundae",
    driveId: "1RbEwkfiHEXkiJdn8jEsuJ7ShsmDqDbT0", duration: 4.137 },
  { id: "frozen-frutal", title: "Frozen de sabores", titleEn: "Fruit freeze",
    driveId: "1YbLRisWucuIrWwRVvbhc9ma_NWoIoRzQ", duration: 4.204 },
  { id: "granizado-sabores", title: "Granizado de sabores", titleEn: "Flavored slush",
    driveId: "1b88sBbZO3sVgrBnLMJX6PSb8gCY-dRRD", duration: 4.171 },
  { id: "granizado-natural", title: "Granizado natural", titleEn: "Fresh fruit slush",
    driveId: "1BT40qTvGIv11Qgle-v9xjjySNYqvZep6", duration: 4.071 },
  { id: "heladito-de-palo", title: "Helados de palo", titleEn: "Ice cream pops",
    driveId: "1S0kp3HsRqxQZLob7grjEX7L-C4kNiVW1", duration: 5.372 },
  { id: "sanduches", title: "Sánduches", titleEn: "Sandwiches",
    driveId: "1G6PxrbL5qjSdgCuuWEn8PblSs3chfddG", duration: 4.204 },
  { id: "crepe-frutas", title: "Crepes de frutas", titleEn: "Fruit crêpes",
    driveId: "1A3Ri6rFdrISVReNUlHt0KXjwpKd8RyFt", duration: 4.104 },
  { id: "waffle-fresas-helado", title: "Waffle con helado", titleEn: "Waffle with ice cream",
    driveId: "17EZ1Ehn3aeZlnUwjkI5cmVske02mlwbl", duration: 4.104 },
  { id: "desayunos", title: "Desayunos", titleEn: "Breakfast",
    driveId: "1R4h-lap9zeoovby1T8KHM3ai-ILBW_GE", duration: 4.137 },
  { id: "latte-frio", title: "Latte frío", titleEn: "Iced latte",
    driveId: "118abOAptiwHE63_DX6XrqbAb2veI5pBd", duration: 4.071 },
  { id: "mocaccino", title: "Mocaccino", titleEn: "Mochaccino",
    driveId: "1AR-JagYH-oGlbrf3_IMIfoM0kDsakfoA", duration: 3.837 },
];

export const editorialFilms: EditorialFilm[] = credits.map(({ id, title, titleEn, driveId, duration }) => {
  const portrait = id === "coleccion-vertical";
  const collection = portrait || id === "coleccion-horizontal";
  const videoDirectory = id in productClips ? "/escenas/productos" : editorialDirectory;
  return {
    id, title, titleEn, duration,
    kind: collection ? "collection" : "product",
    orientation: portrait ? "portrait" : "landscape",
    width: portrait ? 540 : collection ? 960 : 800,
    height: portrait ? 960 : collection ? 540 : 450,
    src: sources[id],
    fallbackSrc: `${videoDirectory}/${id}.mp4`,
    poster: `${editorialDirectory}/posters/${id}.webp`,
    originalUrl: `https://drive.google.com/file/d/${driveId}/view`,
  };
});
