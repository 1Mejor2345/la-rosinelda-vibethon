import { ArrowUpRight, IceCreamBowl, IceCreamCone } from "lucide-react";
import styles from "./build-sundae-link.module.css";

export function BuildSundaeLink({ vessel, english }: { vessel: "cono" | "copa"; english: boolean }) {
  const cone = vessel === "cono";
  const Icon = cone ? IceCreamCone : IceCreamBowl;
  const label = cone ? (english ? "Build your own cone" : "Arma tu propio cono") : (english ? "Build your own sundae" : "Arma tu propia copa");
  return <a className={styles.link} href={(english ? "/en" : "/") + "?base=" + vessel + "#arma-tu-helado"}>
    <Icon size={18} aria-hidden="true" />{label}<ArrowUpRight size={16} aria-hidden="true" />
  </a>;
}
