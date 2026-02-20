import { useQuery } from '@tanstack/react-query';
import { getAvanceObraWifi } from '../services/avanceService';

export const useAvanceObraWifi = () => {
  return useQuery({
    queryKey: ['avance-obra-wifi'],
    queryFn: getAvanceObraWifi,
  });
};

