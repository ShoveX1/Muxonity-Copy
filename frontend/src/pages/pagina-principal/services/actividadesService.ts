import { api } from '@/lib/axios';

export type ActivityType = 'complete' | 'incomplete' | 'blocked';

export interface ActivityItem {
  id: number;
  habitacion: string;
  piso: number;
  descripcion: string;
  tiempo: string;
  tipo: ActivityType;
}

export interface ActividadesResponse {
  actividades: ActivityItem[];
}

export const getActividadesRecientes = async (): Promise<ActivityItem[]> => {
  const tryExtract = (data: unknown): ActivityItem[] => {
    const actividadesCampo = (data as ActividadesResponse)?.actividades;
    if (Array.isArray(actividadesCampo)) return actividadesCampo;
    if (Array.isArray(data)) return data as ActivityItem[];
    return [];
  };

  // 1) Intento principal: endpoint dedicado (ajusta la ruta si es distinta en backend)
  try {
    const { data } = await api.get<ActividadesResponse | ActivityItem[] | unknown>('/avance-obra/');
    const parsed = tryExtract(data);
    if (parsed.length > 0) return parsed;
  } catch {
    // Ignoramos y caemos al fallback
  }

  // 2) Fallback: reutilizar /avance-obra/ si no existe el endpoint dedicado
  try {
    const { data } = await api.get<ActividadesResponse | ActivityItem[] | unknown>('/avance-obra/');
    const parsed = tryExtract(data);
    return parsed;
  } catch {
    return [];
  }

  // fallback definitivo (no debería llegar)
  // return [];
};

