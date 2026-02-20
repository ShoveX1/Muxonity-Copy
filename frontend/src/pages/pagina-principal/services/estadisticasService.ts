import {
  getAvanceObra,
  getAvanceObraCctv,
  getAvanceObraWifi,
  getPerifericosSeguridad,
  getPerifericosWifi,
} from '@/features/avance-obra/services/avanceService';
import type {
  AvanceReporte,
  AvancePasillos,
  PerifericoSeguridad,
  PerifericoWifi,
} from '@/features/avance-obra/types/types';

/**
 * Servicio que consume todas las APIs necesarias para calcular estadísticas globales
 * Incluye: Habitaciones (UTP), Pasillos CCTV, Pasillos WIFI, y sus periféricos asociados
 */
export interface EstadisticasCompletasData {
  habitaciones: AvanceReporte;
  pasillosCctv: AvancePasillos;
  pasillosWifi: AvancePasillos;
  perifericosSeguridad: PerifericoSeguridad[];
  perifericosWifi: PerifericoWifi[];
}

/**
 * Obtiene todos los datos necesarios para calcular estadísticas globales
 * @returns Promise con todos los datos consolidados
 */
export const getEstadisticasCompletas = async (): Promise<EstadisticasCompletasData> => {
  // Ejecutar todas las peticiones en paralelo, pero manejar errores individualmente
  const results = await Promise.allSettled([
    getAvanceObra(),
    getAvanceObraCctv(),
    getAvanceObraWifi(),
    getPerifericosSeguridad(), // Sin cableId para obtener todos
    getPerifericosWifi(), // Sin cableId para obtener todos
  ]);

  // Extraer resultados o usar valores por defecto si fallan
  const habitaciones = results[0].status === 'fulfilled' ? results[0].value : [];
  const pasillosCctv = results[1].status === 'fulfilled' ? results[1].value : [];
  const pasillosWifi = results[2].status === 'fulfilled' ? results[2].value : [];
  const perifericosSeguridad = results[3].status === 'fulfilled' ? results[3].value : [];
  const perifericosWifi = results[4].status === 'fulfilled' ? results[4].value : [];

  // Si todas fallan, lanzar error
  if (results.every((r) => r.status === 'rejected')) {
    const errors = results
      .filter((r): r is PromiseRejectedResult => r.status === 'rejected')
      .map((r) => r.reason?.message || 'Error desconocido')
      .join(', ');
    throw new Error(`Error al cargar datos: ${errors}`);
  }

  // Log de errores individuales (solo en desarrollo)
  if (import.meta.env.MODE === 'development') {
    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        const apiNames = ['avance-obra', 'avance-obra-cctv', 'avance-obra-wifi', 'perifericos-seguridad', 'perifericos-wifi'];
        console.warn(`API ${apiNames[index]} falló:`, result.reason);
      }
    });
  }

  return {
    habitaciones,
    pasillosCctv,
    pasillosWifi,
    perifericosSeguridad,
    perifericosWifi,
  };
};
