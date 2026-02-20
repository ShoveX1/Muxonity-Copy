import { useQuery } from '@tanstack/react-query';
import { getAvanceObraCctv } from '../services/avanceService';

export const useAvanceObraCctv = () => {
  return useQuery({
    queryKey: ['avance-obra-cctv'],
    queryFn: getAvanceObraCctv,
  });
};

