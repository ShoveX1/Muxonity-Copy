import { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Ban } from 'lucide-react';
import type { HabitacionConCables, Cable } from '@/features/avance-obra/types/types';
import { useQueryClient } from '@tanstack/react-query';
import type { AvanceReporte } from '@/features/avance-obra/types/types';
import { useBloqueoHabitacion } from '../hooks/useBloqueoHabitacion';
import { api } from '@/lib/axios';

interface Props {
  habitacion: HabitacionConCables | null;
  onClose: () => void;
  boundsRef?: React.RefObject<HTMLElement | null>;
}

export default function HabitacionModal({ habitacion, onClose }: Props) {
  const queryClient = useQueryClient();

  const updateHabitacionInReporte = useCallback((
    old: AvanceReporte | undefined,
    numeroHabitacion: string,
    updater: (h: HabitacionConCables) => HabitacionConCables,
  ): AvanceReporte | undefined => {
    if (!old) return old;
    return old.map((piso) => ({
      ...piso,
      habitaciones: (piso.habitaciones ?? []).map((h) =>
        String(h.numero) === String(numeroHabitacion) ? updater(h) : h,
      ),
    }));
  }, []);

  // --- 1. ESTADO DE DATOS (Lógica de Negocio) ---
  type ToggleField = 'instalacion' | 'certificacion' | 'terminacion' | 'inspeccion';
  const [cables, setCables] = useState<Cable[]>([]);
  
  // Estado para bloqueo individual de cada cable
  const [cableBloqueos, setCableBloqueos] = useState<Map<number, { bloqueo: string | null; observaciones: string; enabled: boolean }>>(new Map());

  // Estado para bloqueo de la habitación (manual)
  const [roomBlockEditor, setRoomBlockEditor] = useState<{
    bloqueo: string | null;
    observaciones: string;
    enabled: boolean;
  }>({ bloqueo: null, observaciones: '', enabled: false });

  // Estado original para poder revertir cambios
  const originalCablesRef = useRef<Cable[]>([]);
  const originalBloqueosRef = useRef<Map<number, { bloqueo: string | null; observaciones: string }>>(new Map());
  const originalRoomBlockRef = useRef<{ bloqueo: string | null; observaciones: string }>({ bloqueo: null, observaciones: '' });
  const [hasChanges, setHasChanges] = useState(false);
  const [savingChanges, setSavingChanges] = useState(false);

  // Sincronizar estado local cuando cambia la prop habitacion
  useEffect(() => {
    if (habitacion) {
      const habitacionCables = habitacion.cables;
      setCables(habitacionCables);
      
      // Guardar estado original
      originalCablesRef.current = habitacionCables.map(c => ({
        ...c,
        instalacion: Boolean(c.instalacion),
        certificacion: Boolean(c.certificacion),
        terminacion: Boolean(c.terminacion),
        inspeccion: Boolean(c.inspeccion),
      }));
      
      // Inicializar bloqueos de cables y guardar estado original
      const bloqueosMap = new Map<number, { bloqueo: string | null; observaciones: string; enabled: boolean }>();
      const originalBloqueosMap = new Map<number, { bloqueo: string | null; observaciones: string }>();
      
      habitacionCables.forEach((cable) => {
        bloqueosMap.set(cable.id, {
          bloqueo: cable.bloqueo || null,
          observaciones: cable.observaciones || '',
          enabled: !!cable.bloqueo, // Mantener abierto si hay bloqueo activo
        });
        originalBloqueosMap.set(cable.id, {
          bloqueo: cable.bloqueo || null,
          observaciones: cable.observaciones || '',
        });
      });
      
      setCableBloqueos(bloqueosMap);
      originalBloqueosRef.current = originalBloqueosMap;

      // Inicializar bloqueo manual de habitación
      const mainRoomBlock = habitacion.bloqueo?.[0];
      const roomBlockData = {
        bloqueo: mainRoomBlock?.nombre || null,
        observaciones: mainRoomBlock?.observaciones || '',
        enabled: false,
      };
      setRoomBlockEditor(roomBlockData);
      originalRoomBlockRef.current = {
        bloqueo: roomBlockData.bloqueo,
        observaciones: roomBlockData.observaciones,
      };

      setHasChanges(false);
    }
  }, [habitacion?.numero]); // Solo depender del número de habitación

  // Hook de bloqueos
  const {
    bloqueos: roomBloqueos,
    setBloqueos: setRoomBloqueos,
    actualizarBloqueoHabitacionAutomatico,
  } = useBloqueoHabitacion({
    habitacion,
    updateHabitacionInReporte,
  });

  const isRoomBlocked = roomBloqueos.some(b => b.nombre && ['blocked', 'bloqueo'].includes(b.nombre.toLowerCase()));
  const isRoomRework = roomBloqueos.some(b => b.nombre && ['rework', 'mantenimiento'].includes(b.nombre.toLowerCase()));

  // Cada cable tiene 4 "tareas": instalación, certificación, terminación, inspección.
  const tareasResumen = useMemo(() => {
    const total = (cables?.length ?? 0) * 4;
    const completadas = (cables ?? []).reduce((acc, c) => {
      return (
        acc +
        (c.instalacion ? 1 : 0) +
        (c.certificacion ? 1 : 0) +
        (c.terminacion ? 1 : 0) +
        (c.inspeccion ? 1 : 0)
      );
    }, 0);
    return { total, completadas };
  }, [cables]);

  const fechaKeyByField: Record<ToggleField, keyof Cable> = {
    instalacion: 'fecha_instalacion',
    certificacion: 'fecha_certificacion',
    terminacion: 'fecha_terminacion',
    inspeccion: 'fecha_inspeccion',
  };
  const hoyISO = () => new Date().toISOString().slice(0, 10);

  const toggleCampo = (cable: Cable, field: ToggleField) => {
    if (savingChanges) return;
    // No permitir cambios si hay bloqueo
    if (!!cable.bloqueo) return;
    // Reglas UI/negocio:
    // - Para CERT/TERM/INSPECCION primero debe estar instalado.
    if (field !== 'instalacion' && !cable.instalacion) return;
    if (field === 'inspeccion' && (!cable.certificacion || !cable.terminacion)) return;

    const newVal = !cable[field];
    const fechaKey = fechaKeyByField[field];

    // Solo actualizar estado local (sin patch a la API)
    setCables((prev) =>
      prev.map((c) =>
        c.id === cable.id
          ? ({
              ...c,
              [field]: newVal,
              [fechaKey]: newVal ? (c[fechaKey] ?? hoyISO()) : null,
              // Si se apaga CERT o TERM, apagamos ACT en UI (el backend igual lo fuerza)
              ...(field !== 'inspeccion' && !newVal ? { inspeccion: false, fecha_inspeccion: null } : null),
            } as Cable)
          : c,
      ),
    );
  };

  // Función para actualizar bloqueo de un cable individual (solo estado local)
  const updateCableBloqueo = useCallback((
    cableId: number,
    bloqueo: string | null,
    observaciones: string | null,
  ) => {
    if (savingChanges) return;
    
    // Actualizar estado local del cable
    setCables((prev) =>
      prev.map((c) =>
        c.id === cableId
          ? {
              ...c,
              bloqueo: bloqueo,
              observaciones: observaciones || '',
              // Si se activa bloqueo, limpiar todos los campos
              ...(bloqueo ? {
                instalacion: false,
                fecha_instalacion: null,
                certificacion: false,
                fecha_certificacion: null,
                terminacion: false,
                fecha_terminacion: null,
                inspeccion: false,
                fecha_inspeccion: null,
              } : {}),
            }
          : c,
      ),
    );

    // Actualizar estado de bloqueos
    setCableBloqueos((prev) => {
      const newMap = new Map(prev);
      const current = newMap.get(cableId);
      // Mantener el desplegable abierto si hay bloqueo activo, o mantener el estado actual si no hay bloqueo
      const shouldBeEnabled = bloqueo ? true : (current?.enabled ?? false);
      newMap.set(cableId, {
        bloqueo: bloqueo,
        observaciones: observaciones || '',
        enabled: shouldBeEnabled,
      });
      return newMap;
    });
  }, [savingChanges]);

  // Función para verificar si hay cambios
  const checkForChanges = useCallback(() => {
    if (!habitacion) {
      setHasChanges(false);
      return;
    }

    // Verificar cambios en cables
    const hasCableChanges = cables.some((cable) => {
      const original = originalCablesRef.current.find((oc) => oc.id === cable.id);
      if (!original) return false;

      return (
        Boolean(original.instalacion) !== Boolean(cable.instalacion) ||
        Boolean(original.certificacion) !== Boolean(cable.certificacion) ||
        Boolean(original.terminacion) !== Boolean(cable.terminacion) ||
        Boolean(original.inspeccion) !== Boolean(cable.inspeccion) ||
        (original.bloqueo?.toLowerCase() || null) !== (cable.bloqueo?.toLowerCase() || null) ||
        (original.observaciones || '').trim() !== (cable.observaciones || '').trim()
      );
    });

    // Verificar cambios en bloqueos de cables
    const hasBloqueoChanges = Array.from(cableBloqueos.entries()).some(([cableId, bloqueoData]) => {
      const original = originalBloqueosRef.current.get(cableId);
      if (!original) return false;

      return (
        (original.bloqueo?.toLowerCase() || null) !== (bloqueoData.bloqueo?.toLowerCase() || null) ||
        (original.observaciones || '').trim() !== (bloqueoData.observaciones || '').trim()
      );
    });

    // Verificar cambios en bloqueo manual de habitación
    const hasRoomBlockChanges = 
      (originalRoomBlockRef.current.bloqueo?.toLowerCase() || null) !== (roomBlockEditor.bloqueo?.toLowerCase() || null) ||
      (originalRoomBlockRef.current.observaciones || '').trim() !== (roomBlockEditor.observaciones || '').trim();

    setHasChanges(Boolean(hasCableChanges || hasBloqueoChanges || hasRoomBlockChanges));
  }, [habitacion, cables, cableBloqueos, roomBlockEditor]);

  // Verificar cambios automáticamente
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      checkForChanges();
    }, 0);
    return () => clearTimeout(timeoutId);
  }, [checkForChanges]);

  // Función para guardar todos los cambios
  const guardarCambios = useCallback(async () => {
    if (!habitacion) return;
    if (savingChanges) return;
    if (!hasChanges) return;

    try {
      setSavingChanges(true);

      // Guardar cambios de cada cable
      for (const cable of cables) {
        const original = originalCablesRef.current.find((oc) => oc.id === cable.id);
        if (!original) continue;

        const hasFieldChanges =
          Boolean(original.instalacion) !== Boolean(cable.instalacion) ||
          Boolean(original.certificacion) !== Boolean(cable.certificacion) ||
          Boolean(original.terminacion) !== Boolean(cable.terminacion) ||
          Boolean(original.inspeccion) !== Boolean(cable.inspeccion);

        const hasBloqueoChanges =
          (original.bloqueo || null) !== (cable.bloqueo || null) ||
          (original.observaciones || '') !== (cable.observaciones || '');

        if (hasFieldChanges || hasBloqueoChanges) {
          const updates: any = {};

          // Actualizar campos si hay cambios
          if (hasFieldChanges) {
            updates.instalacion = cable.instalacion;
            updates.certificacion = cable.certificacion;
            updates.terminacion = cable.terminacion;
            updates.inspeccion = cable.inspeccion;

            // Calcular fechas
            const hoy = new Date().toISOString().slice(0, 10);
            if (cable.instalacion && !original.fecha_instalacion) {
              updates.fecha_instalacion = hoy;
            } else if (!cable.instalacion) {
              updates.fecha_instalacion = null;
            }

            if (cable.certificacion && !original.fecha_certificacion) {
              updates.fecha_certificacion = hoy;
            } else if (!cable.certificacion) {
              updates.fecha_certificacion = null;
            }

            if (cable.terminacion && !original.fecha_terminacion) {
              updates.fecha_terminacion = hoy;
            } else if (!cable.terminacion) {
              updates.fecha_terminacion = null;
            }

            if (cable.inspeccion && !original.fecha_inspeccion) {
              updates.fecha_inspeccion = hoy;
            } else if (!cable.inspeccion) {
              updates.fecha_inspeccion = null;
            }
          }

          // Actualizar bloqueo si hay cambios
          if (hasBloqueoChanges) {
            updates.bloqueo = cable.bloqueo ? cable.bloqueo.toLowerCase() : null;
            updates.observaciones = cable.observaciones?.trim() || null;
          }

          // Hacer patch solo si hay actualizaciones
          if (Object.keys(updates).length > 0) {
            console.log(`[HabitacionModal] Enviando PATCH para cable ${cable.id}:`, updates);
            const { data } = await api.patch<Cable & { numero_habitacion: string }>(
              `/avance-obra-update/${cable.id}/`,
              updates,
            );

            const { numero_habitacion: _nh, ...updatedCable } = data;
            console.log(`[HabitacionModal] Respuesta API cable ${cable.id}:`, updatedCable);

            // Actualizar estado local con respuesta del servidor
            setCables((prev) =>
              prev.map((c) => (c.id === cable.id ? { ...c, ...updatedCable } : c)),
            );

            // Actualizar caché
            console.log(`[HabitacionModal] Actualizando caché global para habitación ${_nh}`);
            queryClient.setQueryData(['avance-obra'], (old: AvanceReporte | undefined) =>
              updateHabitacionInReporte(old, _nh, (hab) => ({
                ...hab,
                cables: (hab.cables ?? []).map((c) =>
                  c.id === updatedCable.id ? { ...c, ...updatedCable } : c,
                ),
              })),
            );

            // Actualizar estado original
            const originalIndex = originalCablesRef.current.findIndex((oc) => oc.id === cable.id);
            if (originalIndex !== -1) {
              originalCablesRef.current[originalIndex] = {
                ...updatedCable,
                instalacion: Boolean(updatedCable.instalacion),
                certificacion: Boolean(updatedCable.certificacion),
                terminacion: Boolean(updatedCable.terminacion),
                inspeccion: Boolean(updatedCable.inspeccion),
              };
            }

            // Actualizar bloqueos originales
            originalBloqueosRef.current.set(cable.id, {
              bloqueo: updatedCable.bloqueo || null,
              observaciones: updatedCable.observaciones || '',
            });
          }
        }
      }

      // Guardar cambios de bloqueo de habitación (manual)
      const hasRoomBlockChanges = 
        (originalRoomBlockRef.current.bloqueo || null) !== (roomBlockEditor.bloqueo || null) ||
        (originalRoomBlockRef.current.observaciones || '') !== (roomBlockEditor.observaciones || '');

      if (hasRoomBlockChanges) {
        const roomBlockPayload = {
          habitacion_numero: String(habitacion.numero),
          nombre: roomBlockEditor.bloqueo ? (roomBlockEditor.bloqueo.toLowerCase() === 'blocked' ? 'blocked' : 'rework') : null,
          observaciones: roomBlockEditor.observaciones || null,
        };
        console.log('[HabitacionModal] Enviando POST (Upsert) para habitación:', roomBlockPayload);

        // Siempre usamos postBloqueoCable (que ahora es un Upsert en el backend)
        const { data: updated } = await api.post('/bloqueos-cable/', roomBlockPayload);
        
        console.log('[HabitacionModal] Respuesta API habitación:', updated);

        // Actualizar estado local en useBloqueoHabitacion
        setRoomBloqueos(updated.nombre ? [updated] : []);
        
        // Actualizar caché global
        console.log(`[HabitacionModal] Actualizando caché global para habitación ${habitacion.numero} (bloqueo)`);
        queryClient.setQueryData(['avance-obra'], (old: AvanceReporte | undefined) =>
          updateHabitacionInReporte(old, String(habitacion.numero), (hab) => ({
            ...hab,
            bloqueo: updated.nombre ? [updated] : [],
          })),
        );

        originalRoomBlockRef.current = {
          bloqueo: updated.nombre,
          observaciones: updated.observaciones || '',
        };
      } else {
        console.log('[HabitacionModal] No hay cambios manuales en bloqueo de habitación, ejecutando automático...');
        await actualizarBloqueoHabitacionAutomatico(cables);
      }

      // Invalidar estadísticas
      console.log('[HabitacionModal] Invalidando caché de estadísticas...');
      queryClient.invalidateQueries({ queryKey: ['estadisticas-completas'] });

      // Verificación post-guardado para depurar por qué hasChanges se queda en true
      console.log('[HabitacionModal] Verificación post-guardado:', {
        cablesActuales: cables,
        cablesOriginales: originalCablesRef.current,
        bloqueoActual: roomBlockEditor,
        bloqueoOriginal: originalRoomBlockRef.current
      });

      setHasChanges(false);
      alert('Changes saved successfully');
    } catch (error) {
      console.error('Error saving changes:', error);
      alert('Could not save changes');
    } finally {
      setSavingChanges(false);
    }
  }, [
    habitacion,
    cables,
    hasChanges,
    savingChanges,
    roomBlockEditor,
    actualizarBloqueoHabitacionAutomatico,
    updateHabitacionInReporte,
    queryClient,
    setRoomBloqueos,
  ]);

  // Función para descartar cambios
  const descartarCambios = useCallback(() => {
    if (!habitacion) return;

    // Revertir cables al estado original
    setCables(originalCablesRef.current.map((oc) => ({
      ...oc,
      instalacion: Boolean(oc.instalacion),
      certificacion: Boolean(oc.certificacion),
      terminacion: Boolean(oc.terminacion),
      inspeccion: Boolean(oc.inspeccion),
    })));

    // Revertir bloqueos de cables
    const bloqueosMap = new Map<number, { bloqueo: string | null; observaciones: string; enabled: boolean }>();
    originalBloqueosRef.current.forEach((original, cableId) => {
      bloqueosMap.set(cableId, {
        bloqueo: original.bloqueo,
        observaciones: original.observaciones,
        enabled: !!original.bloqueo, // Mantener abierto si hay bloqueo
      });
    });
    setCableBloqueos(bloqueosMap);

    // Revertir bloqueo manual de habitación
    setRoomBlockEditor({
      bloqueo: originalRoomBlockRef.current.bloqueo,
      observaciones: originalRoomBlockRef.current.observaciones,
      enabled: false,
    });

    setHasChanges(false);
  }, [habitacion]);

  // --- 2. ESTADO DE ARRASTRE (Tu lógica visual) ---
  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 20, y: 170 });
  const modalRef = useRef<HTMLDivElement>(null);

  // Refs para arrastre sin lag
  const dragPointerIdRef = useRef<number | null>(null);
  const dragStartMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStartPosRef = useRef<{ x: number; y: number }>({ x: 20, y: 80 });
  const lastDeltaRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });

  useEffect(() => {
    dragStartPosRef.current = position;
  }, [position]);

  const clampToBounds = useCallback((x: number, y: number) => {
    // Ahora el modal vive en un Portal y usa position: fixed,
    // así que lo clamped al viewport completo (siempre visible).
    const modalEl = modalRef.current;
    const padding = 8;

    const modalW = modalEl?.offsetWidth || 288; // w-72
    const modalH = modalEl?.offsetHeight || 320;

    const maxX = Math.max(padding, window.innerWidth - modalW - padding);
    const maxY = Math.max(padding, window.innerHeight - modalH - padding);

    return {
      x: Math.max(padding, Math.min(x, maxX)),
      y: Math.max(padding, Math.min(y, maxY)),
    };
  }, []);

  const applyTransform = useCallback((dx: number, dy: number) => {
    const el = modalRef.current;
    if (!el) return;
    el.style.transform = `translate3d(${dx}px, ${dy}px, 0px)`;
  }, []);

  const resetTransform = useCallback(() => {
    const el = modalRef.current;
    if (!el) return;
    el.style.transform = 'translate3d(0px, 0px, 0px)';
  }, []);

  // Handlers de Pointer Events
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target?.closest?.('[data-drag-handle]')) return;
    if (target.closest('[data-no-drag]')) return;

    dragPointerIdRef.current = e.pointerId;
    setIsDragging(true);
    dragStartMouseRef.current = { x: e.clientX, y: e.clientY };
    dragStartPosRef.current = position;
    lastDeltaRef.current = { dx: 0, dy: 0 };
    modalRef.current?.setPointerCapture?.(e.pointerId);
  }, [position]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      if (dragPointerIdRef.current != null && e.pointerId !== dragPointerIdRef.current) return;

      const dx = e.clientX - dragStartMouseRef.current.x;
      const dy = e.clientY - dragStartMouseRef.current.y;
      const rawX = dragStartPosRef.current.x + dx;
      const rawY = dragStartPosRef.current.y + dy;
      const { x: clampedX, y: clampedY } = clampToBounds(rawX, rawY);
      const finalDx = clampedX - dragStartPosRef.current.x;
      const finalDy = clampedY - dragStartPosRef.current.y;

      lastDeltaRef.current = { dx: finalDx, dy: finalDy };
      applyTransform(finalDx, finalDy);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      if (dragPointerIdRef.current != null && e.pointerId !== dragPointerIdRef.current) return;

      const next = {
        x: dragStartPosRef.current.x + lastDeltaRef.current.dx,
        y: dragStartPosRef.current.y + lastDeltaRef.current.dy,
      };
      setPosition(next);
      dragPointerIdRef.current = null;
      setIsDragging(false);
      resetTransform();
    };

    const handlePointerCancel = () => {
        if (!isDragging) return;
        dragPointerIdRef.current = null;
        setIsDragging(false);
        resetTransform();
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [isDragging, applyTransform, resetTransform, clampToBounds]);

  // Si cambia el tamaño de la ventana, mantenemos el modal dentro del viewport.
  useEffect(() => {
    const onResize = () => {
      const { x, y } = clampToBounds(position.x, position.y);
      if (x !== position.x || y !== position.y) setPosition({ x, y });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [clampToBounds, position.x, position.y]);


  if (!habitacion) return null;
  if (typeof document === 'undefined') return null;

  const modalNode = (
    <div
      ref={modalRef}
      className="fixed z-50 w-72 shadow-2xl rounded-xl overflow-hidden border border-slate-200 bg-white/95 backdrop-blur transition-all animate-in zoom-in-95 duration-200"
      style={{
        left: position.x,
        top: position.y,
        transition: isDragging ? 'none' : undefined,
        willChange: isDragging ? 'transform' : undefined,
        cursor: isDragging ? 'grabbing' : 'default',
      }}
      onPointerDown={handlePointerDown}
    >
      {/* HEADER (Draggable) */}
      <div 
        data-drag-handle
        className="bg-slate-800 text-white px-3 py-1 flex items-center justify-between cursor-grab active:cursor-grabbing select-none"
      >
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-3.5 text-slate-400 inline-flex items-center justify-center">⋮⋮</span>
          <div className="flex items-baseline gap-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-300 leading-none">
              Room
            </h3>
            <span className="text-white text-xs font-bold leading-none">{habitacion.numero}</span>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {/* Botón Guardar */}
          <button
            type="button"
            data-no-drag
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              guardarCambios();
            }}
            disabled={!hasChanges || savingChanges}
            className={`p-1 rounded-full transition-colors ${
              hasChanges && !savingChanges
                ? 'hover:bg-green-500/20 text-green-300'
                : 'opacity-50 cursor-not-allowed text-slate-400'
            }`}
            title={savingChanges ? 'Saving...' : 'Save changes'}
          >
            <span className="w-4 h-4 inline-flex items-center justify-center">✓</span>
          </button>
          
          {/* Botón Descartar */}
          <button
            type="button"
            data-no-drag
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              if (hasChanges) {
                if (window.confirm('Discard all changes?')) {
                  descartarCambios();
                }
              }
            }}
            disabled={!hasChanges || savingChanges}
            className={`p-1 rounded-full transition-colors ${
              hasChanges && !savingChanges
                ? 'hover:bg-red-500/20 text-red-300'
                : 'opacity-50 cursor-not-allowed text-slate-400'
            }`}
            title={hasChanges ? 'Discard changes' : 'No changes'}
          >
            <span className="w-4 h-4 inline-flex items-center justify-center">✕</span>
          </button>
          
          {/* Botón cerrar */}
          <button
            type="button"
            data-no-drag
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              if (hasChanges) {
                if (window.confirm('Close without saving? Changes will be lost.')) {
                  descartarCambios();
                  onClose();
                }
              } else {
                onClose();
              }
            }}
            className="p-1 hover:bg-white/10 rounded-full transition-colors"
          >
            <span className="w-4 h-4 inline-flex items-center justify-center text-white">✕</span>
          </button>
        </div>
      </div>

      {/* BODY (Contenido Interactivo) */}
      <div className="p-3 max-h-[70vh] overflow-y-auto">
        {/* Bloqueo de Habitación */}
        <div className={`mb-4 p-2 rounded-lg border transition-colors ${
          isRoomBlocked || (roomBlockEditor.enabled && roomBlockEditor.bloqueo && ['blocked', 'bloqueo'].includes(roomBlockEditor.bloqueo.toLowerCase())) ? 'bg-rose-50 border-rose-200' : 
          isRoomRework || (roomBlockEditor.enabled && roomBlockEditor.bloqueo && ['rework', 'mantenimiento'].includes(roomBlockEditor.bloqueo.toLowerCase())) ? 'bg-yellow-50 border-yellow-200' : 
          'bg-slate-50 border-slate-200'
        }`}>
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2">
              <Ban className={`w-3.5 h-3.5 ${
                isRoomBlocked ? 'text-rose-500' : 
                isRoomRework ? 'text-yellow-600' : 
                'text-slate-400'
              }`} />
              <h4 className={`text-[11px] font-bold uppercase tracking-wider ${
                isRoomBlocked ? 'text-rose-700' : 
                isRoomRework ? 'text-yellow-700' : 
                'text-slate-600'
              }`}>
                Room Status
              </h4>
            </div>
            <div className="flex items-center gap-2">
              <div className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${
                isRoomBlocked ? 'bg-rose-100 text-rose-700 border-rose-200' : 
                isRoomRework ? 'bg-yellow-100 text-yellow-800 border-yellow-200' : 
                'bg-slate-200 text-slate-600 border-slate-300'
              }`}>
                {isRoomBlocked ? 'BLOCKED' : isRoomRework ? 'REWORK' : 'AVAILABLE'}
              </div>
              
              {/* Botón de Bloqueo de Habitación (estilo cable) */}
              <button
                type="button"
                data-no-drag
                className={`inline-flex items-center gap-1.5 hover:text-white group
                       rounded-sm px-1.5 py-0.5 border transition-all ${
                  ['rework', 'mantenimiento'].includes(roomBlockEditor.bloqueo?.toLowerCase() || '') 
                    ? 'border-yellow-400 bg-yellow-300 hover:bg-yellow-400'
                    : roomBlockEditor.bloqueo 
                      ? 'border-rose-400 bg-rose-300 hover:bg-rose-400'
                      : 'bg-white border-slate-200 hover:bg-rose-400 group-hover:text-white cursor-pointer'
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  setRoomBlockEditor(prev => ({ ...prev, enabled: !prev.enabled }));
                }}
                title={roomBlockEditor.bloqueo ? `Room Block: ${roomBlockEditor.bloqueo}` : 'Add room block'}
              >
                <Ban className={`w-3 h-3 ${
                  ['rework', 'mantenimiento'].includes(roomBlockEditor.bloqueo?.toLowerCase() || '') 
                    ? 'text-yellow-600' 
                    : roomBlockEditor.bloqueo 
                      ? 'text-rose-600' 
                      : 'text-rose-500 group-hover:text-white'
                }`} />
                <span className={`w-3 h-3 border rounded flex items-center justify-center
                  ${['rework', 'mantenimiento'].includes(roomBlockEditor.bloqueo?.toLowerCase() || '') 
                    ? 'border-white bg-yellow-500' 
                    : roomBlockEditor.bloqueo 
                      ? 'border-white bg-rose-500' 
                      : 'border-rose-500 group-hover:border-white'
                  }
                `}>
                  {roomBlockEditor.bloqueo && <span className="text-white font-black text-[8px]">✓</span>}
                </span>
              </button>
            </div>
          </div>
          
          {/* Editor de Bloqueo de Habitación (Sección expandible) */}
          {roomBlockEditor.enabled && (
            <div className="mt-2 pt-2 border-t border-slate-200 animate-in fade-in slide-in-from-top-1 duration-200">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-no-drag
                  className={`inline-flex items-center justify-center gap-2 bg-white rounded-sm p-1.5 border transition-colors
                    ${roomBlockEditor.bloqueo && ['blocked', 'bloqueo'].includes(roomBlockEditor.bloqueo.trim().toLowerCase()) ? 'border-[#00A19A] bg-[#00A19A]/10 text-[#00A19A]' : 'border-slate-200 hover:bg-slate-50 text-slate-600'}
                  `}
                  onClick={(e) => {
                    e.stopPropagation();
                    const isCurrentlyBlocked = roomBlockEditor.bloqueo && ['blocked', 'bloqueo'].includes(roomBlockEditor.bloqueo.trim().toLowerCase());
                    const newStatus = isCurrentlyBlocked ? null : 'blocked';
                    
                    // 1. Actualizar estado de la habitación
                    setRoomBlockEditor(prev => ({ ...prev, bloqueo: newStatus }));
                    
                    // 2. Sincronizar todos los cables
                    setCables(prev => prev.map(c => ({
                      ...c,
                      bloqueo: newStatus,
                      ...(newStatus ? {
                        instalacion: false, fecha_instalacion: null,
                        certificacion: false, fecha_certificacion: null,
                        terminacion: false, fecha_terminacion: null,
                        inspeccion: false, fecha_inspeccion: null
                      } : {})
                    })));

                    // 3. Sincronizar el mapa de bloqueos de cables para la UI
                    setCableBloqueos(prev => {
                      const newMap = new Map(prev);
                      cables.forEach(c => {
                        const current = newMap.get(c.id);
                        newMap.set(c.id, {
                          bloqueo: newStatus,
                          observaciones: current?.observaciones || '',
                          enabled: !!newStatus
                        });
                      });
                      return newMap;
                    });
                  }}
                >
                  <span className={`w-3.5 h-3.5 border rounded flex items-center justify-center ${roomBlockEditor.bloqueo && ['blocked', 'bloqueo'].includes(roomBlockEditor.bloqueo.trim().toLowerCase()) ? 'border-[#00A19A]' : 'border-slate-300'}`}>
                    {roomBlockEditor.bloqueo && ['blocked', 'bloqueo'].includes(roomBlockEditor.bloqueo.trim().toLowerCase()) && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                  </span>
                  <span className="text-[10px] font-bold">Blocked</span>
                </button>

                <button
                  type="button"
                  data-no-drag
                  className={`inline-flex items-center justify-center gap-2 bg-white rounded-sm p-1.5 border transition-colors
                    ${roomBlockEditor.bloqueo && ['rework', 'mantenimiento'].includes(roomBlockEditor.bloqueo.trim().toLowerCase()) ? 'border-[#00A19A] bg-[#00A19A]/10 text-[#00A19A]' : 'border-slate-200 hover:bg-slate-50 text-slate-600'}
                  `}
                  onClick={(e) => {
                    e.stopPropagation();
                    const isCurrentlyRework = roomBlockEditor.bloqueo && ['rework', 'mantenimiento'].includes(roomBlockEditor.bloqueo.trim().toLowerCase());
                    const newStatus = isCurrentlyRework ? null : 'rework';

                    // 1. Actualizar estado de la habitación
                    setRoomBlockEditor(prev => ({ ...prev, bloqueo: newStatus }));

                    // 2. Sincronizar todos los cables
                    setCables(prev => prev.map(c => ({
                      ...c,
                      bloqueo: newStatus,
                      ...(newStatus ? {
                        instalacion: false, fecha_instalacion: null,
                        certificacion: false, fecha_certificacion: null,
                        terminacion: false, fecha_terminacion: null,
                        inspeccion: false, fecha_inspeccion: null
                      } : {})
                    })));

                    // 3. Sincronizar el mapa de bloqueos de cables para la UI
                    setCableBloqueos(prev => {
                      const newMap = new Map(prev);
                      cables.forEach(c => {
                        const current = newMap.get(c.id);
                        newMap.set(c.id, {
                          bloqueo: newStatus,
                          observaciones: current?.observaciones || '',
                          enabled: !!newStatus
                        });
                      });
                      return newMap;
                    });
                  }}
                >
                  <span className={`w-3.5 h-3.5 border rounded flex items-center justify-center ${roomBlockEditor.bloqueo && ['rework', 'mantenimiento'].includes(roomBlockEditor.bloqueo.trim().toLowerCase()) ? 'border-[#00A19A]' : 'border-slate-300'}`}>
                    {roomBlockEditor.bloqueo && ['rework', 'mantenimiento'].includes(roomBlockEditor.bloqueo.trim().toLowerCase()) && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                  </span>
                  <span className="text-[10px] font-bold">Rework</span>
                </button>
              </div>

              <div className="mt-2">
                <textarea
                  data-no-drag
                  value={roomBlockEditor.observaciones}
                  onChange={(e) => setRoomBlockEditor(prev => ({ ...prev, observaciones: e.target.value }))}
                  placeholder="Write room block observations..."
                  className="w-full min-h-[50px] resize-none rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] outline-none focus:border-[#00A19A] transition-colors"
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            </div>
          )}
          
          {!roomBlockEditor.enabled && (
            roomBloqueos.length > 0 ? (
              <div className="space-y-1">
                {roomBloqueos.map((b) => (
                  <div key={b.id} className="text-[10px] text-slate-600 bg-white/50 rounded px-2 py-1 border border-slate-100">
                    <span className="font-bold mr-1">• {b.nombre}:</span>
                    {b.observaciones || 'No observations provided.'}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[10px] text-slate-400 italic px-1">
                No active blocks for this room.
              </div>
            )
          )}
        </div>

        <div className="flex items-center justify-between mb-3">
            <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-2">
                <span className="w-3.5 h-3.5 text-blue-500 inline-flex items-center justify-center">⎓</span>
                Cables (Click to mark)
            </h4>
            <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full font-medium">
                Tasks: {tareasResumen.completadas}/{tareasResumen.total}
            </span>
        </div>

        <div className="space-y-1.5">
          {cables.length === 0 ? (
             <div className="text-center py-4 text-slate-400 text-xs italic">
                No cables registered
             </div>
          ) : (
             cables.map((cable) => ( // USAMOS STATE LOCAL 'cables'
                <div key={cable.id} className="space-y-1">
                  {/* Tarjeta principal (Instalación) */}
                  <div
                    data-no-drag
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      if (!cable.bloqueo) {
                        toggleCampo(cable, 'instalacion');
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (!cable.bloqueo) {
                          toggleCampo(cable, 'instalacion');
                        }
                      }
                    }}
                    className={`
                      flex flex-row justify-between p-2 rounded-lg border select-none transition-all
                      ${cable.bloqueo ? 'cursor-not-allowed' : 'cursor-pointer hover:shadow-md active:scale-95'}
                      ${cable.instalacion ? 'bg-[#00A19A]/10 border-[#00A19A]/30' : 'bg-white border-slate-200'}
                      ${savingChanges ? 'opacity-70 pointer-events-none' : ''}
                    `}
                    title={cable.bloqueo ? 'Cable is blocked. Remove block to enable.' : (cable.instalacion ? 'Unmark as installed' : 'Mark as installed')}
                  >
                    <div className="flex flex-col justify-between w-full">
                      <div className={`flex items-center gap-2 min-w-0 w-full ${cable.bloqueo ? 'opacity-50' : ''}`}>
                        <div
                          className={`w-5 h-5 border-2 rounded flex items-center justify-center flex-none
                            ${cable.instalacion ? 'border-[#00A19A] bg-white' : 'border-slate-300 bg-white'}
                          `}
                        >
                          {cable.instalacion && <span className="text-[#00A19A] font-black text-xs">✓</span>}
                        </div>

                        <div className="min-w-0 w-full">
                          <div className="text-xs font-bold text-slate-800 whitespace-normal wrap-break-word">
                            {cable.nombre_cable}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            Date: {cable.fecha_instalacion ?? '—'}
                          </div>
                        </div> 
                        <div className="flex w-full justify-end">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            cable.instalacion ? 'text-[#00A19A] bg-[#00A19A]/15' : 'text-slate-500 bg-slate-100'
                          }`}
                        >
                          {cable.instalacion ? 'OK' : 'Not installed'}
                        </span>
                        </div>                    
                      </div>
                      
                         {/* Fila estilo captura: Certificación / Terminación / Inspección */}
                      <div className="grid grid-cols-2 gap-1 px-0.5 text-[11px] text-slate-700">
                        

                        {/* Terminación */}
                        <button
                          type="button"
                          data-no-drag
                          className={`inline-flex items-center gap-2 hover:text-slate-900
                                    bg-white rounded-sm p-1 hover:bg-gray-400 ${
                              !cable.instalacion || !!cable.bloqueo ? 'opacity-50 cursor-not-allowed' : ''
                            }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCampo(cable, 'terminacion');
                          }}
                          disabled={savingChanges || !cable.instalacion || !!cable.bloqueo}
                          title={
                            cable.bloqueo
                              ? 'Cable is blocked. Remove block to enable.'
                              : !cable.instalacion
                              ? 'To terminate: must be installed first'
                              : 'Termination'
                          }
                        >
                          <span className="text-slate-700">⌨</span>
                          <span
                            className={`w-3.5 h-3.5 border rounded flex items-center justify-center
                              ${cable.terminacion ? 'border-[#00A19A]' : 'border-slate-300'}
                            `}
                          >
                            {cable.terminacion && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                          </span>
                          <span>Termination</span>
                        </button>

                        {/* Certificación */}
                        <button
                          type="button"
                          data-no-drag
                          className={`inline-flex items-center gap-2 hover:text-slate-900
                                    bg-white rounded-sm p-1 hover:bg-gray-400 ${
                              !cable.instalacion || !!cable.bloqueo ? 'opacity-50 cursor-not-allowed' : ''
                            }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCampo(cable, 'certificacion');
                          }}
                          disabled={savingChanges || !cable.instalacion || !!cable.bloqueo}
                          title={
                            cable.bloqueo
                              ? 'Cable is blocked. Remove block to enable.'
                              : !cable.instalacion
                              ? 'To certify: must be installed first'
                              : 'Certification'
                          }
                        >
                          <span className="text-slate-700">🏅</span>
                          <span
                            className={`w-3.5 h-3.5 border rounded flex items-center justify-center
                              ${cable.certificacion ? 'border-[#00A19A]' : 'border-slate-300 bg-white'}
                            `}
                          >
                            {cable.certificacion && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                          </span>
                          <span>Certification</span>
                        </button>

                        {/* Inspección */}
                        <button
                          type="button"
                          data-no-drag
                          className={`inline-flex items-center gap-2 hover:text-slate-900
                                    bg-white rounded-sm p-1 hover:bg-gray-400 ${
                            !cable.instalacion || !cable.certificacion || !cable.terminacion || !!cable.bloqueo
                              ? 'opacity-50 cursor-not-allowed'
                              : ''
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCampo(cable, 'inspeccion');
                          }}
                          disabled={
                            savingChanges ||
                            !cable.instalacion ||
                            !cable.certificacion ||
                            !cable.terminacion ||
                            !!cable.bloqueo
                          }
                          title={
                            cable.bloqueo
                              ? 'Cable is blocked. Remove block to enable.'
                              : !cable.instalacion
                              ? 'To inspect: must be installed first'
                              : !cable.certificacion || !cable.terminacion
                                ? 'To inspect: requires Certification + Termination'
                                : 'Inspection'
                          }
                        >
                          <span className="text-slate-700">⚡</span>
                          <span
                            className={`w-3.5 h-3.5 border rounded flex items-center justify-center
                              ${cable.inspeccion ? 'border-[#00A19A]' : 'border-slate-300'}
                            `}
                          >
                            {cable.inspeccion && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                          </span>
                          <span>Inspection</span>
                        </button>

                        {/* Bloqueo */}
                        <button
                          type="button"
                          data-no-drag
                          className={`inline-flex items-center gap-2 hover:text-white group
                                 rounded-sm p-1 ${
                            ['rework', 'mantenimiento'].includes(cable.bloqueo?.toLowerCase() || '') 
                              ? 'border-yellow-400 bg-yellow-300 hover:bg-yellow-400'
                              : cable.bloqueo 
                                ? 'border-rose-400 bg-rose-300 hover:bg-rose-400'
                                : 'bg-white hover:bg-rose-400 group-hover:text-white cursor-pointer'
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            const current = cableBloqueos.get(cable.id);
                            setCableBloqueos((prev) => {
                              const newMap = new Map(prev);
                              newMap.set(cable.id, {
                                bloqueo: current?.bloqueo || null,
                                observaciones: current?.observaciones || '',
                                enabled: !current?.enabled,
                              });
                              return newMap;
                            });
                          }}
                          title={cable.bloqueo ? `Blocked: ${cable.bloqueo}` : 'Add block'}
                        >
                          <Ban className={`w-3.5 h-3.5 ${
                            ['rework', 'mantenimiento'].includes(cable.bloqueo?.toLowerCase() || '') 
                              ? 'text-yellow-600' 
                              : cable.bloqueo 
                                ? 'text-rose-600' 
                                : 'text-rose-500 group-hover:text-white'
                          }`} />
                          <span
                            className={`w-3.5 h-3.5 border rounded flex items-center justify-center
                              ${['rework', 'mantenimiento'].includes(cable.bloqueo?.toLowerCase() || '') 
                                ? 'border-white bg-yellow-500' 
                                : cable.bloqueo 
                                  ? 'border-white bg-rose-500' 
                                  : 'border-rose-500 group-hover:border-white'
                              }
                            `}
                          >
                            {cable.bloqueo && <span className="text-white font-black text-[10px]">✓</span>}
                          </span>
                          <span className={
                            ['rework', 'mantenimiento'].includes(cable.bloqueo?.toLowerCase() || '') 
                              ? 'text-yellow-600 font-semibold' 
                              : cable.bloqueo 
                                ? 'text-rose-600 font-semibold' 
                                : 'text-rose-500 group-hover:text-white'
                          }>{cable.bloqueo ? (['rework', 'mantenimiento'].includes(cable.bloqueo.toLowerCase()) ? 'Rework' : 'Blocked') : 'Block'}</span>
                        </button>
                      </div>

                      {/* BLOQUEO DE CABLE - Sección expandible */}
                      {cableBloqueos.get(cable.id)?.enabled && (
                        <div className="mt-2 pt-2 border-t border-slate-200">
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              data-no-drag
                              className={`inline-flex items-center gap-2 bg-white rounded-sm p-1.5 border transition-colors
                                ${cable.bloqueo && ['blocked', 'bloqueo'].includes(cable.bloqueo.trim().toLowerCase()) ? 'border-[#00A19A]/40 bg-[#00A19A]/10' : 'border-slate-200 hover:bg-slate-50'}
                              `}
                              onClick={(e) => {
                                e.stopPropagation();
                                const current = cableBloqueos.get(cable.id);
                                if (cable.bloqueo && ['blocked', 'bloqueo'].includes(cable.bloqueo.trim().toLowerCase())) {
                                  // Si ya está activo, desactivarlo
                                  updateCableBloqueo(cable.id, null, current?.observaciones || null);
                                  setCables((prev) =>
                                    prev.map((c) =>
                                      c.id === cable.id ? { ...c, bloqueo: null } : c
                                    )
                                  );
                                  setCableBloqueos((prev) => {
                                    const newMap = new Map(prev);
                                    newMap.set(cable.id, {
                                      bloqueo: null,
                                      observaciones: current?.observaciones || '',
                                      enabled: true,
                                    });
                                    return newMap;
                                  });
                                } else {
                                  // Si está inactivo, activarlo
                                  updateCableBloqueo(cable.id, 'blocked', current?.observaciones || null);
                                  setCables((prev) =>
                                    prev.map((c) =>
                                      c.id === cable.id
                                        ? {
                                            ...c,
                                            bloqueo: 'blocked',
                                            instalacion: false,
                                            fecha_instalacion: null,
                                            certificacion: false,
                                            fecha_certificacion: null,
                                            terminacion: false,
                                            fecha_terminacion: null,
                                            inspeccion: false,
                                            fecha_inspeccion: null,
                                          }
                                        : c
                                    )
                                  );
                                  setCableBloqueos((prev) => {
                                    const newMap = new Map(prev);
                                    newMap.set(cable.id, {
                                      bloqueo: 'blocked',
                                      observaciones: current?.observaciones || '',
                                      enabled: true, // Mantener abierto cuando se activa bloqueo
                                    });
                                    return newMap;
                                  });
                                }
                              }}
                            >
                              <span className={`w-3.5 h-3.5 border rounded flex items-center justify-center ${cable.bloqueo && ['blocked', 'bloqueo'].includes(cable.bloqueo.trim().toLowerCase()) ? 'border-[#00A19A]' : 'border-slate-300'}`}>
                                {cable.bloqueo && ['blocked', 'bloqueo'].includes(cable.bloqueo.trim().toLowerCase()) && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                              </span>
                              <span className="text-xs font-semibold text-slate-700">Blocked</span>
                            </button>

                            <button
                              type="button"
                              data-no-drag
                              className={`inline-flex items-center gap-2 bg-white rounded-sm p-1.5 border transition-colors
                                ${cable.bloqueo && ['rework', 'mantenimiento'].includes(cable.bloqueo.trim().toLowerCase()) ? 'border-[#00A19A]/40 bg-[#00A19A]/10' : 'border-slate-200 hover:bg-slate-50'}
                              `}
                              onClick={(e) => {
                                e.stopPropagation();
                                const current = cableBloqueos.get(cable.id);
                                if (cable.bloqueo && ['rework', 'mantenimiento'].includes(cable.bloqueo.trim().toLowerCase())) {
                                  // Si ya está activo, desactivarlo
                                  updateCableBloqueo(cable.id, null, current?.observaciones || null);
                                  setCables((prev) =>
                                    prev.map((c) =>
                                      c.id === cable.id ? { ...c, bloqueo: null } : c
                                    )
                                  );
                                  setCableBloqueos((prev) => {
                                    const newMap = new Map(prev);
                                    newMap.set(cable.id, {
                                      bloqueo: null,
                                      observaciones: current?.observaciones || '',
                                      enabled: true, // Mantener abierto cuando se quita bloqueo
                                    });
                                    return newMap;
                                  });
                                } else {
                                  // Si está inactivo, activarlo como Rework
                                  updateCableBloqueo(cable.id, 'rework', current?.observaciones || null);
                                  setCables((prev) =>
                                    prev.map((c) =>
                                      c.id === cable.id
                                        ? {
                                            ...c,
                                            bloqueo: 'rework',
                                            instalacion: false,
                                            fecha_instalacion: null,
                                            certificacion: false,
                                            fecha_certificacion: null,
                                            terminacion: false,
                                            fecha_terminacion: null,
                                            inspeccion: false,
                                            fecha_inspeccion: null,
                                          }
                                        : c
                                    )
                                  );
                                  setCableBloqueos((prev) => {
                                    const newMap = new Map(prev);
                                    newMap.set(cable.id, {
                                      bloqueo: 'rework',
                                      observaciones: current?.observaciones || '',
                                      enabled: true, // Mantener abierto cuando se activa bloqueo
                                    });
                                    return newMap;
                                  });
                                }
                              }}
                            >
                              <span className={`w-3.5 h-3.5 border rounded flex items-center justify-center ${cable.bloqueo && ['rework', 'mantenimiento'].includes(cable.bloqueo.trim().toLowerCase()) ? 'border-[#00A19A]' : 'border-slate-300'}`}>
                                {cable.bloqueo && ['rework', 'mantenimiento'].includes(cable.bloqueo.trim().toLowerCase()) && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                              </span>
                              <span className="text-xs font-semibold text-slate-700">Rework</span>
                            </button>
                          </div>

                          {/* Observaciones */}
                          <div className="mt-2">
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Observations</label>
                            <textarea
                              data-no-drag
                              disabled={!cable.bloqueo}
                              value={cableBloqueos.get(cable.id)?.observaciones || ''}
                              onChange={(e) => {
                                const current = cableBloqueos.get(cable.id);
                                setCableBloqueos((prev) => {
                                  const newMap = new Map(prev);
                                  newMap.set(cable.id, {
                                    bloqueo: current?.bloqueo || null,
                                    observaciones: e.target.value,
                                    enabled: current?.enabled ?? false,
                                  });
                                  return newMap;
                                });
                              }}
                              onBlur={() => {
                                const current = cableBloqueos.get(cable.id);
                                if (current?.bloqueo) {
                                  updateCableBloqueo(
                                    cable.id,
                                    current.bloqueo,
                                    current.observaciones || null
                                  );
                                }
                              }}
                              placeholder={
                                !cable.bloqueo
                                  ? 'Select a type (Block or Rework)'
                                  : 'Write an observation...'
                              }
                              className={`w-full min-h-[60px] resize-none rounded-md border px-2 py-1 text-xs outline-none
                                ${!cable.bloqueo ? 'bg-slate-50 text-slate-400' : 'bg-white text-slate-700'}
                              `}
                              onClick={(e) => e.stopPropagation()}
                            />
                          </div>
                        </div>
                      )}
                      </div>
                    </div>
                    
                  </div>
             ))
          )}
        </div>

      </div>

      {/* FOOTER */}
      <div className="bg-slate-50 p-2 border-t text-center text-[11px] text-slate-400">
        Click on a cable to change its status
      </div>
    </div>
  );

  return createPortal(modalNode, document.body);
}