import { useUser } from '../../lib/context/UserContext';

export function useIsAdmin(): boolean {
  const { profile } = useUser();
  return profile?.role === 'admin';
} 