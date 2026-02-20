import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getEstadisticasCompletas } from '@/pages/pagina-principal/services/estadisticasService';
import type { EstadisticasCompletasData } from '@/pages/pagina-principal/services/estadisticasService';
import type {
  HabitacionConCables,
  CablePasillo,
  PerifericoSeguridad,
  PerifericoWifi,
} from '@/features/avance-obra/types/types';

export interface ProgresoGeneral {
  total: number;
  completas: number;
  enProceso: number;
  incompletas: number;
  bloqueadas: number;
  mantenimiento: number;
  porcentajeCompleto: number;
  porcentajeEnProceso: number;
}

export interface EstadisticasHabitaciones {
  totalHabitaciones: number;
  habitacionesDisponibles: number;
  habitacionesIncompletas: number;
  habitacionesEnProceso: number;
  habitacionesCompletas: number;
  habitacionesBloqueadas: number;
  habitacionesMantenimiento: number;
}

export interface EstadisticasCables {
  totalCables: number;
  totalCablesInstalados: number;
  totalCablesIptv: number;
  totalCablesIptvInstalados: number;
  totalCablesVoip: number;
  totalCablesVoipInstalados: number;
  totalCablesCctv: number;
  totalCablesCctvInstalados: number;
  totalCablesWifi: number;
  totalCablesWifiInstalados: number;
  totalCablesBlocked: number;
  totalCablesRework: number;
}

export interface EstadisticasPiso {
  piso: number;
  totalHabitaciones: number;
  completas: number;
  enProceso: number;
  incompletas: number;
  bloqueadas: number;
  mantenimiento: number;
  porcentajeCompleto: number;
  totalCables: number;
  cablesInstalados: number;
}

export interface EstadisticasPerifericos {
  totalSeguridad: number;
  instaladosSeguridad: number;
  totalWifi: number;
  instaladosWifi: number;
}

export interface DashboardData {
  progresoGeneral: ProgresoGeneral;
  estadisticasHabitaciones: EstadisticasHabitaciones;
  estadisticasCables: EstadisticasCables;
  estadisticasPorPiso: EstadisticasPiso[];
  estadisticasPerifericos: EstadisticasPerifericos;
}

const tieneBloqueoHabitacion = (
  bloqueos: Array<{ nombre: string | null }> | null | undefined,
  tipo: 'Bloqueo' | 'Mantenimiento',
): boolean => {
  if (!bloqueos || bloqueos.length === 0) return false;
  const variants = tipo.toLowerCase() === 'bloqueo' ? ['bloqueo', 'blocked'] : ['mantenimiento', 'rework'];
  return bloqueos.some((b) => b.nombre && variants.includes(b.nombre.trim().toLowerCase()));
};

const tieneBloqueoCable = (bloqueo: string | null | undefined, tipo: 'Blocked' | 'Rework'): boolean => {
  if (!bloqueo) return false;
  const variants = tipo.toLowerCase() === 'blocked' ? ['blocked', 'bloqueo'] : ['rework', 'mantenimiento'];
  return variants.includes(bloqueo.trim().toLowerCase());
};

const estaBloqueada = (hab: HabitacionConCables): boolean => {
  if (tieneBloqueoHabitacion(hab.bloqueo, 'Bloqueo')) return true;
  const cables = hab.cables ?? [];
  return cables.some((cable) => tieneBloqueoCable(cable.bloqueo, 'Blocked'));
};

const estaEnMantenimiento = (hab: HabitacionConCables): boolean => {
  if (tieneBloqueoHabitacion(hab.bloqueo, 'Mantenimiento')) return true;
  const cables = hab.cables ?? [];
  return cables.some((cable) => tieneBloqueoCable(cable.bloqueo, 'Rework'));
};

const cableCompleto = (cable: HabitacionConCables['cables'][0]): boolean => {
  return cable.instalacion && cable.certificacion && cable.terminacion && cable.inspeccion;
};

const cableInstalado = (cable: HabitacionConCables['cables'][0]): boolean => {
  return cable.instalacion;
};

export const useEstadisticasCompletas = (
  activePiso: number | 'ALL' = 'ALL',
): {
  data: DashboardData | undefined;
  isLoading: boolean;
  error: Error | null;
} => {
  const { data: estadisticasData, isLoading, error } = useQuery<EstadisticasCompletasData>({
    queryKey: ['estadisticas-completas'],
    queryFn: getEstadisticasCompletas,
    staleTime: 30000,
    refetchOnWindowFocus: true,
  });

  const data = useMemo<DashboardData | undefined>(() => {
    if (!estadisticasData) return undefined;

    const filtrarPorPiso = <T extends { piso?: number | null; label?: string }>(items: T[]): T[] => {
      if (activePiso === 'ALL') return items;
      return items.filter(
        (item) => item.piso === activePiso || item.label?.includes(String(activePiso)),
      );
    };

    // === HABITACIONES ===
    const pisosHabitaciones = filtrarPorPiso(estadisticasData.habitaciones);
    const habitaciones: HabitacionConCables[] = pisosHabitaciones.flatMap((p) => p.habitaciones ?? []);

    // Detectar tipos de cable UTP
    const tipoCablesMap = new Map<string, 'IPTv' | 'VoIP'>();
    habitaciones.forEach((hab) => {
      hab.cables?.forEach((cable) => {
        const nombre = (cable.nombre_cable ?? '').trim().toLowerCase();
        if (nombre && !tipoCablesMap.has(nombre)) {
          if (tipoCablesMap.size === 0) {
            tipoCablesMap.set(nombre, 'IPTv');
          } else if (tipoCablesMap.size === 1) {
            tipoCablesMap.set(nombre, 'VoIP');
          }
        }
      });
    });

    const getTipoCable = (nombreCable: string): 'IPTv' | 'VoIP' | null => {
      const nombre = nombreCable.trim().toLowerCase();
      return tipoCablesMap.get(nombre) ?? null;
    };

    // Calcular estadísticas de habitaciones
    let totalHabitaciones = 0;
    let habitacionesDisponibles = 0;
    let habitacionesCompletas = 0;
    let habitacionesEnProceso = 0;
    let habitacionesIncompletas = 0;
    let habitacionesBloqueadas = 0;
    let habitacionesMantenimiento = 0;

    habitaciones.forEach((hab) => {
      totalHabitaciones += 1;
      const cables = hab.cables ?? [];

      if (estaBloqueada(hab)) {
        habitacionesBloqueadas += 1;
        return;
      }

      if (estaEnMantenimiento(hab)) {
        habitacionesMantenimiento += 1;
        return;
      }

      if (cables.length === 0) {
        habitacionesDisponibles += 1;
        return;
      }

      const cablesInstalados = cables.filter(cableInstalado).length;

      if (cablesInstalados === 0) {
        habitacionesDisponibles += 1;
        return;
      }

      if (cablesInstalados === 1) {
        habitacionesIncompletas += 1;
        return;
      }

      if (cablesInstalados >= 2) {
        const cablesCompletos = cables.filter((c) => cableInstalado(c) && cableCompleto(c)).length;
        if (cablesCompletos === cablesInstalados) {
          habitacionesCompletas += 1;
        } else {
          habitacionesEnProceso += 1;
        }
      }
    });

    // === CABLES ===
    let totalCablesIptv = 0;
    let totalCablesIptvInstalados = 0;
    let totalCablesVoip = 0;
    let totalCablesVoipInstalados = 0;

    habitaciones.forEach((hab) => {
      hab.cables?.forEach((cable) => {
        const tipo = getTipoCable(cable.nombre_cable);
        if (tipo === 'IPTv') {
          totalCablesIptv += 1;
          if (cable.instalacion) totalCablesIptvInstalados += 1;
        } else if (tipo === 'VoIP') {
          totalCablesVoip += 1;
          if (cable.instalacion) totalCablesVoipInstalados += 1;
        }
      });
    });

    // Cables CCTV
    const pisosCctv = filtrarPorPiso(estadisticasData.pasillosCctv);
    const pasillosCctv = pisosCctv.flatMap((p) => p.pasillos ?? []);
    const cablesCctv: CablePasillo[] = pasillosCctv.flatMap((pa) => pa.cables ?? []);
    const totalCablesCctv = cablesCctv.length;
    const totalCablesCctvInstalados = cablesCctv.filter((c) => c.instalacion).length;

    // Cables WIFI
    const pisosWifi = filtrarPorPiso(estadisticasData.pasillosWifi);
    const pasillosWifi = pisosWifi.flatMap((p) => p.pasillos ?? []);
    const cablesWifi: CablePasillo[] = pasillosWifi.flatMap((pa) => pa.cables ?? []);
    const totalCablesWifi = cablesWifi.length;
    const totalCablesWifiInstalados = cablesWifi.filter((c) => c.instalacion).length;

    const totalCables =
      totalCablesIptv + totalCablesVoip + totalCablesCctv + totalCablesWifi;
    const totalCablesInstalados =
      totalCablesIptvInstalados +
      totalCablesVoipInstalados +
      totalCablesCctvInstalados +
      totalCablesWifiInstalados;

    // Bloqueos y Rework
    const totalCablesBlocked =
      cablesCctv.filter((c) => tieneBloqueoCable(c.bloqueo, 'Blocked')).length +
      cablesWifi.filter((c) => tieneBloqueoCable(c.bloqueo, 'Blocked')).length +
      habitaciones
        .flatMap((h) => h.cables ?? [])
        .filter((c) => tieneBloqueoCable(c.bloqueo, 'Blocked')).length;

    const totalCablesRework =
      cablesCctv.filter((c) => tieneBloqueoCable(c.bloqueo, 'Rework')).length +
      cablesWifi.filter((c) => tieneBloqueoCable(c.bloqueo, 'Rework')).length +
      habitaciones
        .flatMap((h) => h.cables ?? [])
        .filter((c) => tieneBloqueoCable(c.bloqueo, 'Rework')).length;

    // === PERIFÉRICOS ===
    // Los periféricos están relacionados con cables, y los cables están en pasillos que tienen piso
    // Para filtrar por piso, necesitamos:
    // 1. Obtener los cables de los pasillos del piso seleccionado
    // 2. Filtrar los periféricos que pertenecen a esos cables
    
    // Obtener IDs de cables CCTV del piso seleccionado
    const pisosPasillosCctv = filtrarPorPiso(estadisticasData.pasillosCctv);
    const pasillosCctvFiltrados = pisosPasillosCctv.flatMap((p) => p.pasillos ?? []);
    const cablesCctvIds = new Set(
      pasillosCctvFiltrados.flatMap((pa) => pa.cables ?? []).map((c) => c.id)
    );

    // Obtener IDs de cables WIFI del piso seleccionado
    const pisosPasillosWifi = filtrarPorPiso(estadisticasData.pasillosWifi);
    const pasillosWifiFiltrados = pisosPasillosWifi.flatMap((p) => p.pasillos ?? []);
    const cablesWifiIds = new Set(
      pasillosWifiFiltrados.flatMap((pa) => pa.cables ?? []).map((c) => c.id)
    );

    // Filtrar periféricos: solo los que pertenecen a cables del piso seleccionado
    const todosPerifericosSeguridad: PerifericoSeguridad[] = estadisticasData.perifericosSeguridad ?? [];
    const todosPerifericosWifi: PerifericoWifi[] = estadisticasData.perifericosWifi ?? [];

    const perifericosSeguridad = todosPerifericosSeguridad.filter(
      (p) => p.cable != null && cablesCctvIds.has(p.cable)
    );
    const perifericosWifi = todosPerifericosWifi.filter(
      (p) => p.cable != null && cablesWifiIds.has(p.cable)
    );

    const totalSeguridad = perifericosSeguridad.length;
    const instaladosSeguridad = perifericosSeguridad.filter((p) => p.instalacion).length;
    const totalWifi = perifericosWifi.length;
    const instaladosWifi = perifericosWifi.filter((p) => p.instalacion).length;

    // === ESTADÍSTICAS POR PISO ===
    const estadisticasPorPiso: EstadisticasPiso[] = [];

    if (activePiso === 'ALL') {
      const pisosUnicos = new Set<number>();
      estadisticasData.habitaciones.forEach((p) => {
        if (p.piso != null) pisosUnicos.add(p.piso);
      });

      pisosUnicos.forEach((piso) => {
        const habsPiso = estadisticasData.habitaciones
          .filter((p) => p.piso === piso)
          .flatMap((p) => p.habitaciones ?? []);

        let completas = 0;
        let enProceso = 0;
        let incompletas = 0;
        let bloqueadas = 0;
        let mantenimiento = 0;
        let totalCablesPiso = 0;
        let cablesInstaladosPiso = 0;

        habsPiso.forEach((hab) => {
          const cables = hab.cables ?? [];
          totalCablesPiso += cables.length;
          cablesInstaladosPiso += cables.filter(cableInstalado).length;

          if (estaBloqueada(hab)) {
            bloqueadas += 1;
            return;
          }
          if (estaEnMantenimiento(hab)) {
            mantenimiento += 1;
            return;
          }
          if (cables.length === 0) return;

          const cablesInstalados = cables.filter(cableInstalado).length;
          if (cablesInstalados === 1) {
            incompletas += 1;
          } else if (cablesInstalados >= 2) {
            const cablesCompletos = cables.filter((c) => cableInstalado(c) && cableCompleto(c)).length;
            if (cablesCompletos === cablesInstalados) {
              completas += 1;
            } else {
              enProceso += 1;
            }
          }
        });

        estadisticasPorPiso.push({
          piso,
          totalHabitaciones: habsPiso.length,
          completas,
          enProceso,
          incompletas,
          bloqueadas,
          mantenimiento,
          porcentajeCompleto: habsPiso.length > 0 ? Math.round((completas / habsPiso.length) * 100) : 0,
          totalCables: totalCablesPiso,
          cablesInstalados: cablesInstaladosPiso,
        });
      });
    }

    // === PROGRESO GENERAL ===
    const porcentajeCompleto =
      totalHabitaciones > 0 ? Math.round((habitacionesCompletas / totalHabitaciones) * 100) : 0;
    const porcentajeEnProceso =
      totalHabitaciones > 0 ? Math.round((habitacionesEnProceso / totalHabitaciones) * 100) : 0;

    return {
      progresoGeneral: {
        total: totalHabitaciones,
        completas: habitacionesCompletas,
        enProceso: habitacionesEnProceso,
        incompletas: habitacionesIncompletas,
        bloqueadas: habitacionesBloqueadas,
        mantenimiento: habitacionesMantenimiento,
        porcentajeCompleto,
        porcentajeEnProceso,
      },
      estadisticasHabitaciones: {
        totalHabitaciones,
        habitacionesDisponibles,
        habitacionesIncompletas,
        habitacionesEnProceso,
        habitacionesCompletas,
        habitacionesBloqueadas,
        habitacionesMantenimiento,
      },
      estadisticasCables: {
        totalCables,
        totalCablesInstalados,
        totalCablesIptv,
        totalCablesIptvInstalados,
        totalCablesVoip,
        totalCablesVoipInstalados,
        totalCablesCctv,
        totalCablesCctvInstalados,
        totalCablesWifi,
        totalCablesWifiInstalados,
        totalCablesBlocked,
        totalCablesRework,
      },
      estadisticasPorPiso,
      estadisticasPerifericos: {
        totalSeguridad,
        instaladosSeguridad,
        totalWifi,
        instaladosWifi,
      },
    };
  }, [estadisticasData, activePiso]);

  return {
    data,
    isLoading,
    error: error as Error | null,
  };
};
