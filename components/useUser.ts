import { useUser as useUserFromContext } from '../lib/context/UserContext';

export const useUser = () => {
  const { user, profile, isLoading } = useUserFromContext();
  return { user, profile, loading: isLoading };
}; 