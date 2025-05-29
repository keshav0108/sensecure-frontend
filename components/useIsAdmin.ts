import { useUser } from '../src/lib/context/UserContext';

export function useIsAdmin(): boolean {
  const { profile } = useUser();
  return profile?.role === 'admin';
} 