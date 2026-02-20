import { useRef, useState, useCallback, useEffect } from 'react';

interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

type MouseLikeEvent = MouseEvent | React.MouseEvent;

export const useSvgControls = (
  svgEl: SVGSVGElement | null,
  containerRef: React.RefObject<HTMLDivElement | null>,
) => {
  const [isPanning, setIsPanning] = useState(false);
  const isPanningRef = useRef(false);
  
  const panStartRef = useRef<{ x: number; y: number } | null>(null);
  const panStartViewBoxRef = useRef<ViewBox | null>(null);

  const parseViewBox = (attr: string | null): ViewBox | null => {
    if (!attr) return null;
    const parts = attr.split(/[\s,]+/).map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return null;
    const [x, y, w, h] = parts;
    return { x, y, w, h };
  };

  const ensureViewBox = useCallback((): ViewBox | null => {
    if (!svgEl) return null;
    const existing = parseViewBox(svgEl.getAttribute('viewBox'));
    if (existing) return existing;

    const { width, height } = svgEl.getBoundingClientRect();
    const w = width || 1000;
    const h = height || 1000;
    const created = { x: 0, y: 0, w, h };
    svgEl.setAttribute('viewBox', `0 0 ${w} ${h}`);
    return created;
  }, [svgEl]);

  // 3. Manejadores de Eventos (Mouse Down / Start)
  const handleMouseDown = useCallback((e: MouseLikeEvent) => {
    // Solo permitimos pan con clic izquierdo (button 0)
    if (e.button !== 0) return;

    // Tomamos el viewBox actual del DOM (zoom/pan/otros lo modifican)
    const vb = ensureViewBox();
    if (!vb) return;
    
    isPanningRef.current = true;
    setIsPanning(true);
    panStartRef.current = { x: e.clientX, y: e.clientY };
    panStartViewBoxRef.current = vb;
    
    // Cambiamos cursor a "agarrando"
    if (containerRef.current) containerRef.current.style.cursor = 'grabbing';
  }, [containerRef, ensureViewBox]);

  // 4. Manejadores de Eventos (Mouse Move / Drag)
  const handleMouseMove = useCallback((e: MouseLikeEvent) => {
    if (!isPanningRef.current || !panStartRef.current || !panStartViewBoxRef.current || !svgEl) return;
    e.preventDefault();

    // --- MATEMÁTICA DEL PANNING (usando el viewBox del inicio del drag) ---
    const dxPx = e.clientX - panStartRef.current.x;
    const dyPx = e.clientY - panStartRef.current.y;

    const { width: svgW, height: svgH } = svgEl.getBoundingClientRect();
    const startVb = panStartViewBoxRef.current;
    const scaleX = startVb.w / (svgW || 1);
    const scaleY = startVb.h / (svgH || 1);

    const nextX = startVb.x - dxPx * scaleX;
    const nextY = startVb.y - dyPx * scaleY;

    requestAnimationFrame(() => {
      svgEl.setAttribute('viewBox', `${nextX} ${nextY} ${startVb.w} ${startVb.h}`);
    });
  }, [svgEl]);

  // 5. Manejadores de Eventos (Mouse Up / End)
  const handleMouseUp = useCallback(() => {
    isPanningRef.current = false;
    setIsPanning(false);
    panStartRef.current = null;
    panStartViewBoxRef.current = null;
    if (containerRef.current) containerRef.current.style.cursor = 'grab';
  }, [containerRef]);

  // Si cambia el SVG embebido mientras se estaba panning, limpiamos estado
  useEffect(() => {
    isPanningRef.current = false;
    // Este setState es intencional: sincroniza el estado React con el "sistema externo" (el SVG embebido cambió).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsPanning(false);
    panStartRef.current = null;
    panStartViewBoxRef.current = null;
  }, [svgEl]);

  return {
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleMouseLeave: handleMouseUp, // Si el mouse se sale, soltamos
    isPanning
  };
};