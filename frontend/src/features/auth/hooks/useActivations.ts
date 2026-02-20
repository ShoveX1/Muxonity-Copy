import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/axios';

export interface InactiveUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  date_joined: string;
}

export const useActivations = () => {
  const queryClient = useQueryClient();

  const inactiveUsersQuery = useQuery({
    queryKey: ['inactive-users'],
    queryFn: async () => {
      const response = await api.get<InactiveUser[]>('users/inactive/');
      return response.data;
    },
  });

  const activateMutation = useMutation({
    mutationFn: async (userId: number) => {
      const response = await api.post(`users/activate/${userId}/`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inactive-users'] });
    },
  });

  return {
    inactiveUsers: inactiveUsersQuery.data ?? [],
    isLoading: inactiveUsersQuery.isLoading,
    isError: inactiveUsersQuery.isError,
    activateUser: activateMutation.mutate,
    isActivating: activateMutation.isPending,
  };
};
