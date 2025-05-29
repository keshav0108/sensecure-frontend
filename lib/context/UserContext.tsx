import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { createSupabaseBrowserClient } from '../supabase/client';
import { User } from '@supabase/supabase-js';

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

export function UserProvider({ children }: { children: React.ReactNode }) {
  const { user, session } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const supabase = createSupabaseBrowserClient();

  const refreshProfile = useCallback(async () => {
    if (!user || !session) {
      setProfile(null);
      setIsLoading(false);
      return;
    }

    try {
      console.log('Refreshing user profile for:', user.email);
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) {
        console.error('Error fetching user profile:', error);
        // If the error is because no row was found, show onboarding
        if (error.code === 'PGRST116' || error.message?.toLowerCase().includes('no rows')) {
          console.log('No user profile found in DB, showing onboarding');
          setProfile(null);
          setShowOnboarding(true);
        } else {
          // Other errors
          setShowOnboarding(true);
        }
        return;
      }

      let orgName: string | null = null;
      if (data && data.org_id) {
        // Fetch the organization name from the organisations table
        const { data: org } = await supabase
          .from('organisations')
          .select('name')
          .eq('id', data.org_id)
          .maybeSingle();
        if (org && org.name) {
          orgName = org.name;
        }
      }

      if (data) {
        console.log('Profile data loaded:', { ...data, id: '[REDACTED]' });
        setProfile({ ...(data as UserProfile), org_name: orgName, org_id: data.org_id ?? null });
        // Show onboarding if name or org_name is missing
        setShowOnboarding(!data.name || !orgName);
      } else {
        console.log('No profile found (data is null), showing onboarding');
        setProfile(null);
        setShowOnboarding(true);
      }
    } catch (error) {
      console.error('Error loading user profile:', error);
      setProfile(null);
      setShowOnboarding(true);
    } finally {
      setIsLoading(false);
    }
  }, [user, session, supabase]);

  // Refresh profile when user or session changes
  useEffect(() => {
    refreshProfile();
  }, [refreshProfile, user?.id, session?.access_token]);

  const value = {
    profile,
    user,
    isLoading,
    showOnboarding,
    setShowOnboarding,
    refreshProfile,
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