import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
} from 'react';
import { useLocation, useNavigate, NavigateOptions } from 'react-router-dom';

export interface AuthContextType {
  user: any | null;
  setUser: (user: any | null) => void;
  session: any | null;
  isLoading: boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  setUser: () => {},
  session: null,
  isLoading: true,
  logout: () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<any | null>(null);
  const [session, setSession] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const navigate = useNavigate();
  const location = useLocation();
  const initialSessionChecked = useRef(false);

  const safeNavigate = useCallback(
    async (path: string, options?: NavigateOptions) => {
      if (location.pathname !== path || options?.state) {
        console.log(`Navigating to ${path} with options:`, options);
        navigate(path, { replace: true, ...options });
      }
    },
    [location.pathname, navigate]
  );

  const logout = useCallback(() => {
    // Clear localStorage
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    
    // Update state
    setUser(null);
    setSession(null);
    
    // Navigate to login
    navigate('/login', { replace: true });
  }, [navigate]);

  const checkInitialSession = useCallback(() => {
    const storedAccessToken = localStorage.getItem('access_token');
    const storedUser = localStorage.getItem('user');
    if (storedAccessToken) {
      let parsedUser = null;
      try {
        parsedUser = storedUser ? JSON.parse(storedUser) : null;
      } catch {
        parsedUser = null;
      }
      const mockSession = {
        access_token: storedAccessToken,
        user: parsedUser,
      };
      return mockSession;
    }
    return null;
  }, []);

  useEffect(() => {
    const initSession = async () => {
      const currentSession = checkInitialSession();
      if (!initialSessionChecked.current) {
        initialSessionChecked.current = true;

        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        setIsLoading(false);

        if (!currentSession && location.pathname !== '/login') {
          console.log('No session, redirecting to login with from state');
          await safeNavigate('/login', { state: { from: location } });
        } else if (currentSession && (location.pathname === '/login' || location.pathname === '/')) {
          const fromPath = location.state?.from?.pathname;
          if (fromPath && fromPath !== '/login' && fromPath !== '/') {
            console.log(`Session found, redirecting to original destination: ${fromPath}`);
            await safeNavigate(fromPath);
          } else {
            console.log('Session found, redirecting to my-docs');
            await safeNavigate('/my-docs');
          }
        }
      }
    };

    initSession();
  }, [checkInitialSession, location, safeNavigate]);

  // You can later extend this to listen to custom auth events if needed

  const value = {
    user,
    setUser,
    session,
    isLoading,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
