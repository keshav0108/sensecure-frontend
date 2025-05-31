// import { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react'
// import { useRouter } from 'next/router'
// import { Session, User, AuthChangeEvent } from '@supabase/supabase-js'
// import { createSupabaseBrowserClient } from '../supabase/client'

// export interface AuthContextType {
//   user: User | null
//   session: Session | null
//   isLoading: boolean
// }

// const AuthContext = createContext<AuthContextType>({
//   user: null,
//   session: null,
//   isLoading: true,
// })

// export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
//   const [user, setUser] = useState<User | null>(null)
//   const [session, setSession] = useState<Session | null>(null)
//   const [isLoading, setIsLoading] = useState(true)
//   const router = useRouter()
//   const supabase = createSupabaseBrowserClient()
//   const initialSessionChecked = useRef(false)

//   // Helper function for safe navigation
//   const safeNavigate = useCallback(async (path: string) => {
//     try {
//       // Wait for router to be ready
//       if (!router.isReady) {
//         await new Promise<void>((resolve) => {
//           const unsubscribe = () => {
//             router.events.off('routeChangeComplete', handleRouteChange)
//           }
//           const handleRouteChange = () => {
//             unsubscribe()
//             resolve()
//           }
//           router.events.on('routeChangeComplete', handleRouteChange)
//         })
//       }
      
//       // Only navigate if we're not already on the target path
//       if (router.pathname !== path) {
//         console.log(`Navigating to ${path}`)
//         await router.replace(path)
//       }
//     } catch (error) {
//       console.error('Navigation error:', error)
//     }
//   }, [router])

//   const handleAuthStateChange = useCallback(async (event: AuthChangeEvent, currentSession: Session | null) => {
//     console.log('Auth state changed:', event, currentSession ? 'session exists' : 'no session')
    
//     if (event === 'INITIAL_SESSION') {
//       if (!initialSessionChecked.current) {
//         initialSessionChecked.current = true
//         console.log('Processing initial session check:', currentSession ? 'session exists' : 'no session')
        
//         // Always update the session state for initial session
//         setSession(currentSession)
//         setUser(currentSession?.user ?? null)
//         setIsLoading(false)
        
//         // Handle initial routing only if we don't have a session
//         if (!currentSession && router.pathname !== '/login') {
//           console.log('No initial session, redirecting to login')
//           await safeNavigate('/login')
//         } else if (currentSession && router.pathname === '/login') {
//           console.log('Initial session with active session, redirecting to dashboard')
//           await safeNavigate('/dashboard')
//         }
//       } else {
//         // If we've already processed the initial session, don't override existing session
//         console.log('Initial session already processed, ignoring subsequent INITIAL_SESSION event')
//       }
//       return
//     }

//     // For all other events, always update the session state
//     setSession(currentSession)
//     setUser(currentSession?.user ?? null)
//     setIsLoading(false)

//     // Handle various auth events
//     switch (event) {
//       case 'SIGNED_IN':
//         console.log('User signed in, redirecting to dashboard')
//         await safeNavigate('/dashboard')
//         break
//       case 'SIGNED_OUT':
//         console.log('User signed out, redirecting to login')
//         await safeNavigate('/login')
//         break
//       case 'TOKEN_REFRESHED':
//         console.log('Token refreshed, updating session')
//         break
//       case 'USER_UPDATED':
//         console.log('User updated, updating state')
//         break
//       default:
//         console.log('Unhandled auth event:', event)
//     }
//   }, [router.pathname, safeNavigate])

//   useEffect(() => {
//     // Listen for changes in auth state
//     const { data: { subscription } } = supabase.auth.onAuthStateChange(handleAuthStateChange)

//     return () => {
//       subscription.unsubscribe()
//     }
//   }, [supabase.auth, handleAuthStateChange])

//   const value = {
//     user,
//     session,
//     isLoading
//   }

//   return (
//     <AuthContext.Provider value={value}>
//       {children}
//     </AuthContext.Provider>
//   )
// }

// export const useAuth = () => {
//   const context = useContext(AuthContext)
//   if (!context) {
//     throw new Error('useAuth must be used within an AuthProvider')
//   }
//   return context
// } 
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
