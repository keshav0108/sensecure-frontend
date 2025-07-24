import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode
} from 'react';
import { useAuth } from './AuthContext';
import { userHelpers } from '../../helper/backend_helper';

interface User {
  id: string;
  email: string;
}

interface UserProfile {
  id: string;
  email: string;
  name: string | null;
  organizations: { id: string; name: string }[];
  org_name: string | null;
  org_id: string | null;
  role: string | null;
  updated_at: string;
  mobile?: string | null;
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
      setIsLoading(true);
      // Fetch real user profile from backend
      const userProfile = await userHelpers.getCurrentUserProfile();
      setProfile(userProfile);
      setShowOnboarding(!userProfile.name || !userProfile.organizations?.length);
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
