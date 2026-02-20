import { useQuery } from '@tanstack/react-query';
import { getActividadesRecientes } from '../services/actividadesService';

export const useActividadesRecientes = () => {
  return useQuery({
    queryKey: ['actividades-recientes'],
    queryFn: getActividadesRecientes,
  });
};

