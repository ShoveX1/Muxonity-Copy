import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getEstadisticasCompletas } from '../services/estadisticasService';
import type { EstadisticasCompletasData } from '../services/estadisticasService';
import type { HabitacionConCables } from '@/features/avance-obra/types/types';

/**
 * Interfaz con todas las estadísticas de habitaciones por estado
 */
export interface EstadisticasPorHabitacion {
  // === TOTALES ===
  totalHabitaciones: number; // Total de habitaciones

  // === ESTADOS ===
  habitacionesIncompletas: number; // Habitaciones con un solo cable instalado
  habitacionesEnProceso: number; // Ambos cables instalados pero sin todas las validaciones
  habitacionesCompletas: number; // Ambos cables instalados y todas las validaciones en true
  habitacionesBloqueadas: number; // Habitaciones con bloqueo "Bloqueo" o cables con bloqueo "Blocked"
  habitacionesMantenimiento: number; // Habitaciones con bloqueo "Mantenimiento" o cables con bloqueo "Rework"
}

/**
 * Hook que calcula estadísticas de habitaciones por estado
 * Estados: Incompleta, En Proceso, Completa, Bloqueada, Mantenimiento
 * 
 * @param activePiso Piso activo para filtrar ('ALL' para todos los pisos)
 * @param orientation Orientación activa para filtrar ('ALL', 'WEST', 'EAST')
 * @returns Estadísticas de habitaciones por estado
 */
export const useEstadisticasPorHabitacion = (
  activePiso: number | 'ALL' = 'ALL',
  orientation: 'ALL' | 'WEST' | 'EAST' = 'ALL',
): {
  data: EstadisticasPorHabitacion;
  isLoading: boolean;
  error: Error | null;
} => {
  // Obtener todos los datos de las APIs
  const { data: estadisticasData, isLoading, error } = useQuery<EstadisticasCompletasData>({
    queryKey: ['estadisticas-completas'],
    queryFn: getEstadisticasCompletas,
    staleTime: 30000, // 30 segundos
    refetchOnWindowFocus: true,
  });

  // Calcular todas las estadísticas
  const data = useMemo<EstadisticasPorHabitacion>(() => {
    // Inicializar contadores en 0
    const estadisticas: EstadisticasPorHabitacion = {
      totalHabitaciones: 0,
      habitacionesIncompletas: 0,
      habitacionesEnProceso: 0,
      habitacionesCompletas: 0,
      habitacionesBloqueadas: 0,
      habitacionesMantenimiento: 0,
    };

    if (!estadisticasData) {
      return estadisticas;
    }

    // Función auxiliar para filtrar por piso y orientación
    const filtrarHabitaciones = (habs: HabitacionConCables[]): HabitacionConCables[] => {
      let filtered = habs;
      
      if (orientation !== 'ALL') {
        filtered = filtered.filter(h => {
          const habOri = (h.orientacion || '').toLowerCase();
          const targetOri = orientation.toLowerCase();
          if (targetOri === 'east') return habOri === 'east' || habOri === 'este';
          if (targetOri === 'west') return habOri === 'west' || habOri === 'oeste';
          return false;
        });
      }
      
      return filtered;
    };

    const filtrarPisos = <T extends { piso?: number | null; label?: string }>(
      items: T[],
    ): T[] => {
      if (activePiso === 'ALL') return items;
      return items.filter(
        (item) => item.piso === activePiso || item.label?.includes(String(activePiso)),
      );
    };

    // === OBTENER HABITACIONES ===
    const pisosHabitaciones = filtrarPisos(estadisticasData.habitaciones);
    const habitacionesRaw: HabitacionConCables[] = pisosHabitaciones.flatMap(
      (p) => p.habitaciones ?? [],
    );
    const habitaciones = filtrarHabitaciones(habitacionesRaw);

    // Función auxiliar para verificar si una habitación tiene bloqueo o mantenimiento
    const tieneBloqueoHabitacion = (
      bloqueos: Array<{ nombre: string | null }> | null | undefined,
      tipo: 'Bloqueo' | 'Mantenimiento',
    ): boolean => {
      if (!bloqueos || bloqueos.length === 0) return false;
      const variants = tipo.toLowerCase() === 'bloqueo' ? ['bloqueo', 'blocked'] : ['mantenimiento', 'rework'];
      return bloqueos.some(
        (b) => b.nombre && variants.includes(b.nombre.trim().toLowerCase()),
      );
    };

    // Función auxiliar para verificar si un cable tiene bloqueo "Blocked" o "Rework"
    const tieneBloqueoCable = (
      bloqueo: string | null | undefined,
      tipo: 'Blocked' | 'Rework',
    ): boolean => {
      if (!bloqueo) return false;
      const variants = tipo.toLowerCase() === 'blocked' ? ['blocked', 'bloqueo'] : ['rework', 'mantenimiento'];
      return variants.includes(bloqueo.trim().toLowerCase());
    };

    // Función para verificar si una habitación está bloqueada (Bloqueo/Blocked)
    const estaBloqueada = (hab: HabitacionConCables): boolean => {
      // Verificar bloqueo a nivel de habitación
      if (tieneBloqueoHabitacion(hab.bloqueo, 'Bloqueo')) {
        return true;
      }

      // Verificar bloqueo a nivel de cables
      const cables = hab.cables ?? [];
      return cables.some((cable) => tieneBloqueoCable(cable.bloqueo, 'Blocked'));
    };

    // Función para verificar si una habitación está en mantenimiento (Mantenimiento/Rework)
    const estaEnMantenimiento = (hab: HabitacionConCables): boolean => {
      // Verificar mantenimiento a nivel de habitación
      if (tieneBloqueoHabitacion(hab.bloqueo, 'Mantenimiento')) {
        return true;
      }

      // Verificar mantenimiento a nivel de cables
      const cables = hab.cables ?? [];
      return cables.some((cable) => tieneBloqueoCable(cable.bloqueo, 'Rework'));
    };

    // Función para verificar si un cable está completamente validado
    const cableCompleto = (cable: HabitacionConCables['cables'][0]): boolean => {
      return (
        cable.instalacion &&
        cable.certificacion &&
        cable.terminacion &&
        cable.inspeccion
      );
    };

    // Función para verificar si un cable está instalado
    const cableInstalado = (cable: HabitacionConCables['cables'][0]): boolean => {
      return cable.instalacion;
    };

    // Procesar cada habitación
    habitaciones.forEach((hab) => {
      estadisticas.totalHabitaciones += 1;

      const cables = hab.cables ?? [];

      // Prioridad 1: Verificar si está bloqueada o en mantenimiento
      if (estaBloqueada(hab)) {
        estadisticas.habitacionesBloqueadas += 1;
        return; // No evaluar otros estados si está bloqueada
      }

      if (estaEnMantenimiento(hab)) {
        estadisticas.habitacionesMantenimiento += 1;
        return; // No evaluar otros estados si está en mantenimiento
      }

      // Si no hay cables, no se cuenta en ningún estado específico
      if (cables.length === 0) {
        return;
      }

      // Contar cables instalados
      const cablesInstalados = cables.filter(cableInstalado).length;

      // Estado: Incompleta (un solo cable instalado)
      if (cablesInstalados === 1) {
        estadisticas.habitacionesIncompletas += 1;
        return;
      }

      // Si hay 2 o más cables instalados, verificar si están completos
      if (cablesInstalados >= 2) {
        // Verificar si todos los cables instalados están completos
        const cablesCompletos = cables.filter(
          (c) => cableInstalado(c) && cableCompleto(c),
        ).length;

        // Estado: Completa (todos los cables instalados están completos)
        if (cablesCompletos === cablesInstalados) {
          estadisticas.habitacionesCompletas += 1;
          return;
        }

        // Estado: En Proceso (hay cables instalados pero no todos están completos)
        estadisticas.habitacionesEnProceso += 1;
        return;
      }

      // Si no hay cables instalados, no se cuenta en ningún estado específico
    });

    return estadisticas;
  }, [estadisticasData, activePiso, orientation]);

  return {
    data,
    isLoading,
    error: error as Error | null,
  };
};
