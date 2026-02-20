import { api } from '@/lib/axios';
import type {
  AvanceReporte,
  AvancePasillos,
  HabitacionConCables,
  Cable,
  BloqueoCable,
  PasilloConCables,
  CablePasillo,
  PerifericoSeguridad,
  PerifericoWifi,
} from '@/features/avance-obra/types/types';

type ApiAvanceResponse = Record<string, HabitacionConCables[]>;

const mapAvanceObra = (data: ApiAvanceResponse): AvanceReporte =>
  Object.entries(data).map(([label, habitaciones]) => {
    const match = label.match(/\d+/);
    const piso = match ? Number(match[0]) : null;
    return { label, piso, habitaciones };
  });

export const getAvanceObra = async (): Promise<AvanceReporte> => {
    const { data } = await api.get<ApiAvanceResponse>('/avance-obra/');
    return mapAvanceObra(data);
};

type ApiPasillosResponse = Record<string, PasilloConCables[]>;

const mapAvancePasillos = (data: ApiPasillosResponse): AvancePasillos =>
  Object.entries(data).map(([label, pasillos]) => {
    const match = label.match(/\d+/);
    const piso = match ? Number(match[0]) : null;
    return { label, piso, pasillos };
  });

export const getAvanceObraCctv = async (): Promise<AvancePasillos> => {
  const { data } = await api.get<ApiPasillosResponse>('/avance-obra-cctv/');
  return mapAvancePasillos(data);
};

export const getAvanceObraWifi = async (): Promise<AvancePasillos> => {
  const { data } = await api.get<ApiPasillosResponse>('/avance-obra-wifi/');
  return mapAvancePasillos(data);
};

// Actualizar instalación de cables de pasillo (CCTV / WIFI)
export const patchInstalacionPasillo = async (
  capa: 'CCTV' | 'WI-FI',
  id: number,
  updates: Partial<CablePasillo>,
): Promise<CablePasillo> => {
  const endpoint = capa === 'CCTV' ? '/avance-obra-cctv-update' : '/avance-obra-wifi-update';
  const { data } = await api.patch<CablePasillo>(`${endpoint}/${id}/`, updates);
  return data;
};


// API encargada de actualizar el estado de instalacion de un cable
export const patchEstadoCable = async (
  id: number,
  field: 'instalacion' | 'certificacion' | 'terminacion' | 'inspeccion',
  value: boolean,
): Promise<Cable & { numero_habitacion: string }> => {
  const { data } = await api.patch<Cable & { numero_habitacion: string }>(
    `/avance-obra-update/${id}/`, 
    { [field]: value }, // Construcción dinámica del objeto JSON
  );
  return data;
};

export type BloqueoTipo = 'Bloqueo' | 'Mantenimiento';
export type BloqueoTipoBackend = 'blocked' | 'rework';

export const postBloqueoCable = async (params: {
  habitacion_numero: string;
  nombre: BloqueoTipo | BloqueoTipoBackend | null;
  observaciones?: string | null;
}): Promise<BloqueoCable> => {
  // El backend espera 'blocked' o 'rework', pero el frontend puede enviar 'Bloqueo' o 'Mantenimiento'
  // O null para limpiar el bloqueo sin borrar el registro
  let nombreBackend: string | null = params.nombre;
  if (params.nombre === 'Bloqueo') {
    nombreBackend = 'blocked';
  } else if (params.nombre === 'Mantenimiento') {
    nombreBackend = 'rework';
  }
  
  const { data } = await api.post<BloqueoCable>('/bloqueos-cable/', {
    ...params,
    nombre: nombreBackend,
  });
  return data;
};

export const deleteBloqueoCable = async (bloqueoId: number): Promise<void> => {
  await api.delete(`/bloqueos-cable/${bloqueoId}/`);
};

// --- Periféricos ---
export const getPerifericosSeguridad = async (cableId?: number): Promise<PerifericoSeguridad[]> => {
  const params = cableId ? { cable: cableId } : {};
  const { data } = await api.get<PerifericoSeguridad[]>('/perifericos-seguridad/', { params });
  return data;
};

export const getPerifericosWifi = async (cableId?: number): Promise<PerifericoWifi[]> => {
  const params = cableId ? { cable: cableId } : {};
  const { data } = await api.get<PerifericoWifi[]>('/perifericos-wifi/', { params });
  return data;
};

export const patchPerifericoSeguridad = async (
  id: number,
  updates: Partial<PerifericoSeguridad>,
): Promise<PerifericoSeguridad> => {
  const { data } = await api.patch<PerifericoSeguridad>(`/perifericos-seguridad/${id}/`, updates);
  return data;
};

export const patchPerifericoWifi = async (
  id: number,
  updates: Partial<PerifericoWifi>,
): Promise<PerifericoWifi> => {
  const { data } = await api.patch<PerifericoWifi>(`/perifericos-wifi/${id}/`, updates);
  return data;
};

export const postPerifericoSeguridad = async (
  periferico: Omit<PerifericoSeguridad, 'id' | 'fecha_instalacion' | 'cable_numero' | 'cable_nombre'>,
): Promise<PerifericoSeguridad> => {
  const { data } = await api.post<PerifericoSeguridad>('/perifericos-seguridad/', periferico);
  return data;
};

export const postPerifericoWifi = async (
  periferico: Omit<PerifericoWifi, 'id' | 'fecha_instalacion' | 'cable_numero' | 'cable_nombre'>,
): Promise<PerifericoWifi> => {
  const { data } = await api.post<PerifericoWifi>('/perifericos-wifi/', periferico);
  return data;
};