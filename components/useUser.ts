import { useUser as useUserFromContext } from '../src/lib/context/UserContext';

export const useUser = () => {
  const { user, profile, isLoading } = useUserFromContext();
  return { user, profile, loading: isLoading };
}; 