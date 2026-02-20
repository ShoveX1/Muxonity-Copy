import { useCallback, useMemo, useRef, useState } from 'react';
import type { AvanceReporte, HabitacionConCables } from '../types/types';

interface UseSelectorHabitacionProps {
  reporte: AvanceReporte | undefined;
  offset: number;
  objectRef: React.RefObject<HTMLObjectElement | null>;
  isPanning: boolean;
  onPanMouseMove: (e: MouseEvent) => void;
  onPanMouseLeave: () => void;
}

type Pos = { x: number; y: number };

export const useSelectorHabitacion = ({
  reporte,
  offset,
  objectRef,
  isPanning,
  onPanMouseMove,
  onPanMouseLeave,
}: UseSelectorHabitacionProps) => {
  const habitacionesMap = useMemo(() => {
    const map = new Map<string, HabitacionConCables>();
    if (!reporte) return map;
    reporte.forEach((piso) => {
      piso.habitaciones.forEach((hab) => {
        const logicalNum = Number(hab.numero);
        if (Number.isNaN(logicalNum)) return;
        map.set(String(logicalNum), hab);
      });
    });
    return map;
  }, [reporte]);

  const [selectedBaseId, setSelectedBaseId] = useState<string | null>(null);
  const [hoveredBaseId, setHoveredBaseId] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState<Pos | null>(null);
  const lastInnerPointerRef = useRef<Pos | null>(null);

  const selectedLogicalId =
    selectedBaseId && !Number.isNaN(Number(selectedBaseId)) ? String(Number(selectedBaseId) + offset) : null;
  const hoveredLogicalId =
    hoveredBaseId && !Number.isNaN(Number(hoveredBaseId)) ? String(Number(hoveredBaseId) + offset) : null;

  const selectedHabitacion = selectedLogicalId ? habitacionesMap.get(selectedLogicalId) ?? null : null;
  const hoveredHabitacion = hoveredLogicalId ? habitacionesMap.get(hoveredLogicalId) ?? null : null;

  const recalcTooltipFromLastPointer = useCallback(() => {
    const inner = lastInnerPointerRef.current;
    const obj = objectRef.current;
    if (!inner || !obj) return;
    const r = obj.getBoundingClientRect();
    setTooltipPos({ x: r.left + inner.x, y: r.top + inner.y });
  }, [objectRef]);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      onPanMouseMove(e);

      if (isPanning) {
        if (hoveredBaseId !== null) setHoveredBaseId(null);
        if (tooltipPos !== null) setTooltipPos(null);
        return false;
      }

      const roomBaseId = (e.target as Element | null)?.closest?.('[data-room-base-id]')?.getAttribute('data-room-base-id');
      if (!roomBaseId) {
        if (hoveredBaseId !== null) setHoveredBaseId(null);
        if (tooltipPos !== null) setTooltipPos(null);
        return false;
      }

      setHoveredBaseId(roomBaseId);

      const obj = objectRef.current;
      if (!obj) return true;
      const r = obj.getBoundingClientRect();
      lastInnerPointerRef.current = { x: e.clientX, y: e.clientY };
      setTooltipPos({ x: r.left + e.clientX, y: r.top + e.clientY });
      return true;
    },
    [onPanMouseMove, isPanning, hoveredBaseId, tooltipPos, objectRef],
  );

  const handleMouseLeave = useCallback(() => {
    onPanMouseLeave();
    setHoveredBaseId(null);
    setTooltipPos(null);
  }, [onPanMouseLeave]);

  const handleClick = useCallback(
    (e: MouseEvent) => {
      const target = (e.target as Element | null)?.closest?.('[data-room-base-id]') ?? null;
      if (!target) return null;
      const roomBaseId = target.getAttribute('data-room-base-id');
      if (!roomBaseId) return null;
      setSelectedBaseId(roomBaseId);
      return roomBaseId;
    },
    [],
  );

  const clearSelection = useCallback(() => setSelectedBaseId(null), []);

  return {
    selectedBaseId,
    hoveredBaseId,
    setSelectedBaseId,
    selectedHabitacion,
    hoveredHabitacion,
    tooltipPos,
    handleMouseMove,
    handleMouseLeave,
    handleClick,
    recalcTooltipFromLastPointer,
    clearSelection,
  };
};
