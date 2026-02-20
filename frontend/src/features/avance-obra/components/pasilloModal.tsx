import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban } from 'lucide-react';
import type { PasilloCableInfo } from '../hooks/useSelectorPasillo';
import {
  patchInstalacionPasillo,
  getPerifericosSeguridad,
  getPerifericosWifi,
  patchPerifericoSeguridad,
  patchPerifericoWifi,
} from '../services/avanceService';
import type { PerifericoSeguridad, PerifericoWifi } from '../types/types';
import { useBloqueoCable } from '../hooks/useBloqueoCable';
import { useBloqueoPeriferico } from '../hooks/useBloqueoPeriferico';

interface Props {
  cable: PasilloCableInfo | null;
  onClose: () => void;
}

const PasilloModal = ({ cable, onClose }: Props) => {
  const queryClient = useQueryClient();

  const [isDragging, setIsDragging] = useState(false);
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 20, y: 170 });
  const modalRef = useRef<HTMLDivElement | null>(null);
  const dragPointerIdRef = useRef<number | null>(null);
  const dragStartMouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStartPosRef = useRef<{ x: number; y: number }>({ x: 20, y: 80 });
  const lastDeltaRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [installed, setInstalled] = useState<boolean>(false);
  const [certificacion, setCertificacion] = useState<boolean>(false);
  const [terminacion, setTerminacion] = useState<boolean>(false);
  const [inspeccion, setInspeccion] = useState<boolean>(false);
  const [perifericoInstalled, setPerifericoInstalled] = useState<boolean>(false);
  const [perifericoCertificacion, setPerifericoCertificacion] = useState<boolean>(false);
  const [perifericoTerminacion, setPerifericoTerminacion] = useState<boolean>(false);
  const [perifericoInspeccion, setPerifericoInspeccion] = useState<boolean>(false);
  const [periferico, setPeriferico] = useState<PerifericoSeguridad | PerifericoWifi | null>(null);
  
  // Estado original para poder revertir cambios
  const originalCableRef = useRef<any>(null);
  const originalPerifericoRef = useRef<any>(null);
  const [hasChanges, setHasChanges] = useState(false);
  const [savingChanges, setSavingChanges] = useState(false);

  // Obtener periférico relacionado al cable
  const { data: perifericos, refetch: refetchPerifericos } = useQuery({
    queryKey: ['perifericos', cable?.layer, cable?.cable.id],
    queryFn: async () => {
      if (!cable) return [];
      const cableId = cable.cable.id;
      if (cable.layer === 'CCTV') {
        return await getPerifericosSeguridad(cableId);
      } else if (cable.layer === 'WI-FI') {
        return await getPerifericosWifi(cableId);
      }
      return [];
    },
    enabled: !!cable,
  });

  // Guardar estado original solo cuando cambia el cable (por ID)
  // Usar un ref para rastrear el último ID procesado
  const lastCableIdRef = useRef<number | undefined>(undefined);
  
  useEffect(() => {
    const currentCableId = cable?.cable?.id;
    // Solo ejecutar si realmente cambió el ID del cable (no solo las propiedades)
    if (cable && currentCableId && lastCableIdRef.current !== currentCableId) {
      lastCableIdRef.current = currentCableId;
      
      originalCableRef.current = {
        ...cable.cable,
        instalacion: Boolean(cable.cable.instalacion),
        certificacion: Boolean(cable.cable.certificacion),
        terminacion: Boolean(cable.cable.terminacion),
        inspeccion: Boolean(cable.cable.inspeccion),
      };
      
      setInstalled(Boolean(cable.cable.instalacion));
      setCertificacion(Boolean(cable.cable.certificacion));
      setTerminacion(Boolean(cable.cable.terminacion));
      setInspeccion(Boolean(cable.cable.inspeccion));
      // Solo resetear hasChanges cuando realmente cambia el cable (por ID)
      setHasChanges(false);
    }
    // NO resetear hasChanges si el cable no cambió (solo cambian sus propiedades)
  }, [cable?.cable?.id]); // Solo depender del ID del cable, no del objeto completo

  useEffect(() => {
    if (perifericos && perifericos.length > 0) {
      // Tomar el primer periférico relacionado
      const firstPeriferico = perifericos[0];
      // Guardar estado original solo cuando cambia el periférico (por ID)
      if (!originalPerifericoRef.current || originalPerifericoRef.current.id !== firstPeriferico.id) {
        originalPerifericoRef.current = {
          ...firstPeriferico,
          instalacion: Boolean(firstPeriferico.instalacion),
          certificacion: Boolean(firstPeriferico.certificacion),
          terminacion: Boolean(firstPeriferico.terminacion),
          inspeccion: Boolean(firstPeriferico.inspeccion),
          bloqueo: firstPeriferico.bloqueo || null,
          observaciones: firstPeriferico.observaciones || null,
        };
      }
      
      setPeriferico(firstPeriferico);
      setPerifericoInstalled(Boolean(firstPeriferico.instalacion));
      setPerifericoCertificacion(Boolean(firstPeriferico.certificacion));
      setPerifericoTerminacion(Boolean(firstPeriferico.terminacion));
      setPerifericoInspeccion(Boolean(firstPeriferico.inspeccion));
    } else {
      if (originalPerifericoRef.current !== null) {
        originalPerifericoRef.current = null;
      }
      setPeriferico(null);
      setPerifericoInstalled(false);
      setPerifericoCertificacion(false);
      setPerifericoTerminacion(false);
      setPerifericoInspeccion(false);
    }
  }, [perifericos?.length ? perifericos[0]?.id : null]); // Solo depender del ID del primer periférico

  useEffect(() => {
    dragStartPosRef.current = position;
  }, [position]);

  const clampToViewport = useCallback((x: number, y: number) => {
    const el = modalRef.current;
    const padding = 8;
    const w = el?.offsetWidth ?? 288; // w-72
    const h = el?.offsetHeight ?? 320;
    const maxX = Math.max(padding, window.innerWidth - w - padding);
    const maxY = Math.max(padding, window.innerHeight - h - padding);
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

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target?.closest?.('[data-drag-handle]')) return;
    if (target.closest('[data-no-drag]')) return;

    if (dragPointerIdRef.current !== null) return;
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
      const { x: clampedX, y: clampedY } = clampToViewport(rawX, rawY);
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
  }, [isDragging, applyTransform, resetTransform, clampToViewport]);

  // Si cambia el tamaño de la ventana, mantenemos el modal dentro del viewport.
  useEffect(() => {
    const onResize = () => {
      const { x, y } = clampToViewport(position.x, position.y);
      if (x !== position.x || y !== position.y) setPosition({ x, y });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [clampToViewport, position.x, position.y]);


  const updateCache = useCallback((layer: 'CCTV' | 'WI-FI', cableId: number, updates: {
    instalacion?: boolean;
    fecha_instalacion?: string | null;
    certificacion?: boolean;
    fecha_certificacion?: string | null;
    terminacion?: boolean;
    fecha_terminacion?: string | null;
    inspeccion?: boolean;
    fecha_inspeccion?: string | null;
    bloqueo?: string | null;
    observaciones?: string | null;
  }) => {
    const key = layer === 'CCTV' ? ['avance-obra-cctv'] : ['avance-obra-wifi'];
    queryClient.setQueryData(key, (old: any) => {
      if (!Array.isArray(old)) return old;
      const updated = old.map((piso: any) => ({
        ...piso,
        pasillos: (piso.pasillos ?? []).map((pa: any) => ({
          ...pa,
          cables: (pa.cables ?? []).map((c: any) =>
            c.id === cableId ? { ...c, ...updates } : c,
          ),
        })),
      }));
      return updated;
    });
  }, [queryClient]);

  // Hook de bloqueos
  const updateCacheBloqueo = useCallback((layer: 'CCTV' | 'WI-FI', cableId: number, updates: {
    bloqueo?: string | null;
    observaciones?: string | null;
    instalacion?: boolean;
    fecha_instalacion?: string | null;
    certificacion?: boolean;
    fecha_certificacion?: string | null;
    terminacion?: boolean;
    fecha_terminacion?: string | null;
    inspeccion?: boolean;
    fecha_inspeccion?: string | null;
  }) => {
    updateCache(layer, cableId, updates);
  }, [updateCache]);

  const {
    bloqueo,
    bloqueoObs,
    bloqueoEnabled,
    savingBloqueo,
    setBloqueo,
    setBloqueoObs,
    setBloqueoEnabled,
  } = useBloqueoCable({
    cable: cable?.cable,
    layer: cable?.layer || 'CCTV',
    updateCache: updateCacheBloqueo,
    onChanges: () => {
      // Se actualizará automáticamente con el useEffect
    },
    localOnly: true, // Solo actualizar caché local, no API
  });

  // Función para actualizar caché de periféricos
  const updatePerifericoCache = useCallback((perifericoId: number, updates: {
    bloqueo?: string | null;
    observaciones?: string | null;
    instalacion?: boolean;
    fecha_instalacion?: string | null;
    certificacion?: boolean;
    fecha_certificacion?: string | null;
    terminacion?: boolean;
    fecha_terminacion?: string | null;
    inspeccion?: boolean;
    fecha_inspeccion?: string | null;
  }) => {
    if (!cable) return;
    
    const updatePerifericoInArray = (arr: any[]) => {
      return arr.map((p: any) => {
        if (p.id === perifericoId) {
          // Aplicar updates explícitamente, manejando null correctamente
          const updated = { ...p };
          Object.keys(updates).forEach((key) => {
            const value = updates[key as keyof typeof updates];
            if (value === null || value === undefined) {
              updated[key] = null;
            } else {
              updated[key] = value;
            }
          });
          return updated;
        }
        return p;
      });
    };

    // Actualizar caché del modal
    queryClient.setQueryData(['perifericos', cable.layer, cable.cable.id], (old: any) => {
      if (!Array.isArray(old)) return old;
      
      const updated = updatePerifericoInArray(old);
      
      return updated;
    });

    // Actualizar caché del mapa
    queryClient.setQueryData(['perifericos-all', cable.layer], (old: any) => {
      if (!Array.isArray(old)) return old;
      
      const updated = updatePerifericoInArray(old);
      
      return updated;
    });
  }, [cable, queryClient]);

  // Hook de bloqueos para periféricos
  const {
    bloqueo: perifericoBloqueo,
    bloqueoObs: perifericoBloqueoObs,
    bloqueoEnabled: perifericoBloqueoEnabled,
    savingBloqueo: savingPerifericoBloqueo,
    setBloqueo: setPerifericoBloqueo,
    setBloqueoObs: setPerifericoBloqueoObs,
    setBloqueoEnabled: setPerifericoBloqueoEnabled,
  } = useBloqueoPeriferico({
    periferico: periferico,
    layer: cable?.layer || 'CCTV',
    updatePerifericoCache: updatePerifericoCache,
    onChanges: () => {
      // Se actualizará automáticamente con el useEffect
    },
    localOnly: true, // Solo actualizar caché local, no API
  });

  // Calcular si hay cambios usando useMemo para evitar renders infinitos
  const hasChangesComputed = useMemo(() => {
    if (!originalCableRef.current) {
      return false;
    }

    const original = originalCableRef.current;
    
    // Verificar cambios en campos del cable
    const cableChanged = 
      Boolean(original.instalacion) !== installed ||
      Boolean(original.certificacion) !== certificacion ||
      Boolean(original.terminacion) !== terminacion ||
      Boolean(original.inspeccion) !== inspeccion;
    
    // Verificar cambios en bloqueo
    const originalBloqueo = original.bloqueo || null;
    const currentBloqueo = bloqueo || null;
    const originalObs = (original.observaciones || '').trim() || null;
    const currentObs = (bloqueoObs || '').trim() || null;
    const bloqueoChanged = 
      originalBloqueo !== currentBloqueo ||
      originalObs !== currentObs;
    
    // Verificar cambios en periférico
    let perifericoChanged = false;
    if (periferico && originalPerifericoRef.current) {
      const origPerif = originalPerifericoRef.current;
      const perifericoFieldChanged = 
        Boolean(origPerif.instalacion) !== perifericoInstalled ||
        Boolean(origPerif.certificacion) !== perifericoCertificacion ||
        Boolean(origPerif.terminacion) !== perifericoTerminacion ||
        Boolean(origPerif.inspeccion) !== perifericoInspeccion;
      
      // Verificar cambios en bloqueo de periférico
      const originalPerifericoBloqueo = origPerif.bloqueo || null;
      const currentPerifericoBloqueo = perifericoBloqueo || null;
      const originalPerifericoObs = (origPerif.observaciones || '').trim() || null;
      const currentPerifericoObs = (perifericoBloqueoObs || '').trim() || null;
      const perifericoBloqueoChanged = 
        originalPerifericoBloqueo !== currentPerifericoBloqueo ||
        originalPerifericoObs !== currentPerifericoObs;
      
      perifericoChanged = perifericoFieldChanged || perifericoBloqueoChanged;
    } else if (periferico && !originalPerifericoRef.current) {
      // Si hay periférico pero no había original, hay cambios
      perifericoChanged = 
        perifericoInstalled ||
        perifericoCertificacion ||
        perifericoTerminacion ||
        perifericoInspeccion ||
        !!perifericoBloqueo;
    } else if (!periferico && originalPerifericoRef.current) {
      // Si había periférico original pero ya no hay, hay cambios
      perifericoChanged = true;
    }
    
    return cableChanged || bloqueoChanged || perifericoChanged;
  }, [installed, certificacion, terminacion, inspeccion, bloqueo, bloqueoObs, periferico?.id, perifericoInstalled, perifericoCertificacion, perifericoTerminacion, perifericoInspeccion, perifericoBloqueo, perifericoBloqueoObs]);

  // Sincronizar hasChangesComputed con el estado hasChanges
  useEffect(() => {
    setHasChanges(hasChangesComputed);
  }, [hasChangesComputed]);

  type ToggleField = 'instalacion' | 'certificacion' | 'terminacion' | 'inspeccion';

  const toggleCampo = useCallback((field: ToggleField) => {
    if (!cable) return;
    if (savingChanges) return;
    if (!!bloqueo) return; // No permitir cambios si hay bloqueo
    
    // Reglas UI/negocio:
    // - Para CERT/TERM/INSPECCION primero debe estar instalado.
    if (field !== 'instalacion' && !installed) return;
    if (field === 'inspeccion' && (!certificacion || !terminacion)) return;

    const currentValue = field === 'instalacion' ? installed :
                        field === 'certificacion' ? certificacion :
                        field === 'terminacion' ? terminacion : inspeccion;
    const next = !currentValue;

    // Actualizar estado local
    if (field === 'instalacion') setInstalled(next);
    else if (field === 'certificacion') setCertificacion(next);
    else if (field === 'terminacion') setTerminacion(next);
    else if (field === 'inspeccion') setInspeccion(next);

    // Calcular fechas según la lógica del modelo
    const hoy = new Date().toISOString().split('T')[0];
    const updates: any = { [field]: next };
    
    if (field === 'instalacion') {
      updates.fecha_instalacion = next ? hoy : null;
      if (next) {
        // Si se activa la instalación, limpiar el bloqueo explícitamente
        // Esto asegura que el color vuelva al morado por defecto
        if (bloqueo) {
          setBloqueo(null);
          updates.bloqueo = null;
        }
      } else {
        // Si se desmarca instalación, limpiar todo
        updates.certificacion = false;
        updates.fecha_certificacion = null;
        updates.terminacion = false;
        updates.fecha_terminacion = null;
        updates.inspeccion = false;
        updates.fecha_inspeccion = null;
        setCertificacion(false);
        setTerminacion(false);
        setInspeccion(false);
      }
    } else if (field === 'certificacion') {
      updates.fecha_certificacion = next ? hoy : null;
      if (!next) {
        updates.inspeccion = false;
        updates.fecha_inspeccion = null;
        setInspeccion(false);
      }
    } else if (field === 'terminacion') {
      updates.fecha_terminacion = next ? hoy : null;
      if (!next) {
        updates.inspeccion = false;
        updates.fecha_inspeccion = null;
        setInspeccion(false);
      }
    } else if (field === 'inspeccion') {
      updates.fecha_inspeccion = next ? hoy : null;
    }

    // Actualizar caché local (no API)
    updateCache(cable.layer, cable.cable.id, {
      instalacion: field === 'instalacion' ? next : installed,
      fecha_instalacion: updates.fecha_instalacion !== undefined ? updates.fecha_instalacion : cable.cable.fecha_instalacion,
      certificacion: field === 'certificacion' ? next : (updates.certificacion !== undefined ? updates.certificacion : certificacion),
      fecha_certificacion: updates.fecha_certificacion !== undefined ? updates.fecha_certificacion : cable.cable.fecha_certificacion,
      terminacion: field === 'terminacion' ? next : (updates.terminacion !== undefined ? updates.terminacion : terminacion),
      fecha_terminacion: updates.fecha_terminacion !== undefined ? updates.fecha_terminacion : cable.cable.fecha_terminacion,
      inspeccion: field === 'inspeccion' ? next : (updates.inspeccion !== undefined ? updates.inspeccion : inspeccion),
      fecha_inspeccion: updates.fecha_inspeccion !== undefined ? updates.fecha_inspeccion : cable.cable.fecha_inspeccion,
      // Si se activa la instalación, limpiar el bloqueo explícitamente en el caché
      ...(field === 'instalacion' && next && updates.bloqueo !== undefined ? { bloqueo: null } : {}),
    });
    
    // hasChanges se actualizará automáticamente con el useMemo
  }, [cable, installed, certificacion, terminacion, inspeccion, bloqueo, savingChanges, updateCache]);

  const toggleInstalacion = useCallback(() => {
    toggleCampo('instalacion');
  }, [toggleCampo]);

  const togglePerifericoCampo = useCallback((field: ToggleField) => {
    if (!periferico || !cable) return;
    if (savingChanges) return;
    if (!!perifericoBloqueo) return; // No permitir cambios si hay bloqueo
    
    // Reglas UI/negocio:
    // - Para CERT/TERM/INSPECCION primero debe estar instalado.
    if (field !== 'instalacion' && !perifericoInstalled) return;
    if (field === 'inspeccion' && (!perifericoCertificacion || !perifericoTerminacion)) return;

    const currentValue = field === 'instalacion' ? perifericoInstalled :
                        field === 'certificacion' ? perifericoCertificacion :
                        field === 'terminacion' ? perifericoTerminacion : perifericoInspeccion;
    const next = !currentValue;

    // Actualizar estado local
    if (field === 'instalacion') setPerifericoInstalled(next);
    else if (field === 'certificacion') setPerifericoCertificacion(next);
    else if (field === 'terminacion') setPerifericoTerminacion(next);
    else if (field === 'inspeccion') setPerifericoInspeccion(next);

    // Calcular fechas según la lógica del modelo
    const hoy = new Date().toISOString().split('T')[0];
    const updates: any = { [field]: next };
    
    if (field === 'instalacion') {
      updates.fecha_instalacion = next ? hoy : null;
      if (!next) {
        // Si se desmarca instalación, limpiar todo
        updates.certificacion = false;
        updates.fecha_certificacion = null;
        updates.terminacion = false;
        updates.fecha_terminacion = null;
        updates.inspeccion = false;
        updates.fecha_inspeccion = null;
        setPerifericoCertificacion(false);
        setPerifericoTerminacion(false);
        setPerifericoInspeccion(false);
      }
    } else if (field === 'certificacion') {
      updates.fecha_certificacion = next ? hoy : null;
      if (!next) {
        updates.inspeccion = false;
        updates.fecha_inspeccion = null;
        setPerifericoInspeccion(false);
      }
    } else if (field === 'terminacion') {
      updates.fecha_terminacion = next ? hoy : null;
      if (!next) {
        updates.inspeccion = false;
        updates.fecha_inspeccion = null;
        setPerifericoInspeccion(false);
      }
    } else if (field === 'inspeccion') {
      updates.fecha_inspeccion = next ? hoy : null;
    }

    // Actualizar periférico local
    if (periferico) {
      const updatedPeriferico = {
        ...periferico,
        [field]: next,
        [`fecha_${field}`]: updates[`fecha_${field}`] !== undefined ? updates[`fecha_${field}`] : (next ? hoy : null),
        ...(updates.certificacion !== undefined ? { certificacion: updates.certificacion, fecha_certificacion: updates.fecha_certificacion } : {}),
        ...(updates.terminacion !== undefined ? { terminacion: updates.terminacion, fecha_terminacion: updates.fecha_terminacion } : {}),
        ...(updates.inspeccion !== undefined ? { inspeccion: updates.inspeccion, fecha_inspeccion: updates.fecha_inspeccion } : {}),
      };
      setPeriferico(updatedPeriferico as PerifericoSeguridad | PerifericoWifi);
    }

    // Función helper para actualizar un periférico en un array
    const updatePerifericoInArray = (arr: any[]) => {
      return arr.map((p: any) =>
        p.id === periferico.id
          ? {
              ...p,
              [field]: next,
              [`fecha_${field}`]: updates[`fecha_${field}`] !== undefined ? updates[`fecha_${field}`] : (next ? hoy : null),
              ...(updates.certificacion !== undefined ? { certificacion: updates.certificacion, fecha_certificacion: updates.fecha_certificacion } : {}),
              ...(updates.terminacion !== undefined ? { terminacion: updates.terminacion, fecha_terminacion: updates.fecha_terminacion } : {}),
              ...(updates.inspeccion !== undefined ? { inspeccion: updates.inspeccion, fecha_inspeccion: updates.fecha_inspeccion } : {}),
            }
          : p
      );
    };

    // Actualizar caché de periféricos del modal (query específica del cable)
    queryClient.setQueryData(['perifericos', cable.layer, cable.cable.id], (old: any) => {
      if (!Array.isArray(old)) return old;
      const updated = updatePerifericoInArray(old);
      return updated;
    });

    // Actualizar caché de periféricos del mapa (query global de todos los periféricos)
    queryClient.setQueryData(['perifericos-all', cable.layer], (old: any) => {
      if (!Array.isArray(old)) return old;
      const updated = updatePerifericoInArray(old);
      return updated;
    });
    
    // hasChanges se actualizará automáticamente con el useMemo
  }, [periferico, perifericoInstalled, perifericoCertificacion, perifericoTerminacion, perifericoInspeccion, cable, savingChanges, queryClient]);

  const togglePerifericoInstalacion = useCallback(() => {
    togglePerifericoCampo('instalacion');
  }, [togglePerifericoCampo]);

  // Función para guardar todos los cambios
  const guardarCambios = useCallback(async () => {
    if (!cable) return;
    if (savingChanges) return;

    try {
      setSavingChanges(true);
      
      // Verificar si hay cambios en los campos del cable (sin incluir bloqueo)
      const hasCableFieldChanges = 
        originalCableRef.current &&
        (
          Boolean(originalCableRef.current.instalacion) !== installed ||
          Boolean(originalCableRef.current.certificacion) !== certificacion ||
          Boolean(originalCableRef.current.terminacion) !== terminacion ||
          Boolean(originalCableRef.current.inspeccion) !== inspeccion
        );
      
      // Verificar si hay cambios de bloqueo
      const hasBloqueoChanges = 
        (bloqueo && bloqueoEnabled && originalCableRef.current?.bloqueo !== bloqueo) ||
        (bloqueo && bloqueoEnabled && originalCableRef.current?.observaciones !== (bloqueoObs?.trim() || null)) ||
        (!bloqueo && originalCableRef.current?.bloqueo);
      
      // Si hay cambios en el cable o en el bloqueo, enviar un solo PATCH con todos los cambios
      if (hasCableFieldChanges || hasBloqueoChanges) {
        // Preparar cambios del cable
        const cableUpdates: any = {
          instalacion: installed,
          certificacion: certificacion,
          terminacion: terminacion,
          inspeccion: inspeccion,
        };
        
        // Si se activa la instalación y había un bloqueo, limpiarlo explícitamente
        // Esto asegura que el color vuelva al morado por defecto
        if (installed && originalCableRef.current?.bloqueo && !bloqueo) {
          cableUpdates.bloqueo = null;
        }
        
        // Incluir bloqueo y observaciones si hay cambios
        if (hasBloqueoChanges) {
          if (bloqueo && bloqueoEnabled) {
            cableUpdates.bloqueo = bloqueo.toLowerCase();
            cableUpdates.observaciones = bloqueoObs?.trim() ? bloqueoObs.trim() : null;
          } else if (!bloqueo && originalCableRef.current?.bloqueo) {
            cableUpdates.bloqueo = null;
            // No incluir observaciones para conservar el valor actual
          }
        }
        
        // Calcular fechas
        const hoy = new Date().toISOString().split('T')[0];
        if (installed && !originalCableRef.current?.fecha_instalacion) {
          cableUpdates.fecha_instalacion = hoy;
        } else if (!installed) {
          cableUpdates.fecha_instalacion = null;
        }
        
        if (certificacion && !originalCableRef.current?.fecha_certificacion) {
          cableUpdates.fecha_certificacion = hoy;
        } else if (!certificacion) {
          cableUpdates.fecha_certificacion = null;
        }
        
        if (terminacion && !originalCableRef.current?.fecha_terminacion) {
          cableUpdates.fecha_terminacion = hoy;
        } else if (!terminacion) {
          cableUpdates.fecha_terminacion = null;
        }
        
        if (inspeccion && !originalCableRef.current?.fecha_inspeccion) {
          cableUpdates.fecha_inspeccion = hoy;
        } else if (!inspeccion) {
          cableUpdates.fecha_inspeccion = null;
        }

        // Enviar todos los cambios en un solo PATCH
        const updatedCable = await patchInstalacionPasillo(cable.layer, cable.cable.id, cableUpdates);
      
        // Actualizar caché con la respuesta del servidor
        updateCache(cable.layer, updatedCable.id, {
          instalacion: updatedCable.instalacion,
          fecha_instalacion: updatedCable.fecha_instalacion,
          certificacion: updatedCable.certificacion,
          fecha_certificacion: updatedCable.fecha_certificacion,
          terminacion: updatedCable.terminacion,
          fecha_terminacion: updatedCable.fecha_terminacion,
          inspeccion: updatedCable.inspeccion,
          fecha_inspeccion: updatedCable.fecha_inspeccion,
          bloqueo: updatedCable.bloqueo,
          observaciones: updatedCable.observaciones,
        });
        
        // Actualizar estado original
        originalCableRef.current = {
          ...updatedCable,
          instalacion: Boolean(updatedCable.instalacion),
          certificacion: Boolean(updatedCable.certificacion),
          terminacion: Boolean(updatedCable.terminacion),
          inspeccion: Boolean(updatedCable.inspeccion),
        };
      }

      // Si hay periférico, verificar si hay cambios antes de guardar
      if (periferico && originalPerifericoRef.current) {
        // Verificar si hay cambios en los campos del periférico (sin incluir bloqueo)
        const hasPerifericoFieldChanges = 
          Boolean(originalPerifericoRef.current.instalacion) !== perifericoInstalled ||
          Boolean(originalPerifericoRef.current.certificacion) !== perifericoCertificacion ||
          Boolean(originalPerifericoRef.current.terminacion) !== perifericoTerminacion ||
          Boolean(originalPerifericoRef.current.inspeccion) !== perifericoInspeccion;
        
        // Verificar si hay cambios de bloqueo de periférico
        const hasPerifericoBloqueoChanges = 
          (perifericoBloqueo && perifericoBloqueoEnabled && originalPerifericoRef.current?.bloqueo !== perifericoBloqueo) ||
          (perifericoBloqueo && perifericoBloqueoEnabled && originalPerifericoRef.current?.observaciones !== (perifericoBloqueoObs?.trim() || null)) ||
          (!perifericoBloqueo && originalPerifericoRef.current?.bloqueo);
        
        // Solo enviar cambios si hay cambios reales
        if (hasPerifericoFieldChanges || hasPerifericoBloqueoChanges) {
          const hoy = new Date().toISOString().split('T')[0];
          const perifericoUpdates: any = {
            instalacion: perifericoInstalled,
            certificacion: perifericoCertificacion,
            terminacion: perifericoTerminacion,
            inspeccion: perifericoInspeccion,
          };
          
          // Incluir bloqueo y observaciones si hay cambios
          if (hasPerifericoBloqueoChanges) {
            if (perifericoBloqueo && perifericoBloqueoEnabled) {
              perifericoUpdates.bloqueo = perifericoBloqueo.toLowerCase();
              perifericoUpdates.observaciones = perifericoBloqueoObs?.trim() ? perifericoBloqueoObs.trim() : null;
            } else if (!perifericoBloqueo && originalPerifericoRef.current?.bloqueo) {
              perifericoUpdates.bloqueo = null;
              // No incluir observaciones para conservar el valor actual
            }
          }
          
          if (perifericoInstalled && !originalPerifericoRef.current?.fecha_instalacion) {
            perifericoUpdates.fecha_instalacion = hoy;
          } else if (!perifericoInstalled) {
            perifericoUpdates.fecha_instalacion = null;
          }
          
          if (perifericoCertificacion && !originalPerifericoRef.current?.fecha_certificacion) {
            perifericoUpdates.fecha_certificacion = hoy;
          } else if (!perifericoCertificacion) {
            perifericoUpdates.fecha_certificacion = null;
          }
          
          if (perifericoTerminacion && !originalPerifericoRef.current?.fecha_terminacion) {
            perifericoUpdates.fecha_terminacion = hoy;
          } else if (!perifericoTerminacion) {
            perifericoUpdates.fecha_terminacion = null;
          }
          
          if (perifericoInspeccion && !originalPerifericoRef.current?.fecha_inspeccion) {
            perifericoUpdates.fecha_inspeccion = hoy;
          } else if (!perifericoInspeccion) {
            perifericoUpdates.fecha_inspeccion = null;
          }

          let updatedPeriferico: PerifericoSeguridad | PerifericoWifi;
          if (cable.layer === 'CCTV') {
            updatedPeriferico = await patchPerifericoSeguridad(periferico.id, perifericoUpdates);
          } else {
            updatedPeriferico = await patchPerifericoWifi(periferico.id, perifericoUpdates);
          }
          
          // Actualizar estado local con la respuesta del servidor
          setPeriferico(updatedPeriferico);
          setPerifericoInstalled(Boolean(updatedPeriferico.instalacion));
          setPerifericoCertificacion(Boolean(updatedPeriferico.certificacion));
          setPerifericoTerminacion(Boolean(updatedPeriferico.terminacion));
          setPerifericoInspeccion(Boolean(updatedPeriferico.inspeccion));
          
          // Actualizar caché del modal con la respuesta del servidor
          queryClient.setQueryData(['perifericos', cable.layer, cable.cable.id], (old: any) => {
            if (!Array.isArray(old)) return old;
            return old.map((p: any) =>
              p.id === updatedPeriferico.id ? updatedPeriferico : p
            );
          });
          
          // Actualizar caché del mapa con la respuesta del servidor (para que se confirme el cambio)
          queryClient.setQueryData(['perifericos-all', cable.layer], (old: any) => {
            if (!Array.isArray(old)) return old;
            return old.map((p: any) =>
              p.id === updatedPeriferico.id ? updatedPeriferico : p
            );
          });
          
          // Actualizar estado original del periférico con la respuesta del servidor
          originalPerifericoRef.current = {
            ...updatedPeriferico,
            instalacion: Boolean(updatedPeriferico.instalacion),
            certificacion: Boolean(updatedPeriferico.certificacion),
            terminacion: Boolean(updatedPeriferico.terminacion),
            inspeccion: Boolean(updatedPeriferico.inspeccion),
            bloqueo: updatedPeriferico.bloqueo || null,
            observaciones: updatedPeriferico.observaciones || null,
          };
        }
      }

      // Invalidar estadísticas
      queryClient.invalidateQueries({ queryKey: ['estadisticas-completas'] });
      
      setHasChanges(false);
      alert('Changes saved successfully');
    } catch (e) {
      console.error('Error saving changes:', e);
      alert('Could not save changes');
    } finally {
      setSavingChanges(false);
    }
  }, [cable, installed, certificacion, terminacion, inspeccion, periferico, perifericoInstalled, perifericoCertificacion, perifericoTerminacion, perifericoInspeccion, bloqueo, bloqueoEnabled, bloqueoObs, perifericoBloqueo, perifericoBloqueoEnabled, perifericoBloqueoObs, updateCache, updatePerifericoCache, queryClient, refetchPerifericos, savingChanges]);

  // Función para descartar cambios
  const descartarCambios = useCallback(() => {
    if (!cable || !originalCableRef.current) return;
    
    // Revertir estado del cable
    setInstalled(Boolean(originalCableRef.current.instalacion));
    setCertificacion(Boolean(originalCableRef.current.certificacion));
    setTerminacion(Boolean(originalCableRef.current.terminacion));
    setInspeccion(Boolean(originalCableRef.current.inspeccion));
    
    // Revertir caché del cable
    // Si había bloqueo original, restaurar observaciones originales
    // Si no había bloqueo original, mantener las observaciones actuales (no borrarlas)
    const observacionesToRestore = originalCableRef.current.bloqueo 
      ? originalCableRef.current.observaciones 
      : undefined; // No incluir observaciones si no había bloqueo, para mantener el valor actual
    
    updateCache(cable.layer, cable.cable.id, {
      instalacion: originalCableRef.current.instalacion,
      fecha_instalacion: originalCableRef.current.fecha_instalacion,
      certificacion: originalCableRef.current.certificacion,
      fecha_certificacion: originalCableRef.current.fecha_certificacion,
      terminacion: originalCableRef.current.terminacion,
      fecha_terminacion: originalCableRef.current.fecha_terminacion,
      inspeccion: originalCableRef.current.inspeccion,
      fecha_inspeccion: originalCableRef.current.fecha_inspeccion,
      bloqueo: originalCableRef.current.bloqueo,
      ...(observacionesToRestore !== undefined ? { observaciones: observacionesToRestore } : {}),
    });
    
    // Revertir estado del periférico
    if (originalPerifericoRef.current) {
      setPerifericoInstalled(Boolean(originalPerifericoRef.current.instalacion));
      setPerifericoCertificacion(Boolean(originalPerifericoRef.current.certificacion));
      setPerifericoTerminacion(Boolean(originalPerifericoRef.current.terminacion));
      setPerifericoInspeccion(Boolean(originalPerifericoRef.current.inspeccion));
      setPeriferico(originalPerifericoRef.current as PerifericoSeguridad | PerifericoWifi);
      
      // Revertir bloqueo de periférico si existe
      if (originalPerifericoRef.current.bloqueo) {
        setPerifericoBloqueo(originalPerifericoRef.current.bloqueo);
        setPerifericoBloqueoObs(originalPerifericoRef.current.observaciones || '');
        // Mantener el desplegable cerrado al descartar cambios
        setPerifericoBloqueoEnabled(false);
      } else {
        setPerifericoBloqueo(null);
        // No limpiar observaciones, mantener el valor actual
        setPerifericoBloqueoEnabled(false);
      }
      
      // Revertir caché del modal
      const observacionesPerifericoToRestore = originalPerifericoRef.current.bloqueo 
        ? originalPerifericoRef.current.observaciones 
        : undefined; // No incluir observaciones si no había bloqueo, para mantener el valor actual
      
      queryClient.setQueryData(['perifericos', cable.layer, cable.cable.id], (old: any) => {
        if (!Array.isArray(old)) return old;
        return old.map((p: any) =>
          p.id === originalPerifericoRef.current.id ? {
            ...originalPerifericoRef.current,
            ...(observacionesPerifericoToRestore !== undefined ? { observaciones: observacionesPerifericoToRestore } : {}),
          } : p
        );
      });
      
      // Revertir caché del mapa (para que vuelva al estado original)
      queryClient.setQueryData(['perifericos-all', cable.layer], (old: any) => {
        if (!Array.isArray(old)) return old;
        return old.map((p: any) =>
          p.id === originalPerifericoRef.current.id ? {
            ...originalPerifericoRef.current,
            ...(observacionesPerifericoToRestore !== undefined ? { observaciones: observacionesPerifericoToRestore } : {}),
          } : p
        );
      });
    }
    
    // Revertir bloqueo si existe
    if (originalCableRef.current.bloqueo) {
      setBloqueo(originalCableRef.current.bloqueo);
      setBloqueoObs(originalCableRef.current.observaciones || '');
      // Mantener el desplegable cerrado al descartar cambios
      setBloqueoEnabled(false);
    } else {
      setBloqueo(null);
      // No limpiar observaciones, mantener el valor actual
      // setBloqueoObs(''); // Comentado para mantener las observaciones
      setBloqueoEnabled(false);
    }
    
    // No establecer hasChanges manualmente aquí
    // El useEffect que llama a checkForChanges se ejecutará automáticamente
    // cuando los estados se actualicen, y comparará los valores actuales con los originales
  }, [cable, updateCache, setBloqueo, setBloqueoObs, setBloqueoEnabled, queryClient]);

  if (!cable) return null;
  const { cable: data, layer, pasillo, label } = cable;

  const translate = (value: string | null | undefined) => {
    if (!value) return '';
    return value
      .replace(/OESTE/gi, 'WEST') // primero OESTE para no contaminar con ESTE
      .replace(/PISO/gi, 'FLOOR')
      .replace(/NORTE/gi, 'NORTH')
      .replace(/SUR/gi, 'SOUTH')
      .replace(/ESTE/gi, 'EAST');
  };

  const corridorText = translate(pasillo);
  const floorText = translate(label ?? '');

  // Mapear layer técnico a nombre visual
  const getLayerDisplayName = (layerValue: string): string => {
    const layerMap: Record<string, string> = {
      'CCTV': 'Security',
      'WI-FI': 'WI-FI',
    };
    return layerMap[layerValue] || layerValue;
  };

  const layerDisplayName = getLayerDisplayName(layer);

  // Calcular tareas completadas
  // Cable: instalacion + certificacion + terminacion + inspeccion = 4 tareas
  // Periférico: instalacion + certificacion + terminacion + inspeccion = 4 tareas
  const cableTasks = (installed ? 1 : 0) + (certificacion ? 1 : 0) + (terminacion ? 1 : 0) + (inspeccion ? 1 : 0);
  const perifericoTasks = (perifericoInstalled ? 1 : 0) + (perifericoCertificacion ? 1 : 0) + (perifericoTerminacion ? 1 : 0) + (perifericoInspeccion ? 1 : 0);
  const totalTasks = 4 + (periferico ? 4 : 0); // 4 del cable + 4 del periférico si existe
  const completedTasks = cableTasks + perifericoTasks;

  if (typeof document === 'undefined') return null;

  const content = (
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
        className="bg-slate-800 text-white px-3 py-1.5 flex items-center justify-between cursor-grab active:cursor-grabbing select-none"
      >
        <div className="flex items-center gap-2">
          
          <div className="flex flex-col gap-1">
            <div className="flex items-baseline gap-2">
              <span className="w-3.5 h-3.5 text-slate-400 inline-flex items-center justify-center">⋮⋮</span>
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-300 leading-none">
                Corridor
              </h3>
              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold text-white border border-white/50">
                {corridorText || pasillo} - {floorText || label || '—'}
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <span className="text-[11px] font-semibold uppercase text-slate-300">Layer:</span>
              <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold text-white border border-white/50">
                {layerDisplayName}
              </span>
            </div>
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
            title="Close"
          >
            <span className="w-4 h-4 inline-flex items-center justify-center text-white">✕</span>
          </button>
        </div>
      </div>

      {/* BODY (Contenido Interactivo) */}
      <div className="p-3 max-h-[70vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-2">
            <span className="w-3.5 h-3.5 text-blue-500 inline-flex items-center justify-center">⎓</span>
            Cables (Click to mark)
          </h4>
          <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full font-medium">
            Tasks: {completedTasks}/{totalTasks}
          </span>
        </div>

        <div className="space-y-1.5">
          {/* Cable card */}
          <div
            data-no-drag
            className={`
              flex flex-row justify-between p-2 rounded-lg border transition-colors
              ${installed ? 'bg-[#00A19A]/10 border-[#00A19A]/30' : 'bg-white border-slate-200'}
              ${savingChanges ? 'opacity-70 pointer-events-none' : ''}
            `}
          >
            <div className="flex flex-col justify-between w-full">
              <button
                type="button"
                data-no-drag
                onClick={toggleInstalacion}
                disabled={savingChanges || !!bloqueo}
                className={`
                  flex items-center gap-2 min-w-0 w-full text-left
                  transition-colors rounded
                  hover:bg-opacity-5
                  ${installed ? 'hover:bg-slate-300' : 'hover:bg-slate-100'}
                  ${savingChanges || !!bloqueo 
                    ? 'opacity-50 cursor-not-allowed' 
                    : 'cursor-pointer'
                  }
                `}
                title={bloqueo ? 'Cable is blocked. Remove block to enable.' : (installed ? 'Unmark as installed' : 'Mark as installed')}
              >
                <div
                  className={`
                    w-5 h-5 border-2 rounded flex items-center justify-center flex-none
                    transition-colors
                    ${installed 
                      ? 'border-[#00A19A] bg-white' 
                      : 'border-slate-300 bg-white'
                    }
                  `}
                >
                  {installed && <span className="text-[#00A19A] font-black text-xs">✓</span>}
                </div>

                <div className="min-w-0 w-full">
                  <div className="text-xs font-bold text-slate-800 whitespace-normal wrap-break-word">
                    {data.nombre_cable}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    ID: {data.numero_cable}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Date: {data.fecha_instalacion ?? '—'}
                  </div>
                </div>
                <div className="flex w-full justify-end">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      installed ? 'text-[#00A19A] bg-[#00A19A]/15' : 'text-slate-500 bg-slate-100'
                    }`}
                  >
                    {installed ? 'OK' : 'Not installed'}
                  </span>
                </div>
              </button>
              
              {/* Fila estilo captura: Certificación / Terminación / Inspección / Bloqueo */}
              <div className="grid grid-cols-2 gap-1 px-0.5 text-[11px] text-slate-700 mt-1">
                

                {/* Terminación */}
                <button
                  type="button"
                  data-no-drag
                  className={`inline-flex items-center gap-2 hover:text-slate-900
                            bg-white rounded-sm p-1 hover:bg-slate-300 ${
                    !installed || !!bloqueo ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleCampo('terminacion');
                  }}
                  disabled={savingChanges || !installed || !!bloqueo}
                  title={
                    bloqueo
                      ? 'Cable is blocked. Remove block to enable.'
                      : !installed
                      ? 'To terminate: must be installed first'
                      : 'Termination'
                  }
                >
                  <span className="text-slate-700">⌨</span>
                  <span
                    className={`w-3.5 h-3.5 border rounded flex items-center justify-center
                      ${terminacion ? 'border-[#00A19A]' : 'border-slate-300'}
                    `}
                  >
                    {terminacion && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                  </span>
                  <span>Termination</span>
                </button>

                {/* Certificación */}
                <button
                  type="button"
                  data-no-drag
                  className={`inline-flex items-center gap-2 hover:text-slate-900
                            bg-white rounded-sm p-1 hover:bg-slate-300 ${
                    !installed || !!bloqueo ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleCampo('certificacion');
                  }}
                  disabled={savingChanges || !installed || !!bloqueo}
                  title={
                    bloqueo
                      ? 'Cable is blocked. Remove block to enable.'
                      : !installed
                      ? 'To certify: must be installed first'
                      : 'Certification'
                  }
                >
                  <span className="text-slate-700">🏅</span>
                  <span
                    className={`w-3.5 h-3.5 border rounded flex items-center justify-center
                      ${certificacion ? 'border-[#00A19A]' : 'border-slate-300 bg-white'}
                    `}
                  >
                    {certificacion && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                  </span>
                  <span>Certification</span>
                </button>
                {/* Inspección */}
                <button
                  type="button"
                  data-no-drag
                  className={`inline-flex items-center gap-2 hover:text-slate-900
                            bg-white rounded-sm p-1 hover:bg-slate-300 ${
                    !installed || !certificacion || !terminacion || !!bloqueo
                      ? 'opacity-40 cursor-not-allowed'
                      : 'cursor-pointer'
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleCampo('inspeccion');
                  }}
                    disabled={
                      savingChanges ||
                      !installed ||
                      !certificacion ||
                      !terminacion ||
                      !!bloqueo
                    }
                  title={
                    bloqueo
                      ? 'Cable is blocked. Remove block to enable.'
                      : !installed
                      ? 'To inspect: must be installed first'
                      : !certificacion || !terminacion
                        ? 'To inspect: requires Certification + Termination'
                        : 'Inspection'
                  }
                >
                  <span className="text-slate-700">⚡</span>
                  <span
                    className={`w-3.5 h-3.5 border rounded flex items-center justify-center
                      ${inspeccion ? 'border-[#00A19A]' : 'border-slate-300'}
                    `}
                  >
                    {inspeccion && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                  </span>
                  <span>Inspection</span>
                </button>

                {/* Bloqueo */}
                <button
                  type="button"
                  data-no-drag
                  className={`inline-flex items-center gap-2 hover:text-white group
                             rounded-sm p-1 ${
                    ['rework', 'mantenimiento'].includes(bloqueo?.toLowerCase() || '') 
                      ? 'border-yellow-400 bg-yellow-300 hover:bg-yellow-400'
                      : bloqueo 
                        ? 'border-rose-400 bg-rose-300 hover:bg-rose-400'
                        : 'bg-white hover:bg-rose-400 group-hover:text-white cursor-pointer'
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    // Solo activar/desactivar el desplegable, no cambiar el estado del bloqueo
                    setBloqueoEnabled(!bloqueoEnabled);
                  }}
                  title={bloqueo ? `Blocked: ${bloqueo}` : 'Add block'}
                >
                  <Ban className={`w-3.5 h-3.5 ${
                    ['rework', 'mantenimiento'].includes(bloqueo?.toLowerCase() || '') 
                      ? 'text-yellow-600' 
                      : bloqueo 
                        ? 'text-rose-600' 
                        : 'text-rose-500 group-hover:text-white'
                  }`} />
                  <span
                    className={`w-3.5 h-3.5 border rounded flex items-center justify-center
                      ${['rework', 'mantenimiento'].includes(bloqueo?.toLowerCase() || '') 
                        ? 'border-white bg-yellow-500' 
                        : bloqueo 
                          ? 'border-white bg-rose-500' 
                          : 'border-rose-500 group-hover:border-white'
                      }
                    `}
                  >
                    {bloqueo && <span className="text-white font-black text-[10px]">✓</span>}
                  </span>
                  <span className={
                    bloqueo && ['rework', 'mantenimiento'].includes(bloqueo.trim().toLowerCase()) 
                      ? 'text-yellow-600 font-semibold' 
                      : bloqueo 
                        ? 'text-rose-600 font-semibold' 
                        : 'text-rose-500 group-hover:text-white'
                  }>{bloqueo ? (['rework', 'mantenimiento'].includes(bloqueo.trim().toLowerCase()) ? 'Rework' : 'Blocked') : 'Block'}</span>
                </button>
              </div>

              {/* BLOQUEO DE CABLE - Sección expandible */}
              {bloqueoEnabled && (
                <div className="mt-2 pt-2 border-t border-slate-200">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-no-drag
                      className={`inline-flex items-center gap-2 bg-white rounded-sm p-1.5 border transition-colors
                        ${bloqueo && ['blocked', 'bloqueo'].includes(bloqueo.trim().toLowerCase()) ? 'border-[#00A19A]/40 bg-[#00A19A]/10' : 'border-slate-200 hover:bg-slate-50'}
                      `}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (bloqueo && ['blocked', 'bloqueo'].includes(bloqueo.trim().toLowerCase())) {
                        // Si ya está activo, desactivarlo
                        setBloqueo(null);
                        // No limpiar observaciones en el estado local ni en el caché
                        // Mantener el valor actual de observaciones
                        // Solo actualizar bloqueo en el caché, no observaciones
                        updateCache(cable.layer, cable.cable.id, {
                          bloqueo: null,
                          // No incluir observaciones para conservar el valor actual
                        });
                      } else {
                        // Si está inactivo, activarlo
                        setBloqueo('blocked');
                        setBloqueoEnabled(true);
                        // Cuando se activa un bloqueo, todos los campos deben ponerse en false inmediatamente
                        setInstalled(false);
                        setCertificacion(false);
                        setTerminacion(false);
                        setInspeccion(false);
                        // Actualizar caché local inmediatamente
                        updateCache(cable.layer, cable.cable.id, {
                          bloqueo: 'blocked',
                          instalacion: false,
                          fecha_instalacion: null,
                          certificacion: false,
                          fecha_certificacion: null,
                          terminacion: false,
                          fecha_terminacion: null,
                          inspeccion: false,
                          fecha_inspeccion: null,
                        });
                      }
                      // checkForChanges se ejecutará automáticamente con el useEffect
                    }}
                    >
                      <span className={`w-3.5 h-3.5 border rounded flex items-center justify-center ${bloqueo && ['blocked', 'bloqueo'].includes(bloqueo.trim().toLowerCase()) ? 'border-[#00A19A]' : 'border-slate-300'}`}>
                        {bloqueo && ['blocked', 'bloqueo'].includes(bloqueo.trim().toLowerCase()) && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                      </span>
                      <span className="text-xs font-semibold text-slate-700">Blocked</span>
                    </button>

                    <button
                      type="button"
                      data-no-drag
                      className={`inline-flex items-center gap-2 bg-white rounded-sm p-1.5 border transition-colors
                        ${bloqueo && ['rework', 'mantenimiento'].includes(bloqueo.trim().toLowerCase()) ? 'border-[#00A19A]/40 bg-[#00A19A]/10' : 'border-slate-200 hover:bg-slate-50'}
                      `}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (bloqueo && ['rework', 'mantenimiento'].includes(bloqueo.trim().toLowerCase())) {
                        // Si ya está activo, desactivarlo
                        setBloqueo(null);
                        // No limpiar observaciones en el estado local ni en el caché
                        // Mantener el valor actual de observaciones
                        // Solo actualizar bloqueo en el caché, no observaciones
                        updateCache(cable.layer, cable.cable.id, {
                          bloqueo: null,
                          // No incluir observaciones para conservar el valor actual
                        });
                      } else {
                        // Si está inactivo o es otro tipo, activarlo como Rework
                        setBloqueo('rework');
                        setBloqueoEnabled(true);
                        // Cuando se activa un bloqueo, todos los campos deben ponerse en false inmediatamente
                        setInstalled(false);
                        setCertificacion(false);
                        setTerminacion(false);
                        setInspeccion(false);
                        // Actualizar caché local inmediatamente
                        updateCache(cable.layer, cable.cable.id, {
                          bloqueo: 'rework',
                          instalacion: false,
                          fecha_instalacion: null,
                          certificacion: false,
                          fecha_certificacion: null,
                          terminacion: false,
                          fecha_terminacion: null,
                          inspeccion: false,
                          fecha_inspeccion: null,
                        });
                      }
                      // checkForChanges se ejecutará automáticamente con el useEffect
                    }}
                    >
                      <span className={`w-3.5 h-3.5 border rounded flex items-center justify-center ${bloqueo && ['rework', 'mantenimiento'].includes(bloqueo.trim().toLowerCase()) ? 'border-[#00A19A]' : 'border-slate-300'}`}>
                        {bloqueo && ['rework', 'mantenimiento'].includes(bloqueo.trim().toLowerCase()) && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                      </span>
                      <span className="text-xs font-semibold text-slate-700">Rework</span>
                    </button>
                    </div>

                    {/* Observaciones */}
                    <div className="mt-2">
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Observations</label>
                      <textarea
                        data-no-drag
                        disabled={!bloqueo || savingBloqueo}
                        value={bloqueoObs}
                        onChange={(e) => {
                          setBloqueoObs(e.target.value);
                          // checkForChanges se ejecutará automáticamente con el useEffect
                        }}
                        placeholder={
                          !bloqueo
                            ? 'Select a type (Block or Rework)'
                            : 'Write an observation...'
                        }
                        className={`w-full min-h-[60px] resize-none rounded-md border px-2 py-1 text-xs outline-none
                          ${!bloqueo ? 'bg-slate-50 text-slate-400' : 'bg-white text-slate-700'}
                          ${savingBloqueo ? 'opacity-70' : ''}
                        `}
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                </div>
              )}
            </div>
          </div>

          {/* Periférico relacionado */}
          {periferico && (
            <div
              data-no-drag
              className={`
                flex flex-row justify-between p-2 rounded-lg border transition-colors
                ${perifericoInstalled ? 'bg-[#00A19A]/10 border-[#00A19A]/30' : 'bg-white border-slate-200'}
                ${savingChanges ? 'opacity-70 pointer-events-none' : ''}
              `}
            >
              <div className="flex flex-col justify-between w-full">
                <button
                  type="button"
                  data-no-drag
                  onClick={togglePerifericoInstalacion}
                  disabled={savingChanges || !!perifericoBloqueo}
                  className={`
                    flex items-center gap-2 min-w-0 w-full text-left
                    transition-colors rounded
                    hover:bg-opacity-5
                    ${perifericoInstalled ? 'hover:bg-slate-300' : 'hover:bg-slate-100'}
                    ${savingChanges || !!perifericoBloqueo
                      ? 'opacity-50 cursor-not-allowed' 
                      : 'cursor-pointer'
                    }
                  `}
                  title={perifericoBloqueo ? 'Peripheral is blocked. Remove block to enable.' : perifericoInstalled ? 'Unmark as installed' : 'Mark as installed'}
                >
                  <div
                    className={`
                      w-5 h-5 border-2 rounded flex items-center justify-center flex-none
                      transition-colors
                      ${perifericoInstalled 
                        ? 'border-[#00A19A] bg-white' 
                        : 'border-slate-300 bg-white'
                      }
                    `}
                  >
                    {perifericoInstalled && <span className="text-[#00A19A] font-black text-xs">✓</span>}
                  </div>

                  <div className="min-w-0 w-full">
                    <div className="text-xs font-bold text-slate-800 whitespace-normal wrap-break-word">
                      {periferico.nombre}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {periferico.descripcion && (
                        <span className="line-clamp-1">{periferico.descripcion}</span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Date: {periferico.fecha_instalacion ?? '—'}
                    </div>
                  </div>
                  <div className="flex w-full justify-end">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        perifericoInstalled ? 'text-[#00A19A] bg-[#00A19A]/15' : 'text-slate-500 bg-slate-100'
                      }`}
                    >
                      {perifericoInstalled ? 'OK' : 'Not installed'}
                    </span>
                  </div>
                </button>
                
                {/* Fila estilo captura: Certificación / Terminación / Inspección */}
                <div className="grid grid-cols-2 gap-1 px-0.5 text-[11px] text-slate-700 mt-1">
                  

                  {/* Terminación */}
                  <button
                    type="button"
                    data-no-drag
                    className={`inline-flex items-center gap-2 hover:text-slate-900
                              bg-white rounded-sm p-1 hover:bg-slate-300 ${
                      !perifericoInstalled || !!perifericoBloqueo ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePerifericoCampo('terminacion');
                    }}
                    disabled={savingChanges || !perifericoInstalled || !!perifericoBloqueo}
                    title={
                      perifericoBloqueo
                        ? 'Peripheral is blocked. Remove block to enable.'
                        : !perifericoInstalled
                        ? 'To terminate: must be installed first'
                        : 'Termination'
                    }
                  >
                    <span className="text-slate-700">⌨</span>
                    <span
                      className={`w-3.5 h-3.5 border rounded flex items-center justify-center
                        ${perifericoTerminacion ? 'border-[#00A19A]' : 'border-slate-300'}
                      `}
                    >
                      {perifericoTerminacion && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                    </span>
                    <span>Termination</span>
                  </button>

                  {/* Certificación */}
                  <button
                    type="button"
                    data-no-drag
                    className={`inline-flex items-center gap-2 hover:text-slate-900
                              bg-white rounded-sm p-1 hover:bg-slate-300 ${
                      !perifericoInstalled || !!perifericoBloqueo ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePerifericoCampo('certificacion');
                    }}
                    disabled={savingChanges || !perifericoInstalled || !!perifericoBloqueo}
                    title={
                      perifericoBloqueo
                        ? 'Peripheral is blocked. Remove block to enable.'
                        : !perifericoInstalled
                        ? 'To certify: must be installed first'
                        : 'Certification'
                    }
                  >
                    <span className="text-slate-700">🏅</span>
                    <span
                      className={`w-3.5 h-3.5 border rounded flex items-center justify-center
                        ${perifericoCertificacion ? 'border-[#00A19A]' : 'border-slate-300 bg-white'}
                      `}
                    >
                      {perifericoCertificacion && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                    </span>
                    <span>Certification</span>
                  </button>

                  {/* Inspección */}
                  <button
                    type="button"
                    data-no-drag
                    className={`inline-flex items-center gap-2 hover:text-slate-900
                              bg-white rounded-sm p-1 hover:bg-slate-300 ${
                      !perifericoInstalled || !perifericoCertificacion || !perifericoTerminacion || !!perifericoBloqueo
                        ? 'opacity-40 cursor-not-allowed'
                        : 'cursor-pointer'
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePerifericoCampo('inspeccion');
                    }}
                    disabled={
                      savingChanges ||
                      !perifericoInstalled ||
                      !perifericoCertificacion ||
                      !perifericoTerminacion ||
                      !!perifericoBloqueo
                    }
                    title={
                      perifericoBloqueo
                        ? 'Peripheral is blocked. Remove block to enable.'
                        : !perifericoInstalled
                        ? 'To inspect: must be installed first'
                        : !perifericoCertificacion || !perifericoTerminacion
                          ? 'To inspect: requires Certification + Termination'
                          : 'Inspection'
                    }
                  >
                    <span className="text-slate-700">⚡</span>
                    <span
                      className={`w-3.5 h-3.5 border rounded flex items-center justify-center
                        ${perifericoInspeccion ? 'border-[#00A19A]' : 'border-slate-300'}
                      `}
                    >
                      {perifericoInspeccion && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                    </span>
                    <span>Inspection</span>
                  </button>

                  {/* Bloqueo */}
                  <button
                    type="button"
                    data-no-drag
                    className={`inline-flex items-center gap-2 hover:text-white group
                             rounded-sm p-1 ${
                      ['rework', 'mantenimiento'].includes(perifericoBloqueo?.toLowerCase() || '') 
                        ? 'border-yellow-400 bg-yellow-300 hover:bg-yellow-400'
                        : perifericoBloqueo 
                          ? 'border-rose-400 bg-rose-300 hover:bg-rose-400'
                          : 'bg-white hover:bg-rose-400 group-hover:text-white cursor-pointer'
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      // Solo activar/desactivar el desplegable, no cambiar el estado del bloqueo
                      setPerifericoBloqueoEnabled(!perifericoBloqueoEnabled);
                    }}
                    title={perifericoBloqueo ? `Blocked: ${perifericoBloqueo}` : 'Add block'}
                  >
                    <Ban className={`w-3.5 h-3.5 ${
                      ['rework', 'mantenimiento'].includes(perifericoBloqueo?.toLowerCase() || '') 
                        ? 'text-yellow-600' 
                        : perifericoBloqueo 
                          ? 'text-rose-600' 
                          : 'text-rose-500 group-hover:text-white'
                    }`} />
                    <span
                      className={`w-3.5 h-3.5 border rounded flex items-center justify-center
                        ${['rework', 'mantenimiento'].includes(perifericoBloqueo?.toLowerCase() || '') 
                          ? 'border-white bg-yellow-500' 
                          : perifericoBloqueo 
                            ? 'border-white bg-rose-500' 
                            : 'border-rose-500 group-hover:border-white'
                        }
                      `}
                    >
                      {perifericoBloqueo && <span className="text-white font-black text-[10px]">✓</span>}
                    </span>
                  <span className={
                    perifericoBloqueo && ['rework', 'mantenimiento'].includes(perifericoBloqueo.trim().toLowerCase()) 
                      ? 'text-yellow-600 font-semibold' 
                      : perifericoBloqueo 
                        ? 'text-rose-600 font-semibold' 
                        : 'text-rose-500 group-hover:text-white'
                  }>{perifericoBloqueo ? (['rework', 'mantenimiento'].includes(perifericoBloqueo.trim().toLowerCase()) ? 'Rework' : 'Blocked') : 'Block'}</span>
                  </button>
                </div>

                {/* BLOQUEO DE PERIFÉRICO - Sección expandible */}
                {perifericoBloqueoEnabled && (
                  <div className="mt-2 pt-2 border-t border-slate-200">
                    <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          data-no-drag
                          className={`inline-flex items-center gap-2 bg-white rounded-sm p-1.5 border transition-colors
                            ${perifericoBloqueo && ['blocked', 'bloqueo'].includes(perifericoBloqueo.trim().toLowerCase()) ? 'border-[#00A19A]/40 bg-[#00A19A]/10' : 'border-slate-200 hover:bg-slate-50'}
                          `}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (perifericoBloqueo && ['blocked', 'bloqueo'].includes(perifericoBloqueo.trim().toLowerCase())) {
                          // Si ya está activo, desactivarlo
                          setPerifericoBloqueo(null);
                          // No limpiar observaciones en el estado local ni en el caché
                          // Mantener el valor actual de observaciones
                          // Solo actualizar bloqueo en el caché, no observaciones
                          updatePerifericoCache(periferico.id, {
                            bloqueo: null,
                            // No incluir observaciones para conservar el valor actual
                          });
                        } else {
                          // Si está inactivo, activarlo
                          setPerifericoBloqueo('blocked');
                          setPerifericoBloqueoEnabled(true);
                          // Cuando se activa un bloqueo, todos los campos deben ponerse en false inmediatamente
                          setPerifericoInstalled(false);
                          setPerifericoCertificacion(false);
                          setPerifericoTerminacion(false);
                          setPerifericoInspeccion(false);
                          // Actualizar caché local inmediatamente
                          updatePerifericoCache(periferico.id, {
                            bloqueo: 'blocked',
                            instalacion: false,
                            fecha_instalacion: null,
                            certificacion: false,
                            fecha_certificacion: null,
                            terminacion: false,
                            fecha_terminacion: null,
                            inspeccion: false,
                            fecha_inspeccion: null,
                          });
                        }
                        // checkForChanges se ejecutará automáticamente con el useEffect
                      }}
                        >
                          <span className={`w-3.5 h-3.5 border rounded flex items-center justify-center ${perifericoBloqueo && ['blocked', 'bloqueo'].includes(perifericoBloqueo.trim().toLowerCase()) ? 'border-[#00A19A]' : 'border-slate-300'}`}>
                            {perifericoBloqueo && ['blocked', 'bloqueo'].includes(perifericoBloqueo.trim().toLowerCase()) && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                          </span>
                          <span className="text-xs font-semibold text-slate-700">Blocked</span>
                        </button>

                        <button
                          type="button"
                          data-no-drag
                          className={`inline-flex items-center gap-2 bg-white rounded-sm p-1.5 border transition-colors
                            ${perifericoBloqueo && ['rework', 'mantenimiento'].includes(perifericoBloqueo.trim().toLowerCase()) ? 'border-[#00A19A]/40 bg-[#00A19A]/10' : 'border-slate-200 hover:bg-slate-50'}
                          `}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (perifericoBloqueo && ['rework', 'mantenimiento'].includes(perifericoBloqueo.trim().toLowerCase())) {
                          // Si ya está activo, desactivarlo
                          setPerifericoBloqueo(null);
                          // No limpiar observaciones en el estado local ni en el caché
                          // Mantener el valor actual de observaciones
                          // Solo actualizar bloqueo en el caché, no observaciones
                          updatePerifericoCache(periferico.id, {
                            bloqueo: null,
                            // No incluir observaciones para conservar el valor actual
                          });
                        } else {
                          // Si está inactivo, activarlo
                          setPerifericoBloqueo('rework');
                          setPerifericoBloqueoEnabled(true);
                          // Cuando se activa un bloqueo, todos los campos deben ponerse en false inmediatamente
                          setPerifericoInstalled(false);
                          setPerifericoCertificacion(false);
                          setPerifericoTerminacion(false);
                          setPerifericoInspeccion(false);
                          // Actualizar caché local inmediatamente
                          updatePerifericoCache(periferico.id, {
                            bloqueo: 'rework',
                            instalacion: false,
                            fecha_instalacion: null,
                            certificacion: false,
                            fecha_certificacion: null,
                            terminacion: false,
                            fecha_terminacion: null,
                            inspeccion: false,
                            fecha_inspeccion: null,
                          });
                        }
                        // checkForChanges se ejecutará automáticamente con el useEffect
                      }}
                        >
                          <span className={`w-3.5 h-3.5 border rounded flex items-center justify-center ${perifericoBloqueo && ['rework', 'mantenimiento'].includes(perifericoBloqueo.trim().toLowerCase()) ? 'border-[#00A19A]' : 'border-slate-300'}`}>
                            {perifericoBloqueo && ['rework', 'mantenimiento'].includes(perifericoBloqueo.trim().toLowerCase()) && <span className="text-[#00A19A] font-black text-[10px]">✓</span>}
                          </span>
                          <span className="text-xs font-semibold text-slate-700">Rework</span>
                        </button>
                      </div>

                      {/* Observaciones */}
                      <div className="mt-2">
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Observations</label>
                        <textarea
                          data-no-drag
                          disabled={!perifericoBloqueo || savingPerifericoBloqueo}
                          value={perifericoBloqueoObs}
                          onChange={(e) => {
                            setPerifericoBloqueoObs(e.target.value);
                            // checkForChanges se ejecutará automáticamente con el useEffect
                          }}
                          placeholder={
                            !perifericoBloqueo
                              ? 'Select a type (Block or Rework)'
                              : 'Write an observation...'
                          }
                          className={`w-full min-h-[60px] resize-none rounded-md border px-2 py-1 text-xs outline-none
                            ${!perifericoBloqueo ? 'bg-slate-50 text-slate-400' : 'bg-white text-slate-700'}
                            ${savingPerifericoBloqueo ? 'opacity-70' : ''}
                          `}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(content, document.body);
};

export default PasilloModal;
