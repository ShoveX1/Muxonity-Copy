import { useState, useMemo, useRef, useEffect, useCallback } from 'react';

export type FloorSel = 2 | 3 | 4 | 'ALL';

interface UseControlPisosProps {
  selectedFloor?: FloorSel;
  onFloorChange?: (p: FloorSel) => void;
  clearSelection?: () => void;
}

export const useControlPisos = ({
  selectedFloor,
  onFloorChange,
  clearSelection,
}: UseControlPisosProps = {}) => {
  const [activePiso, setActivePiso] = useState<number>(2);
  const offset = useMemo(() => (activePiso - 2) * 100, [activePiso]); // piso2=0, piso3=100, piso4=200
  const [isFloorMenuOpen, setIsFloorMenuOpen] = useState(false);
  const floorMenuRef = useRef<HTMLDivElement | null>(null);
  const clearSelectionRef = useRef<(() => void) | undefined>(clearSelection);

  // Actualizar el ref cuando clearSelection cambie
  useEffect(() => {
    clearSelectionRef.current = clearSelection;
  }, [clearSelection]);

  const isAllSelected = selectedFloor === 'ALL';

  const changePiso = useCallback(
    (piso: number) => {
      if (piso !== activePiso) {
        setActivePiso(piso);
        clearSelectionRef.current?.();
      }
      setIsFloorMenuOpen(false);
      onFloorChange?.(piso as FloorSel);
    },
    [activePiso, onFloorChange],
  );

  // Sincronizar con selectedFloor prop
  useEffect(() => {
    if (!selectedFloor) return;
    if (selectedFloor === 'ALL') return;
    if (selectedFloor !== activePiso) {
      setActivePiso(selectedFloor);
      clearSelectionRef.current?.();
    }
  }, [selectedFloor, activePiso]);

  // Cerrar el dropdown al hacer click fuera
  useEffect(() => {
    if (!isFloorMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      const el = floorMenuRef.current;
      if (!el) return;
      if (e.target instanceof Node && !el.contains(e.target)) {
        setIsFloorMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [isFloorMenuOpen]);

  // Para pasillos: usar 'ALL' si está seleccionado, sino el piso activo
  const activePisoForPasillos: number | 'ALL' = isAllSelected ? 'ALL' : activePiso;

  return {
    activePiso,
    offset,
    isAllSelected,
    isFloorMenuOpen,
    floorMenuRef,
    changePiso,
    setIsFloorMenuOpen,
    activePisoForPasillos,
  };
};
