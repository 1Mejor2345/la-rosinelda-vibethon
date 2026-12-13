import { ArrowUpRight, IceCreamBowl, IceCreamCone, Plus } from "lucide-react";
import styles from "./build-sundae-link.module.css";

export function BuildSundaeLink({ vessel, english, tile = false }: { vessel: "cono" | "copa"; english: boolean; tile?: boolean }) {
  const cone = vessel === "cono";
  const Icon = cone ? IceCreamCone : IceCreamBowl;
  const label = cone ? (english ? "Build your own cone" : "Arma tu propio cono") : (english ? "Build your own sundae" : "Arma tu propia copa");
  const href = (english ? "/en" : "/") + "?base=" + vessel + "#arma-tu-helado";
  if (tile) return (
    <a className="menu-builder" data-vessel={vessel} href={href}>
      <span className="menu-thumb">
        <span className="menu-build-art" aria-hidden="true" />
        <Plus size={22} aria-hidden="true" />
      </span>
      <strong>{label}</strong>
    </a>
  );
  return <a className={styles.link} href={href}>
    <Icon size={18} aria-hidden="true" />{label}<ArrowUpRight size={16} aria-hidden="true" />
  </a>;
}
