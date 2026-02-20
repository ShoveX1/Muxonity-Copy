import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AvancePasillos, CablePasillo } from '../types/types';

export type PasilloLayer = 'CCTV' | 'WI-FI';

export type PasilloCableInfo = {
  cable: CablePasillo;
  layer: PasilloLayer;
  pasillo: string;
  piso: number | null | undefined;
  label: string;
};

interface UseSelectorPasilloProps {
  activeLayer: PasilloLayer[];
  avanceCctv: AvancePasillos | undefined;
  avanceWifi: AvancePasillos | undefined;
  objectRef: React.RefObject<HTMLObjectElement | null>;
  activePiso: number | 'ALL';
}

const EXCEPTION_IDS: Record<number, string[]> = {
  2: ['cctv-202-2', 'camera-202-2'],
  3: ['cctv-302-2', 'camera-302-2'],
  4: ['cctv-402-2', 'camera-402-2'],
};

const getPisoNumber = (piso: number | null | undefined, label?: string) => {
  if (piso != null) return piso;
  const match = label?.match(/\d+/);
  return match ? Number(match[0]) : null;
};

/**
 * Genera variantes de ID para buscar en el SVG.
 * Soporta:
 * - CCTV: cctv-XXX y camera-XXX (con y sin sufijo -2)
 * - WI-FI: ethernet-XXX y access-point-XXX (con y sin sufijo -2)
 */
const idVariants = (numero: string, piso: number | null | undefined, layer: 'CCTV' | 'WI-FI'): string[] => {
  const base = numero.toLowerCase();
  const match = base.match(/(\d+)(-2)?$/i);
  const offset = piso ? (piso - 2) * 100 : 0;
  const variants: string[] = [];

  // Detectar prefijo actual
  let currentPrefix = '';
  if (base.startsWith('cctv-')) {
    currentPrefix = 'cctv-';
  } else if (base.startsWith('camera-')) {
    currentPrefix = 'camera-';
  } else if (base.startsWith('ethernet-')) {
    currentPrefix = 'ethernet-';
  } else if (base.startsWith('access-point-')) {
    currentPrefix = 'access-point-';
  }

  if (match) {
    const [, numStr, suf] = match;
    const num = Number(numStr);
    const normNum = Number.isNaN(num) ? numStr : String(Math.max(0, num - offset));
    
    // Generar variantes con el prefijo actual
    const normWithSuffixFull = base.replace(numStr, normNum);
    const normWithoutSuffixFull = suf ? normWithSuffixFull.replace(suf, '') : normWithSuffixFull;
    const baseWithoutSuffix = suf ? base.replace(suf, '') : base;
    
    variants.push(normWithSuffixFull, normWithoutSuffixFull, base, baseWithoutSuffix);

    // Generar variantes con prefijos alternativos según la capa
    if (layer === 'CCTV') {
      // Si es CCTV, generar variantes con cctv- y camera-
      if (currentPrefix === 'cctv-') {
        const cameraBase = base.replace('cctv-', 'camera-');
        const cameraNorm = cameraBase.replace(numStr, normNum);
        const cameraNormWithoutSuffix = suf ? cameraNorm.replace(suf, '') : cameraNorm;
        const cameraBaseWithoutSuffix = suf ? cameraBase.replace(suf, '') : cameraBase;
        variants.push(cameraNorm, cameraNormWithoutSuffix, cameraBase, cameraBaseWithoutSuffix);
      } else if (currentPrefix === 'camera-') {
        const cctvBase = base.replace('camera-', 'cctv-');
        const cctvNorm = cctvBase.replace(numStr, normNum);
        const cctvNormWithoutSuffix = suf ? cctvNorm.replace(suf, '') : cctvNorm;
        const cctvBaseWithoutSuffix = suf ? cctvBase.replace(suf, '') : cctvBase;
        variants.push(cctvNorm, cctvNormWithoutSuffix, cctvBase, cctvBaseWithoutSuffix);
      }
    } else if (layer === 'WI-FI') {
      // Si es WI-FI, generar variantes con ethernet- y access-point-
      if (currentPrefix === 'ethernet-') {
        const apBase = base.replace('ethernet-', 'access-point-');
        const apNorm = apBase.replace(numStr, normNum);
        const apNormWithoutSuffix = suf ? apNorm.replace(suf, '') : apNorm;
        const apBaseWithoutSuffix = suf ? apBase.replace(suf, '') : apBase;
        variants.push(apNorm, apNormWithoutSuffix, apBase, apBaseWithoutSuffix);
      } else if (currentPrefix === 'access-point-') {
        const ethBase = base.replace('access-point-', 'ethernet-');
        const ethNorm = ethBase.replace(numStr, normNum);
        const ethNormWithoutSuffix = suf ? ethNorm.replace(suf, '') : ethNorm;
        const ethBaseWithoutSuffix = suf ? ethBase.replace(suf, '') : ethBase;
        variants.push(ethNorm, ethNormWithoutSuffix, ethBase, ethBaseWithoutSuffix);
      }
    }
  } else {
    variants.push(base);
  }

  // Excepciones específicas por piso (cctv-XXX-2 y camera-XXX-2)
  if (piso && EXCEPTION_IDS[piso]) {
    EXCEPTION_IDS[piso].forEach((exceptionId) => {
      if (base === exceptionId) {
        variants.push(base);
        const without = base.replace(/-2\b/i, '');
        if (without && without !== base) variants.push(without);
      }
    });
  }

  return Array.from(new Set(variants));
};

const buildMap = (data: AvancePasillos | undefined, layer: PasilloLayer, activePiso: number | 'ALL') => {
  const map = new Map<string, PasilloCableInfo>();

  (data ?? []).forEach((piso) => {
    const pisoNum = getPisoNumber(piso.piso, piso.label);
    if (activePiso !== 'ALL') {
      if (pisoNum !== activePiso && !(piso.label && piso.label.includes(String(activePiso)))) return;
    }
    piso.pasillos?.forEach((pa) => {
      pa.cables?.forEach((cable) => {
        const variants = idVariants(String(cable.numero_cable), pisoNum, layer);
        // Asegurar que el ID exacto (normalizado) siempre esté en el mapa como clave principal
        const exactKey = String(cable.numero_cable).toLowerCase();
        const cableInfo = {
          cable,
          layer,
          pasillo: pa.orientacion,
          piso: piso.piso,
          label: piso.label,
        };
        // Primero establecer el ID exacto (esto tiene prioridad)
        map.set(exactKey, cableInfo);
        // Luego establecer todas las variantes
        variants.forEach((key) => {
          // Solo sobrescribir si no existe o si la clave es igual al exacto
          if (!map.has(key) || key === exactKey) {
            map.set(key, cableInfo);
          }
        });
      });
    });
  });
  return map;
};

export const useSelectorPasillo = ({
  activeLayer,
  avanceCctv,
  avanceWifi,
  objectRef,
  activePiso,
}: UseSelectorPasilloProps) => {
  const cableMap = useMemo(() => {
    const map = new Map<string, PasilloCableInfo>();
    const merge = (other: Map<string, PasilloCableInfo>) => {
      other.forEach((v, k) => map.set(k, v));
    };
    merge(buildMap(avanceCctv, 'CCTV', activePiso));
    merge(buildMap(avanceWifi, 'WI-FI', activePiso));
    return map;
  }, [avanceCctv, avanceWifi, activePiso]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);

  const selectedCable = selectedId ? cableMap.get(selectedId) ?? null : null;
  const hoveredCable = hoveredId ? cableMap.get(hoveredId) ?? null : null;

  // Si la capa activa ya no incluye la del cable seleccionado, lo limpiamos.
  useEffect(() => {
    if (selectedCable && !activeLayer.includes(selectedCable.layer)) {
      setSelectedId(null);
    }
    if (hoveredCable && !activeLayer.includes(hoveredCable.layer)) {
      setHoveredId(null);
      setTooltipPos(null);
    }
  }, [activeLayer, selectedCable, hoveredCable]);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      const target = (e.target as Element | null)?.closest?.('[data-pasillo-id]') ?? null;
      if (!target) {
        if (hoveredId !== null) {
          setHoveredId(null);
          setTooltipPos(null);
        }
        return false;
      }

      const id = target.getAttribute('data-pasillo-id');
      if (!id) return false;

      const info = cableMap.get(id);
      if (!info || !activeLayer.includes(info.layer)) {
        if (hoveredId !== null) {
          setHoveredId(null);
          setTooltipPos(null);
        }
        return false;
      }

      const obj = objectRef.current;
      if (!obj) return false;
      const r = obj.getBoundingClientRect();
      setHoveredId(id);
      setTooltipPos({ x: r.left + e.clientX, y: r.top + e.clientY });
      return true;
    },
    [activeLayer, cableMap, hoveredId, objectRef],
  );

  const handleClick = useCallback(
    (e: MouseEvent): string | false => {
      const target = (e.target as Element | null)?.closest?.('[data-pasillo-id]') ?? null;
      if (!target) return false;
      const id = target.getAttribute('data-pasillo-id');
      if (!id) return false;
      
      // Intentar obtener el numero_cable original del elemento SVG
      const cableNumero = target.getAttribute('data-pasillo-cable-numero');
      
      // Si tenemos el numero_cable, buscar el cable exacto usando el ID exacto
      let info = null;
      let selectedKey = id;
      
      if (cableNumero) {
        // Buscar en el mapa usando el numero_cable exacto (normalizado a lowercase)
        const exactKey = cableNumero.toLowerCase();
        info = cableMap.get(exactKey);
        if (info) {
          selectedKey = exactKey;
        }
      }
      
      // Fallback: usar la búsqueda original por id si no encontramos con el exacto
      if (!info) {
        info = cableMap.get(id);
        selectedKey = id;
      }
      
      if (!info || !activeLayer.includes(info.layer)) return false;
      setSelectedId(selectedKey);
      return selectedKey;
    },
    [activeLayer, cableMap],
  );

  const handleMouseLeave = useCallback(() => {
    setHoveredId(null);
    setTooltipPos(null);
  }, []);

  const clearSelection = useCallback(() => setSelectedId(null), []);

  return {
    selectedCable,
    hoveredCable,
    tooltipPos,
    handleMouseMove,
    handleMouseLeave,
    handleClick,
    clearSelection,
  };
};
