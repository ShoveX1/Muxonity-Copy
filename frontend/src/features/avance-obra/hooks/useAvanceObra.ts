import { useQuery } from '@tanstack/react-query';
import { getAvanceObra } from '../services/avanceService';

export const useAvanceObra = () => {
    return useQuery({
        queryKey: ['avance-obra'],
        queryFn: getAvanceObra,
    });
};