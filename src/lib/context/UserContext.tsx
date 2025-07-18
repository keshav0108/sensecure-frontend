import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode
} from 'react';
import { useAuth } from './AuthContext';

interface User {
  id: string;
  email: string;
}

interface UserProfile {
  id: string;
  email: string;
  name: string | null;
  org_name: string | null;
  org_id: string | null;
  role: string | null;
  updated_at: string;
}

interface UserContextType {
  profile: UserProfile | null;
  user: User | null;
  isLoading: boolean;
  showOnboarding: boolean;
  setShowOnboarding: (show: boolean) => void;
  refreshProfile: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  const refreshProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      setIsLoading(false);
      return;
    }

    try {
      console.log('Refreshing user profile for:', user.email);

      // ✅ Replace Supabase call with mock fetch (could be localStorage, or fake backend)
      // Simulating DB profile fetch
      const fakeDBProfile: UserProfile | null = {
        id: user.id,
        email: user.email,
        name: 'John Doe',
        org_name: 'OpenAI Inc.',
        org_id: 'org_123',
        role: 'admin',
        updated_at: new Date().toISOString()
      };

      if (!fakeDBProfile) {
        console.log('No profile found, showing onboarding');
        setProfile(null);
        setShowOnboarding(true);
      } else {
        const { name, org_name } = fakeDBProfile;
        setProfile(fakeDBProfile);
        setShowOnboarding(!name || !org_name);
        console.log('Profile data loaded:', { ...fakeDBProfile, id: '[REDACTED]' });
      }

    } catch (error) {
      console.error('Error loading user profile:', error);
      setProfile(null);
      setShowOnboarding(true);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile, user?.id]);

  const value: UserContextType = {
    profile,
    user,
    isLoading,
    showOnboarding,
    setShowOnboarding,
    refreshProfile
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}
