import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getEstadisticasCompletas } from '@/pages/pagina-principal/services/estadisticasService';
import type { EstadisticasCompletasData } from '@/pages/pagina-principal/services/estadisticasService';
import type {
  HabitacionConCables,
  CablePasillo,
} from '@/features/avance-obra/types/types';
import type {
  ReporteCableado,
  ReporteCategoria,
  ReporteCategoriaId,
  ReporteMetric,
} from '../types';

type ResolvedCable = {
  tipo: ReporteCategoriaId;
  instalacion: boolean;
  certificacion: boolean;
  terminacion: boolean;
  inspeccion: boolean;
  bloqueado: boolean;
  rework: boolean;
  fecha_instalacion?: string | null;
  fecha_certificacion?: string | null;
  fecha_terminacion?: string | null;
  fecha_inspeccion?: string | null;
};

const normalize = (value?: string | null) => value?.trim().toLowerCase() ?? '';

// Definimos las columnas de fechas que queremos mostrar (imitando la imagen)
const COLUMNAS_FECHAS = [
  '2025-12-12',
  '2025-12-19',
  '2025-12-20',
  '2026-01-05',
  '2026-01-07',
  '2026-01-08',
  '2026-01-09',
  '2026-01-10', // Hoy
];

const tieneBloqueoHabitacion = (
  habitacion: HabitacionConCables,
  tipo: 'bloqueo' | 'mantenimiento',
): boolean => {
  const variants = tipo === 'bloqueo' ? ['bloqueo', 'blocked'] : ['mantenimiento', 'rework'];
  return Boolean(
    habitacion?.bloqueo?.some((b) => variants.includes(normalize(b.nombre))),
  );
};

const tieneBloqueoCable = (
  bloqueo: string | null | undefined,
  tipo: 'blocked' | 'rework',
): boolean => {
  const variants = tipo === 'blocked' ? ['blocked', 'bloqueo'] : ['rework', 'mantenimiento'];
  return variants.includes(normalize(bloqueo));
};

const resolverTipoCableUTP = (habitaciones: HabitacionConCables[]) => {
  const map = new Map<string, ReporteCategoriaId>();

  habitaciones.forEach((hab) => {
    hab.cables?.forEach((cable) => {
      const nombre = normalize(cable.nombre_cable);
      if (!nombre || map.has(nombre)) return;

      if (map.size === 0) {
        map.set(nombre, 'iptv');
      } else if (map.size === 1) {
        map.set(nombre, 'voip');
      }
    });
  });

  return (nombreCable: string): ReporteCategoriaId | undefined => {
    const key = normalize(nombreCable);
    if (map.has(key)) return map.get(key);

    if (map.size === 0) return 'iptv';
    if (map.size === 1) return 'voip';
    return undefined;
  };
};

const buildMetric = (
  cables: ResolvedCable[],
  key: ReporteMetric['key'],
  label: string,
): ReporteMetric => {
  const total = cables.length;
  const completados = cables.filter((c) => c[key]).length;
  const bloqueados = cables.filter((c) => c.bloqueado).length;
  const rework = cables.filter((c) => c.rework).length;
  const porcentaje = total > 0 ? Math.round((completados / total) * 100) : 0;

  const fechaField: keyof ResolvedCable =
    key === 'instalacion'
      ? 'fecha_instalacion'
      : key === 'certificacion'
        ? 'fecha_certificacion'
        : key === 'terminacion'
          ? 'fecha_terminacion'
          : 'fecha_inspeccion';

  const fechas = cables
    .map((c) => c[fechaField])
    .filter((f): f is string => Boolean(f));
  
  const ultimaFecha =
    fechas.length > 0
      ? fechas.reduce((latest, current) =>
          new Date(current) > new Date(latest) ? current : latest,
        )
      : null;

  // Calcular histórico para las columnas
  const history: Record<string, number> = {};
  COLUMNAS_FECHAS.forEach((fechaStr) => {
    const targetDate = new Date(fechaStr);
    const count = cables.filter((c) => {
      const f = c[fechaField];
      if (!f) return false;
      return new Date(f) <= targetDate;
    }).length;
    history[fechaStr] = count;
  });

  return {
    key,
    label,
    total,
    completados,
    bloqueados,
    rework,
    porcentaje,
    ultimaFecha,
    history,
  };
};

const buildCategoria = (
  id: ReporteCategoriaId,
  titulo: string,
  descripcion: string,
  icono: ReporteCategoria['icono'],
  cables: ResolvedCable[],
): ReporteCategoria => {
  const metrics: ReporteMetric[] = [
    buildMetric(cables, 'instalacion', 'Cable Run'),
    buildMetric(cables, 'certificacion', 'Cable Certification'),
    buildMetric(cables, 'terminacion', 'Cable Termination'),
    buildMetric(cables, 'inspeccion', 'Cable Inspection'),
  ];

  const global =
    metrics.length > 0
      ? Math.round(
          metrics.reduce((acc, metric) => acc + metric.porcentaje, 0) /
            metrics.length,
        )
      : 0;

  return {
    id,
    titulo,
    descripcion,
    icono,
    totalPuntos: cables.length,
    global,
    metrics,
    columnasFechas: COLUMNAS_FECHAS,
  };
};

const mapPasillosToCables = (
  pasillos: { pasillos?: { cables?: CablePasillo[] }[] }[],
  tipo: ReporteCategoriaId,
): ResolvedCable[] => {
  return pasillos
    .flatMap((p) => p.pasillos ?? [])
    .flatMap((pa) => pa.cables ?? [])
    .map<ResolvedCable>((cable) => ({
      tipo,
      instalacion: cable.instalacion,
      certificacion: cable.certificacion,
      terminacion: cable.terminacion,
      inspeccion: cable.inspeccion,
      bloqueado: tieneBloqueoCable(cable.bloqueo, 'blocked'),
      rework: tieneBloqueoCable(cable.bloqueo, 'rework'),
      fecha_instalacion: cable.fecha_instalacion,
      fecha_certificacion: cable.fecha_certificacion,
      fecha_terminacion: cable.fecha_terminacion,
      fecha_inspeccion: cable.fecha_inspeccion,
    }));
};

const labelsPorKey: Record<ReporteMetric['key'], string> = {
  instalacion: 'Cable Run',
  certificacion: 'Cable Certification',
  terminacion: 'Cable Termination',
  inspeccion: 'Cable Inspection',
};

const buildGlobal = (cables: ResolvedCable[]): ReporteMetric[] =>
  (['instalacion', 'certificacion', 'terminacion', 'inspeccion'] as const).map(
    (key) => buildMetric(cables, key, labelsPorKey[key]),
  );

const defaultData: ReporteCableado = {
  categorias: [],
  estadoGlobal: [],
  columnasFechas: COLUMNAS_FECHAS,
  totales: {
    totalCables: 0,
    instalados: 0,
    certificados: 0,
    terminados: 0,
    inspeccionados: 0,
    bloqueados: 0,
    rework: 0,
    progresoGeneral: 0,
  },
};

export const useReporteCableado = (orientation: 'ALL' | 'WEST' | 'EAST' = 'ALL') => {
  const query = useQuery<EstadisticasCompletasData>({
    queryKey: ['estadisticas-completas'],
    queryFn: getEstadisticasCompletas,
    staleTime: 30000,
    refetchOnWindowFocus: true,
  });

  const data = useMemo<ReporteCableado>(() => {
    if (!query.data) return defaultData;

    const { habitaciones, pasillosCctv, pasillosWifi } = query.data;

    // Función para filtrar por orientación
    const filtrarHabitaciones = (habs: HabitacionConCables[]): HabitacionConCables[] => {
      if (orientation === 'ALL') return habs;
      return habs.filter(h => {
        const habOri = (h.orientacion || '').toLowerCase();
        const targetOri = orientation.toLowerCase();
        if (targetOri === 'east') return habOri === 'east' || habOri === 'este';
        if (targetOri === 'west') return habOri === 'west' || habOri === 'oeste';
        return false;
      });
    };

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

    const habitacionesListaRaw = habitaciones.flatMap(
      (piso) => piso.habitaciones ?? [],
    );
    const habitacionesLista = filtrarHabitaciones(habitacionesListaRaw);
    const resolverTipo = resolverTipoCableUTP(habitacionesLista);

    const cablesIptv: ResolvedCable[] = [];
    const cablesVoip: ResolvedCable[] = [];

    habitacionesLista.forEach((hab) => {
      const bloqueada = tieneBloqueoHabitacion(hab, 'bloqueo');
      const mantenimiento = tieneBloqueoHabitacion(hab, 'mantenimiento');

      hab.cables?.forEach((cable) => {
        const tipo = resolverTipo(cable.nombre_cable ?? '');
        if (!tipo) return;

        const cableResuelto: ResolvedCable = {
          tipo,
          instalacion: cable.instalacion,
          certificacion: cable.certificacion,
          terminacion: cable.terminacion,
          inspeccion: cable.inspeccion,
          bloqueado: bloqueada || tieneBloqueoCable(cable.bloqueo, 'blocked'),
          rework: mantenimiento || tieneBloqueoCable(cable.bloqueo, 'rework'),
          fecha_instalacion: cable.fecha_instalacion,
          fecha_certificacion: cable.fecha_certificacion,
          fecha_terminacion: cable.fecha_terminacion,
          fecha_inspeccion: cable.fecha_inspeccion,
        };

        if (tipo === 'iptv') cablesIptv.push(cableResuelto);
        if (tipo === 'voip') cablesVoip.push(cableResuelto);
      });
    });

    const pasillosWifiFiltered = pasillosWifi.map(piso => ({
      ...piso,
      pasillos: filtrarPasillos(piso.pasillos ?? [])
    }));
    const pasillosCctvFiltered = pasillosCctv.map(piso => ({
      ...piso,
      pasillos: filtrarPasillos(piso.pasillos ?? [])
    }));

    const cablesWifi = mapPasillosToCables(pasillosWifiFiltered, 'wifi');
    const cablesCctv = mapPasillosToCables(pasillosCctvFiltered, 'cctv');

    const todasLasCategorias = [
      buildCategoria(
        'iptv',
        'ROOM TVS',
        'IPTV progress per room',
        'tv',
        cablesIptv,
      ),
      buildCategoria(
        'voip',
        'ROOM TELEPHONES',
        'Telephony (VoIP) per room',
        'phone',
        cablesVoip,
      ),
      buildCategoria(
        'wifi',
        'HALLWAY WI-FI',
        'Wi-Fi coverage in hallways',
        'wifi',
        cablesWifi,
      ),
      buildCategoria(
        'cctv',
        'CCTV',
        'Security and CCTV in hallways',
        'camera',
        cablesCctv,
      ),
    ];

    const categorias = todasLasCategorias.filter(
      (categoria) => categoria.totalPuntos > 0,
    );

    const todosLosCables: ResolvedCable[] = [
      ...cablesIptv,
      ...cablesVoip,
      ...cablesWifi,
      ...cablesCctv,
    ];

    const estadoGlobal = buildGlobal(todosLosCables);
    const progresoGeneral =
      estadoGlobal.length > 0
        ? Math.round(
            estadoGlobal.reduce(
              (acc, metric) => acc + metric.porcentaje,
              0,
            ) / estadoGlobal.length,
          )
        : 0;

    return {
      categorias,
      estadoGlobal,
      columnasFechas: COLUMNAS_FECHAS,
      totales: {
        totalCables: todosLosCables.length,
        instalados: estadoGlobal.find((m) => m.key === 'instalacion')
          ?.completados ?? 0,
        certificados: estadoGlobal.find((m) => m.key === 'certificacion')
          ?.completados ?? 0,
        terminados: estadoGlobal.find((m) => m.key === 'terminacion')
          ?.completados ?? 0,
        inspeccionados: estadoGlobal.find((m) => m.key === 'inspeccion')
          ?.completados ?? 0,
        bloqueados: todosLosCables.filter((c) => c.bloqueado).length,
        rework: todosLosCables.filter((c) => c.rework).length,
        progresoGeneral,
      },
    };
  }, [query.data, orientation]);

  return {
    ...query,
    data,
  };
};