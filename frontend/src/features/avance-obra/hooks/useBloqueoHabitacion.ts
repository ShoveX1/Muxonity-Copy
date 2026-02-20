import { useState, useEffect, useMemo, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { postBloqueoCable} from '../services/avanceService';
import type { HabitacionConCables, BloqueoCable, AvanceReporte, Cable } from '../types/types';

interface UseBloqueoHabitacionProps {
  habitacion: HabitacionConCables | null;
  updateHabitacionInReporte: (
    old: AvanceReporte | undefined,
    numeroHabitacion: string,
    updater: (h: HabitacionConCables) => HabitacionConCables,
  ) => AvanceReporte | undefined;
}

export const useBloqueoHabitacion = ({ habitacion, updateHabitacionInReporte }: UseBloqueoHabitacionProps) => {
  const queryClient = useQueryClient();

  // Estado de bloqueos (solo para lectura, necesario para calcular bloqueo automático)
  const [bloqueos, setBloqueos] = useState<BloqueoCable[]>([]);

  // Sincronizar bloqueos cuando cambia la habitación
  useEffect(() => {
    if (habitacion) {
      setBloqueos(habitacion.bloqueo ?? []);
    } else {
      setBloqueos([]);
    }
  }, [habitacion]);

  // Mapa de bloqueos por nombre para acceso rápido
  const bloqueosByNombre = useMemo(() => {
    const map = new Map<string, BloqueoCable>();
    for (const b of bloqueos) map.set(b.nombre, b);
    return map;
  }, [bloqueos]);

  // Función para calcular el bloqueo de habitación basado en los cables
  const calcularBloqueoHabitacion = useCallback((cablesList: Cable[]): 'blocked' | 'rework' | null => {
    if (!cablesList || cablesList.length === 0) return null;

    const hasBlocked = cablesList.some((c) => c.bloqueo && ['blocked', 'bloqueo'].includes(c.bloqueo.toLowerCase()));
    const hasRework = cablesList.some((c) => c.bloqueo && ['rework', 'mantenimiento'].includes(c.bloqueo.toLowerCase()));

    // Prioridad: si hay algún cable con "Blocked", la habitación debe tener "blocked"
    if (hasBlocked) {
      return 'blocked';
    }

    // Si no hay "Blocked" pero hay "Rework", la habitación debe tener "rework"
    if (hasRework) {
      return 'rework';
    }

    // Si no hay bloqueos en los cables, no hay bloqueo en la habitación
    return null;
  }, []);

  // Función para actualizar automáticamente el bloqueo de habitación basado en los cables
  const actualizarBloqueoHabitacionAutomatico = useCallback(async (cablesList: Cable[]) => {
    if (!habitacion) return;

    const bloqueoCalculado = calcularBloqueoHabitacion(cablesList);
    
    // El backend devuelve 'blocked'/'rework', pero el frontend usa 'Bloqueo'/'Mantenimiento'
    // Necesitamos buscar en ambos formatos (normalizados a minúsculas)
    const normalizedBloqueos = bloqueos.map(b => ({ ...b, normalizedNombre: b.nombre.toLowerCase() }));
    const bloqueoActualBlocked = normalizedBloqueos.find(b => ['blocked', 'bloqueo'].includes(b.normalizedNombre));
    const bloqueoActualRework = normalizedBloqueos.find(b => ['rework', 'mantenimiento'].includes(b.normalizedNombre));
    const bloqueoActual = bloqueoActualBlocked || bloqueoActualRework;
    
    // Mapear el nombre del bloqueo actual a 'blocked'/'rework' para comparar
    let nombreBloqueoActualMapeado: 'blocked' | 'rework' | null = null;
    if (bloqueoActual) {
      if (['blocked', 'bloqueo'].includes(bloqueoActual.nombre.toLowerCase())) {
        nombreBloqueoActualMapeado = 'blocked';
      } else if (['rework', 'mantenimiento'].includes(bloqueoActual.nombre.toLowerCase())) {
        nombreBloqueoActualMapeado = 'rework';
      }
    }

    // Si el bloqueo calculado es igual al actual, no hacer nada
    if (bloqueoCalculado === nombreBloqueoActualMapeado) {
      return;
    }

    try {
      // Si el bloqueo calculado es diferente al actual, actualizar (incluye ponerlo en null)
      if (bloqueoCalculado !== nombreBloqueoActualMapeado) {
        // Siempre usamos postBloqueoCable (que ahora es un Upsert en el backend)
        const updated = await postBloqueoCable({
          habitacion_numero: String(habitacion.numero),
          nombre: bloqueoCalculado, // 'blocked', 'rework' o null
          observaciones: bloqueoActual?.observaciones || null, // Mantener observaciones si existen
        });

        // Actualizar estado local
        setBloqueos(updated.nombre ? [updated] : []);

        // Actualizar caché global
        queryClient.setQueryData(['avance-obra'], (old: AvanceReporte | undefined) =>
          updateHabitacionInReporte(old, String(habitacion.numero), (hab) => ({
            ...hab,
            bloqueo: updated.nombre ? [updated] : [],
          })),
        );
      }

      // Invalidar estadísticas
      queryClient.invalidateQueries({ queryKey: ['estadisticas-completas'] });
    } catch (e) {
      console.error('Error al actualizar bloqueo de habitación:', e);
    }
  }, [habitacion, calcularBloqueoHabitacion, bloqueos, updateHabitacionInReporte, queryClient]);

  // Exponer estado y funciones
  return {
    bloqueos,
    setBloqueos,
    actualizarBloqueoHabitacionAutomatico,
    bloqueosByNombre,
  };
};
