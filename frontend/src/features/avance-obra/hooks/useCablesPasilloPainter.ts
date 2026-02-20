import { useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { AvancePasillos, PerifericoSeguridad, PerifericoWifi } from '../types/types';
import { getPerifericosSeguridad, getPerifericosWifi } from '../services/avanceService';

// Colores para bloqueos
const BLOQUEO_COLORS = {
  BLOQUEADO: '#ef4444', // red-500 (rojo)
  MANTENIMIENTO: '#eab308', // yellow-500 (amarillo)
} as const;

// Color por defecto cuando está instalado y no hay bloqueo (morado/violeta)
const DEFAULT_INSTALLED_COLOR_CCTV = '#7f4fd7'; // morado(color para items CCTV)
const DEFAULT_INSTALLED_COLOR_WIFI = '#4498e6'; // celeste(color para items WIFI)

interface UseCablesPasilloPainterProps {
  svgEl: SVGSVGElement | null;
  data: AvancePasillos | undefined; // respuesta de /avance-obra-cctv/ o wifi
  activePiso: number | 'ALL';
  enabled: boolean; // solo pintamos si la capa está activa
  layer: 'CCTV' | 'WI-FI';
  orientation?: 'ALL' | 'WEST' | 'EAST';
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

/**
 * Pinta iconos CCTV/WIFI: si instalacion=false → gris (opacity 0.35 + grayscale),
 * si instalacion=true → sin cambios (opacity 1, sin filtro).
 * Usa numero_cable como ID en el SVG.
 */
export const useCablesPasilloPainter = ({
  svgEl,
  data,
  activePiso,
  enabled,
  layer,
  orientation = 'ALL',
}: UseCablesPasilloPainterProps) => {
  // Obtener periféricos directamente usando el servicio
  const { data: perifericos } = useQuery({
    queryKey: ['perifericos-all', layer],
    queryFn: async () => {
      if (layer === 'CCTV') {
        return await getPerifericosSeguridad();
      } else if (layer === 'WI-FI') {
        return await getPerifericosWifi();
      }
      return [];
    },
    enabled: enabled, // Solo obtener si la capa está activa
  });

  const paintIcons = useCallback(() => {
    if (!svgEl) return;
    // Si la capa no está activa, no tocamos nada (mantiene estado anterior)
    if (!enabled) return;

    // Crear un mapa de periféricos por cable_id para acceso rápido
    const perifericosMap = new Map<number, PerifericoSeguridad | PerifericoWifi>();
    (perifericos ?? []).forEach((perif) => {
      if (perif.cable) {
        perifericosMap.set(perif.cable, perif);
      }
    });

    // Color a usar según la capa
    const installedColor = layer === 'CCTV' ? DEFAULT_INSTALLED_COLOR_CCTV : DEFAULT_INSTALLED_COLOR_WIFI;

    const pisoTarget = activePiso === 'ALL' ? null : activePiso;
    const pisos =
      (pisoTarget
        ? data?.filter((p) => p.piso === pisoTarget || (p.label && p.label.includes(String(pisoTarget))))
        : data) ?? [];

    // A. Primero ocultar todos los iconos potenciales de esta capa si hay un filtro de orientación
    // para asegurar que los de la otra orientación desaparezcan.
    if (orientation !== 'ALL') {
      const allIcons = svgEl.querySelectorAll<SVGGraphicsElement>(`[id^="cctv-"], [id^="camera-"], [id^="ethernet-"], [id^="access-point-"]`);
      allIcons.forEach(icon => {
        // Solo ocultamos si pertenece a la capa que estamos procesando actualmente
        const id = icon.id.toLowerCase();
        const isCctv = id.startsWith('cctv-') || id.startsWith('camera-');
        const isWifi = id.startsWith('ethernet-') || id.startsWith('access-point-');
        
        if ((layer === 'CCTV' && isCctv) || (layer === 'WI-FI' && isWifi)) {
          icon.style.opacity = '0';
          icon.style.pointerEvents = 'none';
        }
      });
    }

    pisos.forEach((pisoData) => {
      const pisoNum = getPisoNumber(pisoData.piso, pisoData.label);
      const pasillos = (pisoData.pasillos ?? []).filter(p => {
        if (orientation === 'ALL') return true;
        const pOri = (p.orientacion || '').toLowerCase();
        const target = orientation.toLowerCase();
        if (target === 'east') return pOri === 'east' || pOri === 'este';
        if (target === 'west') return pOri === 'west' || pOri === 'oeste';
        return false;
      });

      pasillos.forEach((pa) => {
        pa.cables?.forEach((cable) => {
          const installed = Boolean(cable.instalacion);
          const certificacion = Boolean(cable.certificacion);
          const terminacion = Boolean(cable.terminacion);
          const inspeccion = Boolean(cable.inspeccion);
          
          // Verificar bloqueos del cable
          const cableBloqueo = cable.bloqueo;
          const cableIsBlocked = !!cableBloqueo && ['blocked', 'bloqueo'].includes(cableBloqueo.toLowerCase());
          const cableIsRework = !!cableBloqueo && ['rework', 'mantenimiento'].includes(cableBloqueo.toLowerCase());
          
          // Verificar si alguna tarea está pendiente (para aplicar transparencia adicional)
          const algunaTareaPendiente = !certificacion || !terminacion || !inspeccion;
          
          const exactKey = String(cable.numero_cable).toLowerCase();
          
          // Obtener periférico relacionado si existe
          const periferico = perifericosMap.get(cable.id);
          const perifericoInstalled = periferico ? Boolean(periferico.instalacion) : false;
          const perifericoCertificacion = periferico ? Boolean(periferico.certificacion) : false;
          const perifericoTerminacion = periferico ? Boolean(periferico.terminacion) : false;
          const perifericoInspeccion = periferico ? Boolean(periferico.inspeccion) : false;
          const perifericoAlgunaTareaPendiente = !perifericoCertificacion || !perifericoTerminacion || !perifericoInspeccion;
          
          // Verificar bloqueos del periférico
          const perifericoBloqueo = periferico?.bloqueo;
          const perifericoIsBlocked = !!perifericoBloqueo && ['blocked', 'bloqueo'].includes(perifericoBloqueo.toLowerCase());
          const perifericoIsRework = !!perifericoBloqueo && ['rework', 'mantenimiento'].includes(perifericoBloqueo.toLowerCase());
          
          // Buscar el elemento SVG que coincide exactamente con el numero_cable del backend
          const exactEl = svgEl.getElementById(exactKey) as SVGGraphicsElement | null;
          
          if (exactEl) {
            // Pintar solo el elemento que coincide exactamente con el numero_cable
            exactEl.setAttribute('data-pasillo-id', exactKey);
            exactEl.setAttribute('data-pasillo-cable-numero', String(cable.numero_cable));
            exactEl.setAttribute('data-pasillo-layer', layer);
            exactEl.style.cursor = 'pointer';
            exactEl.style.pointerEvents = 'all';
            
            // IMPORTANTE: Siempre limpiar atributos fill/stroke primero para resetear estado anterior
            // Esto asegura que no queden colores de bloqueos previos
            exactEl.style.fill = '';
            exactEl.style.stroke = '';
            exactEl.removeAttribute('fill');
            exactEl.removeAttribute('stroke');
            const children = exactEl.querySelectorAll('*');
            children.forEach((child) => {
              (child as SVGGraphicsElement).style.fill = '';
              (child as SVGGraphicsElement).style.stroke = '';
              (child as SVGGraphicsElement).removeAttribute('fill');
              (child as SVGGraphicsElement).removeAttribute('stroke');
            });
            
            // Prioridad: Bloqueos primero
            if (cableIsBlocked) {
              const color = BLOQUEO_COLORS.BLOQUEADO;
              // Aplicar color tanto a fill como a stroke, y a elementos hijos
              exactEl.style.fill = color;
              exactEl.style.stroke = color;
              exactEl.setAttribute('fill', color);
              exactEl.setAttribute('stroke', color);
              // Aplicar color a elementos hijos también
              const children = exactEl.querySelectorAll('*');
              children.forEach((child) => {
                (child as SVGGraphicsElement).style.fill = color;
                (child as SVGGraphicsElement).style.stroke = color;
                (child as SVGGraphicsElement).setAttribute('fill', color);
                (child as SVGGraphicsElement).setAttribute('stroke', color);
              });
              exactEl.style.opacity = '1';
              exactEl.style.filter = '';
            } else if (cableIsRework) {
              const color = BLOQUEO_COLORS.MANTENIMIENTO;
              // Aplicar color tanto a fill como a stroke, y a elementos hijos
              exactEl.style.fill = color;
              exactEl.style.stroke = color;
              exactEl.setAttribute('fill', color);
              exactEl.setAttribute('stroke', color);
              // Aplicar color a elementos hijos también
              const children = exactEl.querySelectorAll('*');
              children.forEach((child) => {
                (child as SVGGraphicsElement).style.fill = color;
                (child as SVGGraphicsElement).style.stroke = color;
                (child as SVGGraphicsElement).setAttribute('fill', color);
                (child as SVGGraphicsElement).setAttribute('stroke', color);
              });
              exactEl.style.opacity = '1';
              exactEl.style.filter = '';
            } else {
              // Lógica de pintado normal (basada en installed)
              if (installed) {
                // Aplicar color por defecto según capa cuando está instalado y no hay bloqueo
                exactEl.style.fill = installedColor;
                exactEl.style.stroke = installedColor;
                exactEl.setAttribute('fill', installedColor);
                exactEl.setAttribute('stroke', installedColor);
                // Aplicar color a elementos hijos también
                children.forEach((child) => {
                  (child as SVGGraphicsElement).style.fill = installedColor;
                  (child as SVGGraphicsElement).style.stroke = installedColor;
                  (child as SVGGraphicsElement).setAttribute('fill', installedColor);
                  (child as SVGGraphicsElement).setAttribute('stroke', installedColor);
                });
                exactEl.style.opacity = '1';
                exactEl.style.filter = '';
              } else {
                // No instalado: gris con grayscale
                exactEl.style.opacity = '0.55';
                exactEl.style.filter = 'grayscale(1)';
              }
              
              // Condicional adicional: aplicar transparencia del 70% si alguna tarea está pendiente
              if (installed && algunaTareaPendiente) {
                exactEl.style.opacity = '0.7'; // 70% de transparencia, mantiene color
              }
            }
            // Asegurar que sea interactuable si pasó el filtro de orientación
            exactEl.style.pointerEvents = 'all';
          }
          
          // Pintar elementos relacionados (camera-XXX y access-point-XXX) según el estado del periférico
          const variants = idVariants(String(cable.numero_cable), pisoNum, layer);
          variants.forEach((variantId) => {
            // Si es el elemento exacto, ya lo pintamos arriba
            if (variantId === exactKey) return;
            
            const variantEl = svgEl.getElementById(variantId) as SVGGraphicsElement | null;
            if (!variantEl) return;
            
            const isCamera = variantId.startsWith('camera-');
            const isAccessPoint = variantId.startsWith('access-point-');
            
            // Configurar el data-pasillo-id para que el selector funcione
            variantEl.setAttribute('data-pasillo-id', exactKey);
            variantEl.setAttribute('data-pasillo-cable-numero', String(cable.numero_cable));
            variantEl.setAttribute('data-pasillo-layer', layer);
            variantEl.style.cursor = 'pointer';
            variantEl.style.pointerEvents = 'all';
            
            // Pintar camera-XXX y access-point-XXX según el estado del periférico
            if (isCamera || isAccessPoint) {
              // IMPORTANTE: Siempre limpiar atributos fill/stroke primero para resetear estado anterior
              // Esto asegura que no queden colores de bloqueos previos
              variantEl.style.fill = '';
              variantEl.style.stroke = '';
              variantEl.removeAttribute('fill');
              variantEl.removeAttribute('stroke');
              const variantChildren = variantEl.querySelectorAll('*');
              variantChildren.forEach((child) => {
                (child as SVGGraphicsElement).style.fill = '';
                (child as SVGGraphicsElement).style.stroke = '';
                (child as SVGGraphicsElement).removeAttribute('fill');
                (child as SVGGraphicsElement).removeAttribute('stroke');
              });
              
              // Prioridad: Bloqueos del periférico primero
              if (perifericoIsBlocked) {
                const color = BLOQUEO_COLORS.BLOQUEADO;
                // Aplicar color tanto a fill como a stroke, y a elementos hijos
                variantEl.style.fill = color;
                variantEl.style.stroke = color;
                variantEl.setAttribute('fill', color);
                variantEl.setAttribute('stroke', color);
                // Aplicar color a elementos hijos también
                const children = variantEl.querySelectorAll('*');
                children.forEach((child) => {
                  (child as SVGGraphicsElement).style.fill = color;
                  (child as SVGGraphicsElement).style.stroke = color;
                  (child as SVGGraphicsElement).setAttribute('fill', color);
                  (child as SVGGraphicsElement).setAttribute('stroke', color);
                });
                variantEl.style.opacity = '1';
                variantEl.style.filter = '';
              } else if (perifericoIsRework) {
                const color = BLOQUEO_COLORS.MANTENIMIENTO;
                // Aplicar color tanto a fill como a stroke, y a elementos hijos
                variantEl.style.fill = color;
                variantEl.style.stroke = color;
                variantEl.setAttribute('fill', color);
                variantEl.setAttribute('stroke', color);
                // Aplicar color a elementos hijos también
                const children = variantEl.querySelectorAll('*');
                children.forEach((child) => {
                  (child as SVGGraphicsElement).style.fill = color;
                  (child as SVGGraphicsElement).style.stroke = color;
                  (child as SVGGraphicsElement).setAttribute('fill', color);
                  (child as SVGGraphicsElement).setAttribute('stroke', color);
                });
                variantEl.style.opacity = '1';
                variantEl.style.filter = '';
              } else {
                // Lógica de pintado normal (basada en perifericoInstalled)
                if (perifericoInstalled) {
                  // Aplicar color por defecto según capa cuando está instalado y no hay bloqueo
                  variantEl.style.fill = installedColor;
                  variantEl.style.stroke = installedColor;
                  variantEl.setAttribute('fill', installedColor);
                  variantEl.setAttribute('stroke', installedColor);
                  // Aplicar color a elementos hijos también
                  variantChildren.forEach((child) => {
                    (child as SVGGraphicsElement).style.fill = installedColor;
                    (child as SVGGraphicsElement).style.stroke = installedColor;
                    (child as SVGGraphicsElement).setAttribute('fill', installedColor);
                    (child as SVGGraphicsElement).setAttribute('stroke', installedColor);
                  });
                  variantEl.style.opacity = '1';
                  variantEl.style.filter = '';
                } else {
                  // No instalado: gris con grayscale
                  variantEl.style.opacity = '0.55';
                  variantEl.style.filter = 'grayscale(1)';
                }
                
                // Condicional adicional: aplicar transparencia del 70% si alguna tarea del periférico está pendiente
                if (perifericoInstalled && perifericoAlgunaTareaPendiente) {
                  variantEl.style.opacity = '0.7'; // 70% de transparencia, mantiene color
                }
              }
            }
            // Para otros elementos (cctv-XXX, ethernet-XXX), no aplicar estilos aquí
            // se pintarán cuando se procese su propio cable
          });
        });
      });
    });
  }, [svgEl, data, perifericos, activePiso, enabled, layer, orientation]);

  useEffect(() => {
    requestAnimationFrame(paintIcons);
  }, [paintIcons]);
};