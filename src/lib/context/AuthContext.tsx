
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
  session: any | null;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isLoading: true,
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
        } else if (currentSession && location.pathname === '/login') {
          const fromPath = location.state?.from?.pathname;
          if (fromPath && fromPath !== '/login') {
            console.log(`Session found on login page, redirecting to original destination: ${fromPath}`);
            await safeNavigate(fromPath);
          } else {
            console.log('Session found on login page, redirecting to dashboard');
            await safeNavigate('/dashboard');
          }
        }
      }
    };

    initSession();
  }, [checkInitialSession, location, safeNavigate]);

  // You can later extend this to listen to custom auth events if needed

  const value = {
    user,
    session,
    isLoading,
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

// import React, {
//   createContext,
//   useContext,
//   useEffect,
//   useState,
//   useRef,
//   useCallback,
// } from 'react';
// import { useLocation, useNavigate, NavigateOptions } from 'react-router-dom';

// export interface AuthContextType {
//   user: any | null;
//   session: any | null;
//   isLoading: boolean;
// }

// const AuthContext = createContext<AuthContextType>({
//   user: null,
//   session: null,
//   isLoading: true,
// });

// // Mock user for development
// const MOCK_USER = {
//   id: 'mock-user-id',
//   email: 'test@example.com',
//   name: 'Test User',
//   role: 'admin'
// };

// // Mock session for development
// const MOCK_SESSION = {
//   access_token: 'mock_token_' + Math.random().toString(36).substring(7),
//   user: MOCK_USER
// };

// export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
//   const [user, setUser] = useState<any | null>(null);
//   const [session, setSession] = useState<any | null>(null);
//   const [isLoading, setIsLoading] = useState(true);

//   const navigate = useNavigate();
//   const location = useLocation();
//   const initialSessionChecked = useRef(false);

//   const safeNavigate = useCallback(
//     async (path: string, options?: NavigateOptions) => {
//       if (location.pathname !== path || options?.state) {
//         console.log(`Navigating to ${path} with options:`, options);
//         navigate(path, { replace: true, ...options });
//       }
//     },
//     [location.pathname, navigate]
//   );

//   const checkInitialSession = useCallback(() => {
//     // In development, always return a mock session
//     if (process.env.NODE_ENV === 'development') {
//       // Store mock data in localStorage to persist across refreshes
//       localStorage.setItem('access_token', MOCK_SESSION.access_token);
//       localStorage.setItem('user', JSON.stringify(MOCK_USER));
//       return MOCK_SESSION;
//     }

//     const storedAccessToken = localStorage.getItem('access_token');
//     const storedUser = localStorage.getItem('user');
//     if (storedAccessToken) {
//       let parsedUser = null;
//       try {
//         parsedUser = storedUser ? JSON.parse(storedUser) : null;
//       } catch {
//         parsedUser = null;
//       }
//       return {
//         access_token: storedAccessToken,
//         user: parsedUser,
//       };
//     }
//     return null;
//   }, []);

//   useEffect(() => {
//     const initSession = async () => {
//       const currentSession = checkInitialSession();
//       if (!initialSessionChecked.current) {
//         initialSessionChecked.current = true;

//         setSession(currentSession);
//         setUser(currentSession?.user ?? null);
//         setIsLoading(false);

//         // In development, always redirect to dashboard
//         if (process.env.NODE_ENV === 'development' && location.pathname === '/login') {
//           await safeNavigate('/dashboard');
//           return;
//         }

//         if (!currentSession && location.pathname !== '/login') {
//           console.log('No session, redirecting to login with from state');
//           await safeNavigate('/login', { state: { from: location } });
//         } else if (currentSession && location.pathname === '/login') {
//           const fromPath = location.state?.from?.pathname;
//           if (fromPath && fromPath !== '/login') {
//             console.log(`Session found on login page, redirecting to original destination: ${fromPath}`);
//             await safeNavigate(fromPath);
//           } else {
//             console.log('Session found on login page, redirecting to dashboard');
//             await safeNavigate('/dashboard');
//           }
//         }
//       }
//     };

//     initSession();
//   }, [checkInitialSession, location, safeNavigate]);

//   // You can later extend this to listen to custom auth events if needed

//   const value = {
//     user,
//     session,
//     isLoading,
//   };

//   return (
//     <AuthContext.Provider value={value}>
//       {children}
//     </AuthContext.Provider>
//   );
// };

// export const useAuth = () => {
//   const context = useContext(AuthContext);
//   if (!context) {
//     throw new Error('useAuth must be used within an AuthProvider');
//   }
//   return context;
// };
