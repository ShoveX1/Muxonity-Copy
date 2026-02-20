import { useEffect, useRef, useState, useCallback} from 'react';
import hotelSvgUrl from '@/assets/hotel_ids_calidad_mejorada.svg?url';
import { ChevronDown } from 'lucide-react';
import { useAvanceObra } from '../hooks/useAvanceObra';
import { applyLayerVisibility } from '../hooks/controlCapas';
import { useCablesPainter } from '../hooks/useCablesPainter';
import { useCablesPasilloPainter } from '../hooks/useCablesPasilloPainter';
import { useAvanceObraCctv } from '../hooks/useAvanceObraCctv';
import { useAvanceObraWifi } from '../hooks/useAvanceObraWifi';
import { useSelectorPasillo } from '../hooks/useSelectorPasillo';
import { useSelectorHabitacion } from '../hooks/useSelectorHabitacion';
import { useSvgZoom } from '../hooks/useSvgZoom';
import { useSvgControls } from '../hooks/useSvgControls';
import { useControlPisos, type FloorSel } from '../hooks/useControlPisos';
import HabitacionTooltip from '../components/habitacionTooltip';
import HabitacionModal from '../components/habitacionModal';
import PasilloTooltip from '../components/pasilloTooltip';
import PasilloModal from '../components/pasilloModal';
import { Leyenda } from '../components/leyenda';

const ControlButton = ({ onClick, text }: { onClick: () => void; text: string }) => (
  <button
    onClick={(e) => {
      e.stopPropagation();
      onClick();
    }}
    className="w-10 h-10 mb-2 bg-white rounded-lg shadow-md border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 active:scale-95 transition-all flex items-center justify-center select-none"
  >
    {text}
  </button>
);

type Layer = 'UTP' | 'CCTV' | 'WI-FI';

export const CablesPlano = ({
  activeLayer = ['UTP'],
  selectedFloor,
  onFloorChange,
  orientation = 'ALL',
}: {
  activeLayer?: Layer[];
  selectedFloor?: FloorSel;
  onFloorChange?: (p: FloorSel) => void;
  orientation?: 'ALL' | 'WEST' | 'EAST';
}) => {
    const { data: reporte, isLoading } = useAvanceObra();
    const { data: avanceCctv } = useAvanceObraCctv();
    const { data: avanceWifi } = useAvanceObraWifi();
    const containerRef = useRef<HTMLDivElement | null>(null);
    const objectRef = useRef<HTMLObjectElement | null>(null);
    const [svgEl, setSvgEl] = useState<SVGSVGElement | null>(null);
    const dragStartRef = useRef<{ x: number; y: number } | null>(null);
    const didDragRef = useRef(false);

    // Control de pisos
    const {
      activePiso,
      offset,
      isAllSelected,
      isFloorMenuOpen,
      floorMenuRef,
      changePiso: changePisoBase,
      setIsFloorMenuOpen,
      activePisoForPasillos,
    } = useControlPisos({
      selectedFloor,
      onFloorChange,
    });

    // Selector de pasillos (CCTV / WIFI)
    const {
      selectedCable: selectedPasillo,
      hoveredCable: hoveredPasillo,
      tooltipPos: pasilloTooltipPos,
      handleMouseMove: handlePasilloMouseMove,
      handleMouseLeave: handlePasilloMouseLeave,
      handleClick: handlePasilloClick,
      clearSelection: clearPasilloSelection,
    } = useSelectorPasillo({
      activeLayer: activeLayer.filter((l): l is 'CCTV' | 'WI-FI' => l === 'CCTV' || l === 'WI-FI'),
      avanceCctv,
      avanceWifi,
      objectRef,
      activePiso: activePisoForPasillos,
    });

    // 2. ZOOM (solo zoom)
    const { 
        handleWheel,
        zoomIn, zoomOut, reset, zoomLevel,
        zoomToElement,
    } = useSvgZoom(svgEl);

    // 3. PAN (solo pan)
    const {
      handleMouseDown,
      handleMouseMove: handlePanMouseMove,
      handleMouseUp,
      handleMouseLeave: handlePanMouseLeave,
      isPanning,
    } = useSvgControls(svgEl, containerRef);

    // 3b. Selector de habitaciones
    const selectorHabitacion = useSelectorHabitacion({
      reporte,
      offset,
      objectRef,
      isPanning,
      onPanMouseMove: handlePanMouseMove,
      onPanMouseLeave: handlePanMouseLeave,
    });

    // Wrapper para changePiso que también limpia la selección
    const changePiso = useCallback(
      (piso: number) => {
        changePisoBase(piso);
        selectorHabitacion.clearSelection();
      },
      [changePisoBase, selectorHabitacion],
    );

    const selectedBaseId = selectorHabitacion.selectedBaseId;
    const hoveredBaseId = selectorHabitacion.hoveredBaseId;
    const tooltipPos = selectorHabitacion.tooltipPos;
    const selectedHabitacion = selectorHabitacion.selectedHabitacion;
    const hoveredHabitacion = selectorHabitacion.hoveredHabitacion;

    // 1. PINTOR (Solo pinta, ya no selecciona)
    useCablesPainter({
        svgEl,
        reporte,
        isLoading,
        selectedId: selectedBaseId,
        hoveredId: hoveredBaseId,
        activePiso,
        offset,
        enabled: activeLayer.includes('UTP'),
        orientation,
    });

    // 1b. PINTOR CCTV (solo iconos CCTV por numero_cable)
    useCablesPasilloPainter({
      svgEl,
      data: avanceCctv,
      activePiso: activePisoForPasillos,
      enabled: activeLayer.includes('CCTV'),
      layer: 'CCTV',
      orientation,
    });

    // 1c. PINTOR WIFI (solo iconos Wi-Fi por numero_cable)
    useCablesPasilloPainter({
      svgEl,
      data: avanceWifi,
      activePiso: activePisoForPasillos,
      enabled: activeLayer.includes('WI-FI'),
      layer: 'WI-FI',
      orientation,
    });

    // 4. LÓGICA DE SELECCIÓN (Centralizada aquí) 🎯
    const handleSvgClick = useCallback((e: MouseEvent) => {
        if (isPanning) return;
        if (didDragRef.current) {
          didDragRef.current = false;
          return;
        }

        const roomBaseId = selectorHabitacion.handleClick(e);
        if (roomBaseId) {
          zoomToElement(roomBaseId, { zoomLevel: 2.3 });
          return;
        }
        // Click en fondo: no limpiamos selección
    }, [isPanning, zoomToElement, selectorHabitacion]);

    const handleSvgMouseMove = useCallback((e: MouseEvent) => {
      selectorHabitacion.handleMouseMove(e);

      if (isPanning) {
        handlePasilloMouseLeave();
        return;
      }

      handlePasilloMouseMove(e);
    }, [selectorHabitacion, isPanning, handlePasilloMouseMove, handlePasilloMouseLeave]);

    // Si el usuario scrollea/resizea sin mover el mouse, el <object> se mueve pero no hay mousemove.
    // Recalculamos el tooltip con el último punto interno.
    useEffect(() => {
      const onUpdate = () => {
        selectorHabitacion.recalcTooltipFromLastPointer();
      };

      window.addEventListener('scroll', onUpdate, true);
      window.addEventListener('resize', onUpdate);
      return () => {
        window.removeEventListener('scroll', onUpdate, true);
        window.removeEventListener('resize', onUpdate);
      };
    }, [selectorHabitacion]);

    const handleSvgMouseLeave = useCallback(() => {
      handlePanMouseLeave();
      selectorHabitacion.handleMouseLeave();
      handlePasilloMouseLeave();
    }, [handlePanMouseLeave, selectorHabitacion, handlePasilloMouseLeave]);

    const handleObjectLoad = useCallback(() => {
      const doc = objectRef.current?.contentDocument ?? null;
      const svg = (doc?.querySelector('svg') as SVGSVGElement | null) ?? null;
      setSvgEl(svg);
    }, []);

    // Control de capas (visibilidad de iconos CCTV/WI-FI en el SVG)
    useEffect(() => {
      applyLayerVisibility(svgEl, activeLayer);
    }, [svgEl, activeLayer]);

    // Con <object>, los eventos dentro del SVG NO se manejan bien con handlers de React en el contenedor,
    // así que los registramos directamente en el SVG embebido.
    useEffect(() => {
      if (!svgEl) return;

      const onWheel = (e: WheelEvent) => handleWheel(e as unknown as React.WheelEvent);
      const onMouseDown = (e: MouseEvent) => {
        didDragRef.current = false;
        dragStartRef.current = { x: e.clientX, y: e.clientY };
        handleMouseDown(e as unknown as React.MouseEvent);
      };
      const onMouseMove = (e: MouseEvent) => handleSvgMouseMove(e);
      const onMouseMoveWrapper = (e: MouseEvent) => {
        // Si el mouse se movió un poco con botón presionado, marcamos como arrastre para suprimir click
        if (dragStartRef.current && (e.buttons & 1) === 1) {
          const dx = e.clientX - dragStartRef.current.x;
          const dy = e.clientY - dragStartRef.current.y;
          if ((dx * dx + dy * dy) > 16) didDragRef.current = true; // umbral ~4px
        }
        onMouseMove(e);
      };
      const onMouseUp = () => {
        dragStartRef.current = null;
        handleMouseUp();
      };
      const onMouseLeave = () => {
        dragStartRef.current = null;
        handleSvgMouseLeave();
      };
      const onClick = (e: MouseEvent) => {
        if (isPanning) return;
        if (didDragRef.current) {
          didDragRef.current = false;
          return;
        }
        const pasilloId = handlePasilloClick(e);
        if (pasilloId) {
          zoomToElement(pasilloId, { zoomLevel: 2.3 });
          return;
        }
        handleSvgClick(e);
      };

      svgEl.addEventListener('wheel', onWheel, { passive: false });
      svgEl.addEventListener('mousedown', onMouseDown);
      svgEl.addEventListener('mousemove', onMouseMoveWrapper);
      svgEl.addEventListener('mouseup', onMouseUp);
      svgEl.addEventListener('mouseleave', onMouseLeave);
      svgEl.addEventListener('click', onClick);

      return () => {
        svgEl.removeEventListener('wheel', onWheel);
        svgEl.removeEventListener('mousedown', onMouseDown);
        svgEl.removeEventListener('mousemove', onMouseMoveWrapper);
        svgEl.removeEventListener('mouseup', onMouseUp);
        svgEl.removeEventListener('mouseleave', onMouseLeave);
        svgEl.removeEventListener('click', onClick);
      };
    }, [
      svgEl,
      handleWheel,
      handleMouseDown,
      handleMouseUp,
      handleSvgMouseLeave,
      handleSvgMouseMove,
      handleSvgClick,
      handlePasilloClick,
      zoomToElement,
      isPanning,
      didDragRef,
    ]);

    if (isLoading) return <div className="p-10 text-center animate-pulse">Loading...</div>;

    return (
        <div className="w-full h-full bg-white flex flex-col p-4">
            <div 
                ref={containerRef}
                className="relative w-full flex-1 bg-white shadow-lg overflow-hidden"
                style={{ cursor: isPanning ? 'grabbing' : 'grab', touchAction: 'none' }}
            >
                <object
                  ref={objectRef}
                  data={hotelSvgUrl}
                  type="image/svg+xml"
                  onLoad={handleObjectLoad}
                  className="w-full h-full"
                  aria-label="Plano del hotel"
                />

                {/* Controles Flotantes... */}
                <div className="absolute bottom-6 right-6 flex flex-col items-end z-20">
                     <div className="mb-3 px-3 py-1 bg-slate-800/80 backdrop-blur text-white text-xs font-bold rounded-full">
                        {Math.round(zoomLevel * 100)}%
                    </div>
                    <ControlButton onClick={zoomIn} text="+" />
                    <ControlButton onClick={zoomOut} text="−" />
                    <ControlButton onClick={reset} text="⟲" />
                </div>

                {/* Botones rápidos de piso (izquierda) */}
                <div className="absolute top-5 left-5 z-20 flex flex-col gap-1.5 select-none pointer-events-auto">
                  <button
                    key="todos"
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onFloorChange?.('ALL');
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold border shadow-sm transition-colors text-left ${
                      isAllSelected
                        ? 'bg-slate-800 text-white border-slate-800'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    All
                  </button>
                  {[1, 2, 3, 4].map((p) => {
                    const disabled = p === 1;
                    const isActive = isAllSelected || activePiso === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        disabled={disabled}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (disabled) return;
                          changePiso(p);
                        }}
                        className={`px-2.5 py-1 rounded-md text-xs font-bold border shadow-sm transition-colors text-left ${
                          disabled
                            ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                            : isActive
                              ? 'bg-slate-800 text-white border-slate-800'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        Floor {p}
                      </button>
                    );
                  })}
                </div>

                {/* Selector de piso (dropdown) a la derecha */}
                <div
                  ref={floorMenuRef}
                  className="absolute top-5 right-5 z-20 select-none pointer-events-auto"
                >
                  <div className="relative">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsFloorMenuOpen((v) => !v);
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold border shadow-sm transition-colors ${
                        isFloorMenuOpen
                          ? 'bg-slate-800 text-white border-slate-800'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                      aria-haspopup="menu"
                      aria-expanded={isFloorMenuOpen}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span>{isAllSelected ? 'All floors' : `Floor ${activePiso}`}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            isFloorMenuOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </span>
                    </button>

                    {isFloorMenuOpen && (
                      <div className="absolute mt-1.5 right-0 w-28 bg-white rounded-lg border border-slate-200 shadow-lg p-1.5 flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onFloorChange?.('ALL');
                            setIsFloorMenuOpen(false);
                          }}
                          className={`px-2.5 py-1 rounded-md text-xs font-bold border shadow-sm transition-colors text-left ${
                            isAllSelected
                              ? 'bg-slate-800 text-white border-slate-800'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          All
                        </button>
                        {[1, 2, 3, 4].map((p) => {
                          const disabled = p === 1;
                          const isActive = isAllSelected || activePiso === p;
                          return (
                            <button
                              key={p}
                              type="button"
                              disabled={disabled}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (disabled) return;
                                changePiso(p);
                                setIsFloorMenuOpen(false);
                              }}
                              className={`px-2.5 py-1 rounded-md text-xs font-bold border shadow-sm transition-colors text-left ${
                                disabled
                                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                  : isActive
                                    ? 'bg-slate-800 text-white border-slate-800'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              Floor {p}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Leyenda como overlay para no romper el layout del SVG */}
                <div className="absolute bottom-6 left-6 z-20 pointer-events-none select-none">
                  <Leyenda />
                </div>

                <HabitacionModal
                  habitacion={selectedHabitacion}
                  onClose={selectorHabitacion.clearSelection}
                  boundsRef={containerRef}
                />

                <HabitacionTooltip
                  habitacion={hoveredHabitacion}
                  position={tooltipPos}
                  isVisible={Boolean(hoveredHabitacion && tooltipPos && !isPanning)}
                />

                <PasilloModal cable={selectedPasillo} onClose={clearPasilloSelection} />
                <PasilloTooltip
                  cable={hoveredPasillo}
                  position={pasilloTooltipPos}
                  isVisible={Boolean(hoveredPasillo && pasilloTooltipPos && !isPanning)}
                />
                
            </div>

            
        </div>
    );
};