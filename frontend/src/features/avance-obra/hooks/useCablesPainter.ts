import { useEffect, useCallback } from 'react';
import type { AvanceReporte, HabitacionConCables } from '../types/types';

// Prioridad de colores:
// 1) Bloqueos (Bloqueado / Mantenimiento)
// 2) Estado por cables (disponible / incompleto / completo proceso / completo listo)
const ROOM_COLORS = {
  // Bloqueos
  BLOQUEADO: '#ef4444', // red-500 (rojo)
  MANTENIMIENTO: '#eab308', // yellow-500 (amarillo)

  // Estados de avance (sin bloqueo)
  DISPONIBLE: '#cbd5e1', // slate-300
  INCOMPLETO: '#f97316', // orange-500
  COMPLETO_PROCESO: 'rgba(0, 161, 154, 0.6)', // teal (proceso)
  COMPLETO_LISTO: '#00A19A', // teal principal
} as const;

interface UseCablesPainterProps {
  svgEl: SVGSVGElement | null;
  reporte: AvanceReporte | undefined;
  isLoading: boolean;
  selectedId: string | null;
  hoveredId: string | null;
  activePiso: number; // 2, 3, 4
  offset: number; // 0, 100, 200
  enabled: boolean; // si la capa UTP está activa
  orientation?: 'ALL' | 'WEST' | 'EAST';
}

export const useCablesPainter = ({ 
  svgEl,
  reporte, 
  isLoading, 
  selectedId,
  hoveredId,
  activePiso,
  offset,
  enabled,
  orientation = 'ALL',
}: UseCablesPainterProps) => {

  const getOrCreateOverlay = (svgDoc: SVGSVGElement, overlayId: string) => {
    let overlay = svgDoc.getElementById(overlayId) as SVGGElement;
    if (!overlay) {
      const doc = svgDoc.ownerDocument ?? document;
      overlay = doc.createElementNS('http://www.w3.org/2000/svg', 'g') as SVGGElement;
      overlay.setAttribute('id', overlayId);
      overlay.style.pointerEvents = 'none';
    }
    // Asegura que el overlay quede arriba (al final del SVG)
    svgDoc.appendChild(overlay);
    return overlay;
  };

  const paintSvg = useCallback(() => {
    if (!svgEl) return;

    // Si la capa UTP está desactivada: limpiar color/overlays pero sin ocultar nodos (para no esconder iconos hijos).
    if (!enabled) {
      const elements = svgEl.querySelectorAll<SVGGraphicsElement>('[id]');
      elements.forEach((el) => {
        if (/^\d+$/.test(el.id)) {
          el.style.fill = 'none';
          el.setAttribute('fill', 'none');
          el.removeAttribute('data-room-base-id');
          el.removeAttribute('data-room-id');
          el.style.pointerEvents = 'none';
        }
      });
      const hoverGroup = svgEl.getElementById('hover-overlay');
      if (hoverGroup) hoverGroup.innerHTML = '';
      const overlayGroup = svgEl.getElementById('selection-overlay');
      if (overlayGroup) overlayGroup.innerHTML = '';
      return;
    }

    if (!reporte) return;

    // A. Preparar Datos
    const habitacionMap = new Map<string, HabitacionConCables & { colorCalculado: string }>();

    const pisoData =
      Array.isArray(reporte)
        ? (reporte.find((p) => p.piso === activePiso) ??
            reporte.find((p) => p.label.includes(String(activePiso))))
        : null;

    const habitaciones = (pisoData?.habitaciones ?? []).filter(h => {
      if (orientation === 'ALL') return true;
      const hOri = (h.orientacion || '').toLowerCase();
      const target = orientation.toLowerCase();
      if (target === 'east') return hOri === 'east' || hOri === 'este';
      if (target === 'west') return hOri === 'west' || hOri === 'oeste';
      return false;
    });

    habitaciones.forEach((habitacion) => {
      const logicalNum = Number(habitacion.numero);
      if (Number.isNaN(logicalNum)) return;

      const baseId = String(logicalNum - offset); // SVG base (piso 2) → 201..; piso 3/4 se mapea con offset

      // 1) Bloqueos (máxima prioridad)
      const bloqueos = habitacion.bloqueo ?? [];
      const hasBloqueado = bloqueos.some((b) => b.nombre && ['blocked', 'bloqueo'].includes(b.nombre.toLowerCase()));
      const hasMant = bloqueos.some((b) => b.nombre && ['rework', 'mantenimiento'].includes(b.nombre.toLowerCase()));

      let color: string = ROOM_COLORS.DISPONIBLE;

      if (hasBloqueado) {
        color = ROOM_COLORS.BLOQUEADO;
      } else if (hasMant) {
        color = ROOM_COLORS.MANTENIMIENTO;
      } else {
        // 2) Estado por cables
        const cables = habitacion.cables ?? [];

        // DISPONIBLE: sin cables instalados (o sin cables)
        const instalados = cables.filter((c) => c.instalacion).length;
        const allInstalados = cables.length > 0 && instalados === cables.length;

        // COMPLETO_LISTO: todo true (instalación+cert+term+inspeccion)
        const allTrue =
          cables.length > 0 &&
          cables.every((c) => c.instalacion && c.certificacion && c.terminacion && c.inspeccion);

        if (cables.length === 0 || instalados === 0) color = ROOM_COLORS.DISPONIBLE;
        else if (allTrue) color = ROOM_COLORS.COMPLETO_LISTO;
        else if (allInstalados) color = ROOM_COLORS.COMPLETO_PROCESO;
        else if (instalados === 1) color = ROOM_COLORS.INCOMPLETO;
        else color = ROOM_COLORS.COMPLETO_PROCESO;
      }

      habitacionMap.set(baseId, { ...habitacion, colorCalculado: color });
    });

    // B. Pintar Elementos
    const elements = svgEl.querySelectorAll<SVGGraphicsElement>('[id]');

    elements.forEach((el) => {
      if (['selection-overlay', 'hover-overlay'].includes(el.id)) return;
      if (!/^\d+$/.test(el.id)) return;
      
      const habitacion = habitacionMap.get(el.id);

      if (habitacion) {
        const color = habitacion.colorCalculado;
        
        // Estilos visuales
        el.style.fill = color;
        el.setAttribute('fill', color);
        el.style.cursor = 'pointer';
        el.style.transition = 'opacity 0.2s';
        el.setAttribute('stroke', 'none');

        // CLAVE: Habilitar eventos para interacción dentro del SVG
        el.style.pointerEvents = 'all'; 
        el.style.opacity = '0.65'; // Asegurar visibilidad si coincide con el filtro

        // Marcamos IDs: base (SVG) para overlays / y lógico (API) para UI
        el.setAttribute('data-room-base-id', String(el.id));
        const logicalId = Number(el.id) + offset;
        el.setAttribute('data-room-id', String(logicalId));
      } else {
        // Si no está en el mapa (piso distinto u orientación distinta), ocultar
        el.style.fill = '';
        el.removeAttribute('fill');
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      }
    });

    // C. Dibujar Hover (Overlay)
    const hoverGroup = getOrCreateOverlay(svgEl, 'hover-overlay');
    while (hoverGroup.firstChild) hoverGroup.removeChild(hoverGroup.firstChild);

    if (hoveredId && hoveredId !== selectedId) {
      const originalEl = svgEl.getElementById(hoveredId) as SVGGraphicsElement;
      if (originalEl) {
        const clone = originalEl.cloneNode(true) as SVGGraphicsElement;
        clone.setAttribute('fill', 'none');
        clone.style.fill = 'none';
        clone.setAttribute('stroke', 'gray');
        clone.setAttribute('stroke-width', '3');
        clone.setAttribute('stroke-linejoin', 'round');
        clone.setAttribute('stroke-linecap', 'round');
        clone.setAttribute('stroke-dasharray', '6 4');
        clone.style.stroke = 'gray';
        clone.style.strokeWidth = '3px';
        clone.style.opacity = '1';
        clone.removeAttribute('id');
        hoverGroup.appendChild(clone);
      }
    }

    // C. Dibujar Selección (Overlay)
    // Esto se mantiene aquí porque es puramente visual
    const overlayGroup = getOrCreateOverlay(svgEl, 'selection-overlay');
    while (overlayGroup.firstChild) overlayGroup.removeChild(overlayGroup.firstChild);

    if (selectedId) {
      const originalEl = svgEl.getElementById(selectedId) as SVGGraphicsElement;
      if (originalEl) {
        const clone = originalEl.cloneNode(true) as SVGGraphicsElement;
        clone.setAttribute('fill', 'none');
        clone.style.fill = 'none';
        clone.setAttribute('stroke', '#000000');
        clone.setAttribute('stroke-width', '4');
        clone.setAttribute('stroke-linejoin', 'round');
        clone.setAttribute('stroke-linecap', 'round');
        clone.style.stroke = '#000000';
        clone.style.strokeWidth = '3px';
        clone.style.opacity = '1';
        clone.removeAttribute('id');
        overlayGroup.appendChild(clone);
      }
    }
  }, [reporte, selectedId, hoveredId, svgEl, activePiso, offset, enabled, orientation]);

  useEffect(() => {
    if (!isLoading && reporte) requestAnimationFrame(paintSvg);
    if (!enabled && svgEl) requestAnimationFrame(paintSvg);
  }, [isLoading, reporte, paintSvg, enabled, svgEl]);
};