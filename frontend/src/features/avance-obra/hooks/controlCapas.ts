import { useAvanceObra } from './useAvanceObra';
import { useAvanceObraCctv } from './useAvanceObraCctv';
import { useAvanceObraWifi } from './useAvanceObraWifi';

export type Layer = 'UTP' | 'CCTV' | 'WI-FI';

/**
 * Hook para centralizar el consumo de datos por capa.
 * Devuelve la query correspondiente y la capa activa.
 */
export const useControlCapas = (layer: Layer) => {
  const utpQuery = useAvanceObra();
  const cctvQuery = useAvanceObraCctv();
  const wifiQuery = useAvanceObraWifi();

  if (layer === 'CCTV') return { layer, query: cctvQuery };
  if (layer === 'WI-FI') return { layer, query: wifiQuery };
  return { layer, query: utpQuery };
};

/**
 * Controla la visibilidad de capas en el SVG según la capa activa.
 * Supone que los iconos de CCTV/WI-FI tienen IDs con prefijos:
 *  - CCTV:  id que contenga "cctv" o "cam" (ajusta según tu SVG)
 *  - WI-FI:  id que contenga "ethernet" o "access-point"
 */
export const applyLayerVisibility = (svgEl: SVGSVGElement | null, layers: Array<'UTP' | 'CCTV' | 'WI-FI'>) => {
  if (!svgEl) return;

  const cctvNodes = svgEl.querySelectorAll<SVGGraphicsElement>('[id*="cctv"], [id*="camera"]');
  const wifiNodes = svgEl.querySelectorAll<SVGGraphicsElement>('[id*="ethernet"], [id*="access-point"]');

  const showCctv = layers.includes('CCTV');
  const showWifi = layers.includes('WI-FI');

  cctvNodes.forEach((el) => {
    el.style.display = showCctv ? '' : 'none';
  });
  wifiNodes.forEach((el) => {
    el.style.display = showWifi ? '' : 'none';
  });
};
