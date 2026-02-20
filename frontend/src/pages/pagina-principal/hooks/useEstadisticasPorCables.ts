import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getEstadisticasCompletas } from '../services/estadisticasService';
import type { EstadisticasCompletasData } from '../services/estadisticasService';
import type {
  HabitacionConCables,
  CablePasillo,
} from '@/features/avance-obra/types/types';

/**
 * Interfaz con todas las variables numéricas que se mostrarán en el frontend
 */
export interface EstadisticasPorCables {
  // === CONTEO DE CABLES POR TIPO ===
  totalCablesVoip: number; // Total de cables VoIP
  totalCablesIptv: number; // Total de cables IPTv
  totalCablesCctv: number; // Total de cables CCTV
  totalCablesWifi: number; // Total de cables WIFI
  totalCables: number; // Total de todos los cables

  // === CONTEO DE CABLES INSTALADOS (instalacion: true) ===
  totalCablesVoipInstalados: number; // Total de cables VoIP instalados
  totalCablesIptvInstalados: number; // Total de cables IPTv instalados
  totalCablesCctvInstalados: number; // Total de cables CCTV instalados
  totalCablesWifiInstalados: number; // Total de cables WIFI instalados
  totalCablesInstalados: number; // Total de cables instalados

  // === CONTEO DE CABLES BLOQUEADOS (bloqueo: "blocked") ===
  totalCablesVoipBlocked: number; // Total de cables VoIP bloqueados
  totalCablesIptvBlocked: number; // Total de cables IPTv bloqueados
  totalCablesCctvBlocked: number; // Total de cables CCTV bloqueados
  totalCablesWifiBlocked: number; // Total de cables WIFI bloqueados
  totalCablesBlocked: number; // Total de cables bloqueados

  // === CONTEO DE CABLES REWORK (bloqueo: "rework") ===
  totalCablesVoipRework: number; // Total de cables VoIP en rework
  totalCablesIptvRework: number; // Total de cables IPTv en rework
  totalCablesCctvRework: number; // Total de cables CCTV en rework
  totalCablesWifiRework: number; // Total de cables WIFI en rework
  totalCablesRework: number; // Total de cables en rework

  // === CONTEO DE AVANCES ESPECÍFICOS (Solo IPTv y VoIP de habitaciones) ===
  totalCablesIptvTerminados: number;
  totalCablesIptvCertificados: number;
  totalCablesIptvInspeccionados: number;
  totalCablesVoipTerminados: number;
  totalCablesVoipCertificados: number;
  totalCablesVoipInspeccionados: number;

  // === AVANCES CCTV ===
  totalCablesCctvTerminados: number;
  totalCablesCctvCertificados: number;
  totalCablesCctvInspeccionados: number;

  // === AVANCES WIFI ===
  totalCablesWifiTerminados: number;
  totalCablesWifiCertificados: number;
  totalCablesWifiInspeccionados: number;
}

/**
 * Hook que cuenta todos los cables por tipo
 * Tipos de cables: CCTV, VoIP, IPTv, WIFI
 * 
 * @param activePiso Piso activo para filtrar ('ALL' para todos los pisos)
 * @param orientation Orientación activa para filtrar ('ALL', 'WEST', 'EAST')
 * @returns Estadísticas con el conteo de cables por tipo
 */
export const useEstadisticasPorCables = (
  activePiso: number | 'ALL' = 'ALL',
  orientation: 'ALL' | 'WEST' | 'EAST' = 'ALL',
): {
  data: EstadisticasPorCables;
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
  const data = useMemo<EstadisticasPorCables>(() => {
    // Inicializar contadores de cables en 0
    const estadisticas: EstadisticasPorCables = {
      totalCablesCctv: 0,
      totalCablesVoip: 0,
      totalCablesIptv: 0,
      totalCablesWifi: 0,
      totalCables: 0,
      totalCablesVoipInstalados: 0,
      totalCablesIptvInstalados: 0,
      totalCablesCctvInstalados: 0,
      totalCablesWifiInstalados: 0,
      totalCablesInstalados: 0,
      totalCablesVoipBlocked: 0,
      totalCablesIptvBlocked: 0,
      totalCablesCctvBlocked: 0,
      totalCablesWifiBlocked: 0,
      totalCablesBlocked: 0,
      totalCablesVoipRework: 0,
      totalCablesIptvRework: 0,
      totalCablesCctvRework: 0,
      totalCablesWifiRework: 0,
      totalCablesRework: 0,
      totalCablesIptvTerminados: 0,
      totalCablesIptvCertificados: 0,
      totalCablesIptvInspeccionados: 0,
      totalCablesVoipTerminados: 0,
      totalCablesVoipCertificados: 0,
      totalCablesVoipInspeccionados: 0,
      totalCablesCctvTerminados: 0,
      totalCablesCctvCertificados: 0,
      totalCablesCctvInspeccionados: 0,
      totalCablesWifiTerminados: 0,
      totalCablesWifiCertificados: 0,
      totalCablesWifiInspeccionados: 0,
    };

    if (!estadisticasData) {
      return estadisticas;
    }

    // Función auxiliar para filtrar por piso y orientación
    const filtrarData = <T extends { piso?: number | null; label?: string; orientacion?: string }>(
      items: T[],
    ): T[] => {
      let filtered = items;
      
      // Filtrar por piso
      if (activePiso !== 'ALL') {
        filtered = filtered.filter(
          (item) => item.piso === activePiso || item.label?.includes(String(activePiso)),
        );
      }

      return filtered;
    };

    // Función para filtrar habitaciones por orientación
    const filtrarHabitaciones = (habs: HabitacionConCables[]): HabitacionConCables[] => {
      if (orientation === 'ALL') return habs;
      return habs.filter(h => {
        const habOri = (h.orientacion || '').toLowerCase();
        const targetOri = orientation.toLowerCase();
        // Mapeo flexible por si viene "este" o "oeste" en vez de "east" o "west"
        if (targetOri === 'east') return habOri === 'east' || habOri === 'este';
        if (targetOri === 'west') return habOri === 'west' || habOri === 'oeste';
        return false;
      });
    };

    // Función para filtrar pasillos por orientación
    const filtrarPasillos = (pasillos: { orientacion: string; cables: CablePasillo[] }[]): typeof pasillos => {
      if (orientation === 'ALL') return pasillos;
      return pasillos.filter(p => {
        const pasOri = (p.orientacion || '').toLowerCase();
        const targetOri = orientation.toLowerCase();
        if (targetOri === 'east') return pasOri === 'east' || pasOri === 'este';
        if (targetOri === 'west') return pasOri === 'west' || pasOri === 'oeste';
        return false;
      });
    };

    // === CONTAR CABLES DE HABITACIONES (UTP: IPTv y VoIP) ===
    const pisosHabitaciones = filtrarData(estadisticasData.habitaciones);
    const habitacionesRaw: HabitacionConCables[] = pisosHabitaciones.flatMap(
      (p) => p.habitaciones ?? [],
    );
    const habitaciones = filtrarHabitaciones(habitacionesRaw);

    // Detectar tipos de cable UTP (Television y Telefonia) basado en nombre_cable
    const tipoCablesMap = new Map<string, 'IPTv' | 'VoIP'>();
    habitaciones.forEach((hab) => {
      hab.cables?.forEach((cable) => {
        const nombre = (cable.nombre_cable ?? '').trim().toLowerCase();
        if (nombre && !tipoCablesMap.has(nombre)) {
          // El primer tipo encontrado será IPTv, el segundo VoIP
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

    // Función auxiliar para verificar si un cable tiene bloqueo "blocked" o "rework"
    const tieneBloqueo = (bloqueo: string | null | undefined, tipo: 'Blocked' | 'Rework'): boolean => {
      if (!bloqueo) return false;
      const variants = tipo.toLowerCase() === 'blocked' ? ['blocked', 'bloqueo'] : ['rework', 'mantenimiento'];
      return variants.includes(bloqueo.trim().toLowerCase());
    };

    // Contar cables IPTv y VoIP de las habitaciones
    habitaciones.forEach((hab) => {
      hab.cables?.forEach((cable) => {
        const tipo = getTipoCable(cable.nombre_cable);
        if (tipo === 'IPTv') {
          estadisticas.totalCablesIptv += 1;
          if (cable.instalacion) estadisticas.totalCablesIptvInstalados += 1;
          if (cable.terminacion) estadisticas.totalCablesIptvTerminados += 1;
          if (cable.certificacion) estadisticas.totalCablesIptvCertificados += 1;
          if (cable.inspeccion) estadisticas.totalCablesIptvInspeccionados += 1;
          if (tieneBloqueo(cable.bloqueo, 'Blocked')) estadisticas.totalCablesIptvBlocked += 1;
          if (tieneBloqueo(cable.bloqueo, 'Rework')) estadisticas.totalCablesIptvRework += 1;
        } else if (tipo === 'VoIP') {
          estadisticas.totalCablesVoip += 1;
          if (cable.instalacion) estadisticas.totalCablesVoipInstalados += 1;
          if (cable.terminacion) estadisticas.totalCablesVoipTerminados += 1;
          if (cable.certificacion) estadisticas.totalCablesVoipCertificados += 1;
          if (cable.inspeccion) estadisticas.totalCablesVoipInspeccionados += 1;
          if (tieneBloqueo(cable.bloqueo, 'Blocked')) estadisticas.totalCablesVoipBlocked += 1;
          if (tieneBloqueo(cable.bloqueo, 'Rework')) estadisticas.totalCablesVoipRework += 1;
        }
      });
    });

    // === CONTAR CABLES CCTV ===
    const pisosCctv = filtrarData(estadisticasData.pasillosCctv);
    const pasillosCctvRaw = pisosCctv.flatMap((p) => p.pasillos ?? []);
    const pasillosCctv = filtrarPasillos(pasillosCctvRaw);
    const cablesCctv: CablePasillo[] = pasillosCctv.flatMap((pa) => pa.cables ?? []);
    estadisticas.totalCablesCctv = cablesCctv.length;
    estadisticas.totalCablesCctvInstalados = cablesCctv.filter((c) => c.instalacion).length;
    estadisticas.totalCablesCctvTerminados = cablesCctv.filter((c) => c.terminacion).length;
    estadisticas.totalCablesCctvCertificados = cablesCctv.filter((c) => c.certificacion).length;
    estadisticas.totalCablesCctvInspeccionados = cablesCctv.filter((c) => c.inspeccion).length;
    estadisticas.totalCablesCctvBlocked = cablesCctv.filter((c) => tieneBloqueo(c.bloqueo, 'Blocked')).length;
    estadisticas.totalCablesCctvRework = cablesCctv.filter((c) => tieneBloqueo(c.bloqueo, 'Rework')).length;

    // === CONTAR CABLES WIFI ===
    const pisosWifi = filtrarData(estadisticasData.pasillosWifi);
    const pasillosWifiRaw = pisosWifi.flatMap((p) => p.pasillos ?? []);
    const pasillosWifi = filtrarPasillos(pasillosWifiRaw);
    const cablesWifi: CablePasillo[] = pasillosWifi.flatMap((pa) => pa.cables ?? []);
    estadisticas.totalCablesWifi = cablesWifi.length;
    estadisticas.totalCablesWifiInstalados = cablesWifi.filter((c) => c.instalacion).length;
    estadisticas.totalCablesWifiTerminados = cablesWifi.filter((c) => c.terminacion).length;
    estadisticas.totalCablesWifiCertificados = cablesWifi.filter((c) => c.certificacion).length;
    estadisticas.totalCablesWifiInspeccionados = cablesWifi.filter((c) => c.inspeccion).length;
    estadisticas.totalCablesWifiBlocked = cablesWifi.filter((c) => tieneBloqueo(c.bloqueo, 'Blocked')).length;
    estadisticas.totalCablesWifiRework = cablesWifi.filter((c) => tieneBloqueo(c.bloqueo, 'Rework')).length;

    // === TOTAL DE TODOS LOS CABLES ===
    estadisticas.totalCables =
      estadisticas.totalCablesCctv +
      estadisticas.totalCablesVoip +
      estadisticas.totalCablesIptv +
      estadisticas.totalCablesWifi;

    // === TOTAL DE CABLES INSTALADOS ===
    estadisticas.totalCablesInstalados =
      estadisticas.totalCablesCctvInstalados +
      estadisticas.totalCablesVoipInstalados +
      estadisticas.totalCablesIptvInstalados +
      estadisticas.totalCablesWifiInstalados;

    // === TOTAL DE CABLES BLOQUEADOS ===
    estadisticas.totalCablesBlocked =
      estadisticas.totalCablesCctvBlocked +
      estadisticas.totalCablesVoipBlocked +
      estadisticas.totalCablesIptvBlocked +
      estadisticas.totalCablesWifiBlocked;

    // === TOTAL DE CABLES REWORK ===
    estadisticas.totalCablesRework =
      estadisticas.totalCablesCctvRework +
      estadisticas.totalCablesVoipRework +
      estadisticas.totalCablesIptvRework +
      estadisticas.totalCablesWifiRework;

    return estadisticas;
  }, [estadisticasData, activePiso, orientation]);

  return {
    data,
    isLoading,
    error: error as Error | null,
  };
};
