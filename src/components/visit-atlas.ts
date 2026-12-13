import * as L from "leaflet";
import type { FeatureCollection, Feature, Point } from "geojson";
import "leaflet/dist/leaflet.css";

// Place ID 0x8e2a3ccf40c97e49:0xdd119ac7229ec005 in the shop's Google Maps listing.
const shop: L.LatLngTuple = [0.342831, -78.1209187];
const extents = {
  ecuador: L.latLngBounds([-6.0, -92.8], [2.5, -74.0]),
  imbabura: L.latLngBounds([-.10, -78.80], [.95, -77.75]),
  ibarra: L.latLngBounds([.303, -78.171], [.385, -78.088]),
  barrio: L.latLngBounds([.3345, -78.132], [.3535, -78.113]),
};
type Properties = { kind: string; name?: string; angle?: number };
type Label = Feature<Point, Properties>;
export type MapView = keyof typeof extents;
export type AtlasState = { view: MapView; canZoomIn: boolean; canZoomOut: boolean };
type AtlasOptions = { english: boolean; listing: string; signal: AbortSignal; onMove: (state: AtlasState) => void };

function viewAt(zoom: number): MapView {
  if (zoom >= 16) return "barrio";
  if (zoom >= 13) return "ibarra";
  if (zoom >= 8) return "imbabura";
  return "ecuador";
}

const pathStyles: Record<string, L.PathOptions> = {
  neighbor: { fillColor: "var(--atlas-land)", color: "var(--atlas-boundary)", weight: 1 },
  ecuador: { fillColor: "var(--atlas-country)", color: "var(--atlas-boundary)", weight: 1.4 },
  province: { fillColor: "var(--atlas-country)", color: "var(--atlas-region-line)", weight: .8 },
  imbabura: { fillColor: "var(--atlas-province)", color: "var(--atlas-boundary)", weight: 1.5 },
  building: { fillColor: "var(--atlas-building)", stroke: false },
  park: { fillColor: "var(--atlas-park)", stroke: false },
  lake: { fillColor: "var(--atlas-water)", color: "var(--atlas-shore)", weight: 1 },
  regional: { color: "var(--atlas-highway)", weight: 2 },
  connector: { color: "var(--atlas-connector)", weight: 1.2 },
  artery: { color: "var(--atlas-highway)", weight: 5 },
  avenue: { color: "var(--atlas-avenue)", weight: 3.8 },
  street: { color: "var(--atlas-street)", weight: 2.5 },
  path: { color: "var(--atlas-street)", weight: 1.2, dashArray: "3 3" },
};
const priority = ["neighbor", "ecuador", "province", "imbabura", "park", "lake", "building", "path", "street", "connector", "avenue", "regional", "artery"];
function zoomRange(source: MapView, kind: string): [number, number] {
  if (source === "ecuador") return [4, 12];
  if (source === "imbabura") return [kind === "regional" ? 8 : 10, 13];
  if (source === "ibarra") return [kind === "street" ? 13 : 11, kind === "lake" ? 18 : 15];
  return [kind === "building" ? 17 : 16, 18];
}

export async function loadAtlas(host: HTMLElement, { english, listing, signal, onMove }: AtlasOptions) {
  const sources = ["ecuador", "imbabura", "ibarra", "barrio"] as const;
  const data = await Promise.all(sources.map(async source => {
    const response = await fetch("/cartografia/" + source + ".geojson", { signal });
    if (!response.ok) throw new Error("Cartography is unavailable");
    return await response.json() as FeatureCollection;
  }));
  signal.throwIfAborted();
  const map = L.map(host, {
    center: shop, zoom: 17, minZoom: 4, maxZoom: 18, zoomControl: false, attributionControl: false,
    scrollWheelZoom: true, maxBoundsViscosity: 1, zoomAnimation: false, fadeAnimation: false,
  });
  const labels: { source: MapView; feature: Label }[] = [];
  const layers: { source: MapView; kind: string; layer: L.GeoJSON; min: number; max: number }[] = [];
  data.forEach((collection, index) => {
    const source = sources[index];
    const groups = new Map<string, Feature[]>();
    for (const f of collection.features) {
      const kind = f.properties?.kind;
      if (f.geometry.type === "Point") {
        labels.push({ source, feature: f as Label });
      } else if (kind in pathStyles) {
        const group = groups.get(kind) ?? [];
        group.push(f);
        groups.set(kind, group);
      }
    }
    for (const [kind, features] of groups) {
      const [min, max] = zoomRange(source, kind);
      layers.push({ source, kind, min, max, layer: L.geoJSON({ type: "FeatureCollection", features } as FeatureCollection, {
        interactive: false, style: { ...pathStyles[kind], opacity: 1, fillOpacity: 1 },
      }) });
    }
  });
  layers.sort((a, b) => priority.indexOf(a.kind) - priority.indexOf(b.kind));
  const labelLayer = L.layerGroup().addTo(map);
  const link = document.createElement("a");
  link.href = listing;
  link.target = "_blank";
  link.rel = "noreferrer";
  link.textContent = english ? "Photos and directions ↗" : "Fotos e indicaciones ↗";
  const place = L.marker(shop, { title: "La Rosinelda", alt: "La Rosinelda",
    icon: L.divIcon({ className: "atlas-shop", iconSize: [44, 44], iconAnchor: [22, 44], html: '<span class="atlas-pin" aria-hidden="true"></span>' }),
    zIndexOffset: 700,
  }).addTo(map).bindPopup(link, { offset: [0, -40], autoPan: false, closeButton: false });
  place.getElement()?.setAttribute("aria-label", english ? "La Rosinelda, photos and directions" : "La Rosinelda, fotos e indicaciones");
  const shopLabel = L.tooltip({ permanent: true, direction: "top", offset: [0, -44], className: "atlas-shop-name", opacity: 1 }).setContent("La Rosinelda").setLatLng(shop);
  const cityLabel = L.tooltip({ permanent: true, direction: "auto", offset: [19, -19], className: "atlas-shop-name", opacity: 1 }).setContent("Ibarra").setLatLng(shop);
  L.control.scale({ imperial: false, maxWidth: 75 }).addTo(map);
  let currentView: MapView | undefined;
  function drawGeometry() {
    const zoom = map.getZoom();
    const view = viewAt(zoom);
    if (view !== currentView) {
      currentView = view;
      let bounds = extents[view];
      if (view === "ecuador") {
        // Include Galápagos in the pan range while allowing the mainland to be centered on wide screens.
        const visible = map.getBounds();
        const lonMargin = (visible.getEast() - visible.getWest()) / 2;
        const latMargin = (visible.getNorth() - visible.getSouth()) / 2;
        bounds = L.latLngBounds([bounds.getSouth() - latMargin, bounds.getWest() - lonMargin],
          [bounds.getNorth() + latMargin, bounds.getEast() + lonMargin]);
      }
      map.setMaxBounds(bounds);
    }
    host.dataset.view = view;
    for (const { layer, min, max, source, kind } of layers) {
      if (zoom >= min && zoom <= max) {
        if (source === "barrio" && ["street", "avenue", "artery"].includes(kind)) {
          layer.setStyle({ weight: (kind === "street" ? 6 : 10) * 2 ** (zoom - 17) });
        }
        if (!map.hasLayer(layer)) layer.addTo(map);
        layer.bringToFront();
      } else layer.remove();
    }
    const local = zoom >= 15;
    (local ? cityLabel : shopLabel).remove();
    (local ? shopLabel : cityLabel).addTo(map);
    onMove({ view, canZoomIn: zoom < map.getMaxZoom(), canZoomOut: zoom > map.getMinZoom() });
  }
  function drawLabels() {
    labelLayer.clearLayers();
    const zoom = map.getZoom(), bounds = map.getBounds(), center = map.getCenter();
    const frame = host.getBoundingClientRect();
    const shopX = map.latLngToContainerPoint(shop).x;
    if (map.hasLayer(cityLabel)) {
      const right = shopX + 98 < frame.width;
      cityLabel.options.direction = right ? "right" : "left";
      cityLabel.options.offset = [right ? 19 : -19, -19];
      cityLabel.update();
    }
    const candidates = labels.filter(({ source, feature }) => {
      const { kind, name } = feature.properties;
      const [lng, lat] = feature.geometry.coordinates;
      if (!name || !bounds.contains([lat, lng])) return false;
      if (kind === "road-name") return zoom >= 16;
      if (kind === "lake-name") return zoom >= 12 && zoom < 16;
      if (kind === "province-name") return zoom >= 7 && zoom <= 10;
      if (kind === "country-name") return zoom <= 7;
      if (source === "ecuador") return zoom <= 8;
      return zoom < 15 && (zoom >= 9 || name === "Ibarra");
    }).sort((a, b) => {
      const rank = ({ feature }: typeof a) => {
        const { name, kind } = feature.properties, [lng, lat] = feature.geometry.coordinates;
        const favored = kind === "country-name" || kind === "province-name" || name === "Ibarra" || name === "Quito" || name?.includes("Bartolomé García") || name?.includes("Teodoro Gomez");
        return (favored ? -100 : kind === "city" ? -5 : 0) + (lng - center.lng) ** 2 + (lat - center.lat) ** 2;
      };
      return rank(a) - rank(b);
    });
    // Measure the rotated labels together before removing collisions. Checking
    // only their centre points lets long avenue names cross streets and the pin.
    const pending: { name: string; marker: L.Marker; span: HTMLElement }[] = [];
    function addLabel(loc: L.LatLngExpression, name: string, kind: string, angle?: number, text = name) {
      const span = document.createElement("span");
      span.textContent = text.replace(/^Avenida /, "Av. ").replace("Teodoro Gomez", "Teodoro Gómez");
      if (angle !== undefined) span.style.rotate = angle + "deg";
      const marker = L.marker(loc, { interactive: false, keyboard: false,
        icon: L.divIcon({ className: "atlas-label atlas-" + kind, iconSize: [0, 0], html: span }),
      }).addTo(labelLayer);
      pending.push({ name, marker, span });
    }
    // Alternate positions along the two access roads when the OSM text anchor
    // would sit under the marker or beyond the edge of a narrow map.
    if (zoom >= 16) {
      addLabel([.34238, -78.12080], "Avenida Teodoro Gomez de la Torre", "road-name", 9);
      addLabel([.34150, -78.12110], "Bartolomé García", "road-name", -80);
      addLabel([.34172, -78.12105], "Bartolomé García", "road-name", -80, "B. García");
    }
    for (const { feature } of candidates) {
      const { name, kind, angle } = feature.properties;
      if (!name || name === "Ibarra") continue;
      const [lng, lat] = feature.geometry.coordinates;
      addLabel([lat, lng], name, kind, angle);
    }
    const used = Array.from(host.querySelectorAll(".atlas-shop, .atlas-shop-name, .leaflet-control-scale"),
      el => el.getBoundingClientRect());
    // The React controls can mount just after the first Leaflet paint.
    used.push(new DOMRect(frame.left, frame.top, 56, 145), new DOMRect(frame.right - 57, frame.top, 57, 57),
      new DOMRect(frame.right - 176, frame.bottom - 31, 176, 31));
    const named = new Set<string>();
    const measurements = pending.map(({ span }) => span.getBoundingClientRect());
    for (const [index, { marker, name }] of pending.entries()) {
      const rect = measurements[index];
      if (named.has(name) || rect.left < frame.left + 5 || rect.right > frame.right - 5 ||
          rect.top < frame.top + 5 || rect.bottom > frame.bottom - 5 ||
          used.some(other => rect.left < other.right + 6 && rect.right > other.left - 6 &&
            rect.top < other.bottom + 6 && rect.bottom > other.top - 6)) {
        labelLayer.removeLayer(marker);
        continue;
      }
      used.push(rect);
      named.add(name);
    }
  }
  map.on("zoomend", drawGeometry);
  map.on("moveend", drawLabels);
  const resize = new ResizeObserver(() => map.invalidateSize({ pan: false }));
  resize.observe(host);
  drawGeometry();
  drawLabels();
  function goTo(view: MapView) {
    // A different preset can be outside the detailed layer's pan bounds.
    map.setMaxBounds(L.latLngBounds([]));
    currentView = undefined;
    if (view === "barrio") map.setView(shop, 17, { animate: false });
    if (view === "ibarra") map.setView([.345, -78.128], 13, { animate: false });
    if (view === "imbabura") map.fitBounds([[.15, -78.71], [.76, -77.97]], { maxZoom: 10, padding: [10, 12], animate: false });
    if (view === "ecuador") map.fitBounds([[-5.04, -81.08], [1.45, -75.18]], { maxZoom: 7, padding: [10, 12], animate: false });
    drawGeometry();
    drawLabels();
  }
  return {
    zoom: (delta: number) => map.setZoom(map.getZoom() + delta, { animate: false }),
    goTo,
    remove: () => { resize.disconnect(); map.remove(); },
  };
}
