import { useEffect, useState, type ReactNode } from 'react';
import { MapContainer, TileLayer, ScaleControl, ImageOverlay, Pane, useMap } from 'react-leaflet';
import L, { type LatLngExpression } from 'leaflet';
import { CAMADAS, type EstiloMapa } from './camadas';
import { RosaVentos } from './RosaVentos';
import { CENTRO_RECONCAVO, type LatLng } from '@/utils/geo';
import { MUNICIPIOS_RECONCAVO, REFERENCIAS } from './referencias';

const urlLocal = (arquivo: string) => new URL(`mapa/${arquivo}`, document.baseURI).href;
const LIMITES_LOCAL = L.latLngBounds([-13.44973, -39.74991], [-12.05007, -38.00034]);

interface Props {
  children?: ReactNode;
  /** Pontos para enquadrar automaticamente. */
  enquadrar?: LatLng[];
  centro?: LatLng;
  zoom?: number;
  estiloInicial?: EstiloMapa;
  semSeletor?: boolean;
  className?: string;
  /** Elementos absolutos extras (legendas, painéis). */
  sobreposicao?: ReactNode;
}

export function BaseMap({ children, enquadrar, centro = CENTRO_RECONCAVO, zoom = 11, estiloInicial = 'cartografia', semSeletor, className = '', sobreposicao }: Props) {
  const [estilo, setEstilo] = useState<EstiloMapa>(estiloInicial);
  const c = CAMADAS[estilo];
  return (
    <div className={`mapa mapa--${estilo} ${className}`}>
      <MapContainer center={[centro.lat, centro.lng] as LatLngExpression} zoom={zoom} scrollWheelZoom zoomControl attributionControl>
        {/* mapa-base próprio (relevo + mar), servido pelo site: aparece mesmo sem os mapas externos */}
        <Pane name="base-relevo" style={{ zIndex: 140 }}><ImageOverlay url={urlLocal('relevo.jpg')} bounds={LIMITES_LOCAL} /></Pane>
        <Pane name="base-limites" style={{ zIndex: 145 }} />
        <Pane name="base-mar" style={{ zIndex: 150 }}><ImageOverlay url={urlLocal('mar.png')} bounds={LIMITES_LOCAL} /></Pane>
        <CamadaMunicipios />
        <TileLayer key={estilo} url={c.url} attribution={c.atribuicao} maxZoom={c.maxZoom} {...(c.subdomains ? { subdomains: c.subdomains } : {})} />
        <ScaleControl imperial={false} position="bottomright" />
        {enquadrar && <Enquadrar pontos={enquadrar} />}
        <Redimensionar />
        {children}
      </MapContainer>
      {!semSeletor && (
        <div className="mapa-painel mapa-camadas" role="group" aria-label="Estilo do mapa">
          {(Object.keys(CAMADAS) as EstiloMapa[]).map((k) => (
            <button key={k} aria-pressed={k === estilo} onClick={() => setEstilo(k)}>{CAMADAS[k].rotulo}</button>
          ))}
        </div>
      )}
      {estilo === 'cartografia' && <RosaVentos />}
      {sobreposicao}
    </div>
  );
}

/** Enquadra os pontos sempre que o conjunto muda. */
function Enquadrar({ pontos }: { pontos: LatLng[] }) {
  const map = useMap();
  const chave = pontos.map((p) => `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`).join('|');
  useEffect(() => {
    if (!pontos.length) return;
    if (pontos.length === 1) { map.setView([pontos[0].lat, pontos[0].lng], 14); return; }
    map.fitBounds(L.latLngBounds(pontos.map((p) => [p.lat, p.lng])), { padding: [48, 48], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, map]);
  return null;
}

/** Corrige o tamanho quando o container muda (ex.: abrir/fechar painéis). */
function Redimensionar() {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    return () => ro.disconnect();
  }, [map]);
  return null;
}

/** Voa até um ponto quando ele muda. */
export function VoarPara({ ponto, zoom }: { ponto: LatLng | null; zoom?: number }) {
  const map = useMap();
  useEffect(() => {
    if (ponto) map.flyTo([ponto.lat, ponto.lng], zoom ?? Math.max(map.getZoom(), 13), { duration: 0.8 });
  }, [ponto?.lat, ponto?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** Rótulo como nó de texto (nunca HTML), venha o nome de onde vier. */
function textoSeguro(texto: string) {
  const span = document.createElement('span');
  span.textContent = texto;
  return span;
}

/** Limites municipais (IBGE) e nomes das cidades e águas, servidos pelo próprio site. */
function CamadaMunicipios() {
  const map = useMap();
  useEffect(() => {
    let vivo = true;
    const camadas: L.Layer[] = [];
    const rotulo = (texto: string, classe: string, lat: number, lng: number) =>
      camadas.push(L.marker([lat, lng], { interactive: false, keyboard: false, icon: L.divIcon({ className: `rotulo-mapa rotulo-mapa--leaflet ${classe}`, html: textoSeguro(texto), iconSize: [0, 0] }) }).addTo(map));
    REFERENCIAS.forEach((r) => rotulo(r.nome, `rotulo-mapa--${r.tipo}`, r.lat, r.lng));
    fetch(urlLocal('reconcavo.geojson'))
      .then((r) => (r.ok ? r.json() : null))
      .then((g: GeoJSON.FeatureCollection | null) => {
        if (!vivo || !g || !Array.isArray(g.features)) return;
        const polis = g.features.filter((f) => f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon');
        const eRec = (f?: GeoJSON.Feature) => MUNICIPIOS_RECONCAVO.includes(String(f?.properties?.nome ?? ''));
        camadas.push(L.geoJSON({ type: 'FeatureCollection', features: polis } as GeoJSON.FeatureCollection, {
          pane: 'base-limites', interactive: false,
          style: (f) => (eRec(f) ? { color: '#B5532D', weight: 1.4, opacity: 0.6, fillColor: '#B5532D', fillOpacity: 0.1 } : { color: '#6B4A2E', weight: 0.8, opacity: 0.35, fill: false }),
        }).addTo(map));
        g.features.forEach((f) => {
          if (f.geometry?.type !== 'Point' || typeof f.properties?.nome !== 'string') return;
          const [lng, lat] = f.geometry.coordinates;
          if (Number.isFinite(lat) && Number.isFinite(lng)) rotulo(f.properties.nome, eRec(f) ? 'rotulo-mapa--reconcavo' : 'rotulo-mapa--vizinho', lat, lng);
        });
      })
      .catch(() => undefined);
    const zoom = () => {
      const z = map.getZoom(); const el = map.getContainer();
      el.classList.toggle('zoom-perto', z >= 10); el.classList.toggle('zoom-rua', z >= 14);
    };
    zoom(); map.on('zoomend', zoom);
    return () => { vivo = false; map.off('zoomend', zoom); camadas.forEach((c) => c.remove()); };
  }, [map]);
  return null;
}
