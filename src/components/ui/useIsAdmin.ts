import { useEffect, useState } from 'react';
import { useUser } from '../../lib/context/UserContext';
import { getFullUrl, ORGANIZATION_PATHS } from '../../utils/api-paths';

export function useIsAdmin(): boolean {
  const { user } = useUser();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const checkIsAdmin = async () => {
      if (!user) {
        setIsAdmin(false);
        return;
      }

      try {
        const response = await fetch(getFullUrl(ORGANIZATION_PATHS.MY_ORGANIZATION), {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
            'Content-Type': 'application/json',
          },
        });

        // If we get a 200 response, the user is an admin of an organization
        setIsAdmin(response.status === 200);
      } catch (err) {
        console.error('Error checking admin status:', err);
        setIsAdmin(false);
      }
    };

    checkIsAdmin();
  }, [user]);

  return isAdmin;
} 