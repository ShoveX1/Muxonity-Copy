import { useRef, useState, useCallback, useEffect } from 'react';

interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

type WheelLikeEvent = WheelEvent | React.WheelEvent;

export const useSvgZoom = (svgEl: SVGSVGElement | null) => {
  // Configuración de límites
  const MIN_ZOOM = 0.5; // Ver la mitad del tamaño original
  const MAX_ZOOM = 6;   // Acercar hasta 6x

  const [zoomLevel, setZoomLevel] = useState(1); // 1 = 100%
  
  // Referencias para el cálculo (No renderizan)
  const viewBoxRef = useRef<ViewBox>({ x: 0, y: 0, w: 0, h: 0 });
  const baseViewBoxRef = useRef<ViewBox>({ x: 0, y: 0, w: 0, h: 0 });
  const isInitialized = useRef(false);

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

    // Fallback si el SVG no tiene viewBox (usamos su tamaño actual)
    const { width, height } = svgEl.getBoundingClientRect();
    const w = width || 1000;
    const h = height || 1000;
    const created = { x: 0, y: 0, w, h };
    svgEl.setAttribute('viewBox', `0 0 ${w} ${h}`);
    return created;
  }, [svgEl]);

  // --- 1. INICIALIZACIÓN ---
  const init = useCallback(() => {
    if (!svgEl || isInitialized.current) return;

    // Intentamos leer el viewBox nativo o usamos el tamaño del contenedor
    const box = ensureViewBox();
    if (!box) return;

    viewBoxRef.current = { ...box };
    baseViewBoxRef.current = { ...box }; // Guardamos la "foto" original para el reset
    isInitialized.current = true;
  }, [svgEl, ensureViewBox]);

  // --- 2. CORE: APLICAR CAMBIOS ---
  const updateViewBox = useCallback(() => {
    if (!svgEl) return;
    const { x, y, w, h } = viewBoxRef.current;
    // Actualizamos el DOM
    svgEl.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
    
    // Calculamos porcentaje para la UI (Base / Actual)
    // Ejemplo: Si el ancho base es 1000 y el actual es 500, estamos al 200% zoom (2x)
    const currentLevel = baseViewBoxRef.current.w / w;
    setZoomLevel(currentLevel);
  }, [svgEl]);

  // Mantener sincronizado el viewBoxRef con el DOM (pan modifica el atributo directamente)
  const syncFromDom = useCallback(() => {
    if (!svgEl) return;
    const box = ensureViewBox();
    if (!box) return;
    viewBoxRef.current = { ...box };
  }, [svgEl, ensureViewBox]);

  // --- 3. ZOOM (RUEDA) ---
  const handleWheel = useCallback((e: WheelLikeEvent) => {
    if (!svgEl) return;

    // Importante: el pan cambia x/y en el DOM, así que sincronizamos antes de calcular
    syncFromDom();
    
    // Evitamos scroll de la página solo si estamos dentro del mapa
    // (Opcional: puedes quitarlo si prefieres scroll normal con teclas)
    e.preventDefault(); 

    const rect = svgEl.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Factor: Hacia arriba (negativo) = Acercar (0.9x size), Hacia abajo = Alejar (1.1x size)
    const factor = e.deltaY < 0 ? 0.9 : 1.1;

    // Pre-cálculo de nuevo tamaño
    const newW = viewBoxRef.current.w * factor;
    const newH = viewBoxRef.current.h * factor;

    // Validación de límites
    const nextZoomLevel = baseViewBoxRef.current.w / newW;
    if (nextZoomLevel < MIN_ZOOM || nextZoomLevel > MAX_ZOOM) return;

    // Matemática de Google Maps (Zoom hacia el cursor)
    // 1. Convertir mouse screen -> mouse SVG world
    const mouseSvgX = viewBoxRef.current.x + (mouseX / rect.width) * viewBoxRef.current.w;
    const mouseSvgY = viewBoxRef.current.y + (mouseY / rect.height) * viewBoxRef.current.h;

    // 2. Ajustar origen (x,y) para que el punto bajo el mouse se mantenga quieto
    viewBoxRef.current.x = mouseSvgX - (mouseX / rect.width) * newW;
    viewBoxRef.current.y = mouseSvgY - (mouseY / rect.height) * newH;
    viewBoxRef.current.w = newW;
    viewBoxRef.current.h = newH;

    requestAnimationFrame(updateViewBox);
  }, [svgEl, syncFromDom, updateViewBox]);

  // --- 4. CONTROLES MANUALES (BOTONES) ---
  const zoomIn = () => applyZoomCenter(0.8);  // Reducir ViewBox = Zoom In
  const zoomOut = () => applyZoomCenter(1.25); // Aumentar ViewBox = Zoom Out
  
  const applyZoomCenter = (factor: number) => {
    if (!svgEl) return;
    syncFromDom();

    const newW = viewBoxRef.current.w * factor;
    const newH = viewBoxRef.current.h * factor;
    const nextZoom = baseViewBoxRef.current.w / newW;

    if (nextZoom < MIN_ZOOM || nextZoom > MAX_ZOOM) return;

    // Zoom al centro exacto
    const cx = viewBoxRef.current.x + viewBoxRef.current.w / 2;
    const cy = viewBoxRef.current.y + viewBoxRef.current.h / 2;

    viewBoxRef.current.x = cx - newW / 2;
    viewBoxRef.current.y = cy - newH / 2;
    viewBoxRef.current.w = newW;
    viewBoxRef.current.h = newH;
    
    requestAnimationFrame(updateViewBox);
  };

  // --- 5. ZOOM A UN ELEMENTO (CUANDO SE SELECCIONA) ---
  const zoomToElement = useCallback((elementId: string, opts?: { padding?: number; zoomLevel?: number }) => {
    if (!svgEl) return;
    init();
    syncFromDom();

    const el = svgEl.getElementById(elementId) as SVGGraphicsElement | null;
    if (!el) return;

    const rect = svgEl.getBoundingClientRect();
    const viewportRatio = rect.width / Math.max(1, rect.height);

    let targetW: number;
    let targetH: number;

    // --- A) Centro + tamaño del elemento (robusto con transforms) ---
    // En SVGs complejos (grupos transformados/rotados), getBBox() puede estar en un user-space distinto
    // y el centrado se "corre". Usamos getBoundingClientRect() (screen-space) y lo convertimos a SVG-space.
    const elRect = el.getBoundingClientRect();
    if (elRect.width <= 0 || elRect.height <= 0) return;

    const ctm = svgEl.getScreenCTM();
    if (!ctm) return;

    const centerScreenX = elRect.left + elRect.width / 2;
    const centerScreenY = elRect.top + elRect.height / 2;

    const inv = ctm.inverse();
    const svgCenter = new DOMPoint(centerScreenX, centerScreenY).matrixTransform(inv);
    const cx = svgCenter.x;
    const cy = svgCenter.y;

    // Convertimos tamaño screen(px) -> svg(units) usando el viewBox actual (sincronizado arriba).
    const unitsPerPxX = viewBoxRef.current.w / Math.max(1, rect.width);
    const unitsPerPxY = viewBoxRef.current.h / Math.max(1, rect.height);
    const bboxW = elRect.width * unitsPerPxX;
    const bboxH = elRect.height * unitsPerPxY;

    // Si llega zoomLevel, hacemos zoom fijo (ej 1.5 = 150%) y centramos el elemento.
    if (opts?.zoomLevel != null) {
      const desired = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, opts.zoomLevel));
      targetW = baseViewBoxRef.current.w / desired;
      targetH = baseViewBoxRef.current.h / desired;
    } else {
      const padding = Math.max(0, opts?.padding ?? 0.25); // 25% por defecto

      // Expandimos el bbox para dejar margen (2 lados)
      const padX = bboxW * padding;
      const padY = bboxH * padding;
      targetW = bboxW + padX * 2;
      targetH = bboxH + padY * 2;
    }

    // Ajustar al aspect ratio del viewport para evitar recortes
    const targetRatio = targetW / Math.max(1e-6, targetH);

    if (targetRatio > viewportRatio) {
      // Muy ancho -> aumentar altura
      targetH = targetW / viewportRatio;
    } else {
      // Muy alto -> aumentar ancho
      targetW = targetH * viewportRatio;
    }

    // Clamps por límites de zoom
    const minW = baseViewBoxRef.current.w / MAX_ZOOM;
    const maxW = baseViewBoxRef.current.w / MIN_ZOOM;
    if (targetW < minW) {
      const scale = minW / targetW;
      targetW = minW;
      targetH *= scale;
    } else if (targetW > maxW) {
      const scale = maxW / targetW;
      targetW = maxW;
      targetH *= scale;
    }

    viewBoxRef.current.x = cx - targetW / 2;
    viewBoxRef.current.y = cy - targetH / 2;
    viewBoxRef.current.w = targetW;
    viewBoxRef.current.h = targetH;

    requestAnimationFrame(updateViewBox);
  }, [svgEl, init, syncFromDom, updateViewBox]);

  const reset = () => {
    viewBoxRef.current = { ...baseViewBoxRef.current };
    requestAnimationFrame(updateViewBox);
  };

  useEffect(() => {
    // Si cambia el SVG embebido, re-inicializamos refs
    isInitialized.current = false;
    const timer = setTimeout(init, 50); // Pequeño delay para asegurar montaje
    return () => clearTimeout(timer);
  }, [init, svgEl]);

  return {
    handleWheel,
    zoomIn,
    zoomOut,
    reset,
    zoomLevel,
    zoomToElement,
  };
};