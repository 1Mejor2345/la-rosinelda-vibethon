const sections = ["contactanos", "contacto", "galeria", "promociones", "arma-tu-helado", "catalogo", "portada"] as const;
export type StorefrontSection = (typeof sections)[number];

export function currentStorefrontSection(): StorefrontSection {
  if (window.scrollY <= 0) return "portada";
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  if (atBottom) {
    // On a tall screen the last sections can all be visible at once.
    const linked = sections.find(id => "#" + id === window.location.hash);
    const bounds = linked && document.getElementById(linked)?.getBoundingClientRect();
    if (linked && bounds && bounds.height > 0 && bounds.top >= 0 && bounds.top < window.innerHeight) return linked;
    return "contactanos";
  }
  const marker = Math.min(window.innerHeight * .35, 160);
  return sections.find(id => {
    const bounds = document.getElementById(id)?.getBoundingClientRect();
    return bounds && bounds.height > 0 && bounds.top <= marker;
  }) ?? "portada";
}
