import { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/router'
import { Session, User, AuthChangeEvent } from '@supabase/supabase-js'
import { createSupabaseBrowserClient } from '../supabase/client'

export interface AuthContextType {
  user: User | null
  session: Session | null
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isLoading: true,
})

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()
  const supabase = createSupabaseBrowserClient()
  const initialSessionChecked = useRef(false)

  // Helper function for safe navigation
  const safeNavigate = useCallback(async (path: string) => {
    try {
      // Wait for router to be ready
      if (!router.isReady) {
        await new Promise<void>((resolve) => {
          const unsubscribe = () => {
            router.events.off('routeChangeComplete', handleRouteChange)
          }
          const handleRouteChange = () => {
            unsubscribe()
            resolve()
          }
          router.events.on('routeChangeComplete', handleRouteChange)
        })
      }
      
      // Only navigate if we're not already on the target path
      if (router.pathname !== path) {
        console.log(`Navigating to ${path}`)
        await router.replace(path)
      }
    } catch (error) {
      console.error('Navigation error:', error)
    }
  }, [router])

  const handleAuthStateChange = useCallback(async (event: AuthChangeEvent, currentSession: Session | null) => {
    console.log('Auth state changed:', event, currentSession ? 'session exists' : 'no session')
    
    if (event === 'INITIAL_SESSION') {
      if (!initialSessionChecked.current) {
        initialSessionChecked.current = true
        console.log('Processing initial session check:', currentSession ? 'session exists' : 'no session')
        
        // Always update the session state for initial session
        setSession(currentSession)
        setUser(currentSession?.user ?? null)
        setIsLoading(false)
        
        // Handle initial routing only if we don't have a session
        if (!currentSession && router.pathname !== '/login') {
          console.log('No initial session, redirecting to login')
          await safeNavigate('/login')
        } else if (currentSession && router.pathname === '/login') {
          console.log('Initial session with active session, redirecting to dashboard')
          await safeNavigate('/dashboard')
        }
      } else {
        // If we've already processed the initial session, don't override existing session
        console.log('Initial session already processed, ignoring subsequent INITIAL_SESSION event')
      }
      return
    }

    // For all other events, always update the session state
    setSession(currentSession)
    setUser(currentSession?.user ?? null)
    setIsLoading(false)

    // Handle various auth events
    switch (event) {
      case 'SIGNED_IN':
        console.log('User signed in, redirecting to dashboard')
        await safeNavigate('/dashboard')
        break
      case 'SIGNED_OUT':
        console.log('User signed out, redirecting to login')
        await safeNavigate('/login')
        break
      case 'TOKEN_REFRESHED':
        console.log('Token refreshed, updating session')
        break
      case 'USER_UPDATED':
        console.log('User updated, updating state')
        break
      default:
        console.log('Unhandled auth event:', event)
    }
  }, [router.pathname, safeNavigate])

  useEffect(() => {
    // Listen for changes in auth state
    const { data: { subscription } } = supabase.auth.onAuthStateChange(handleAuthStateChange)

    return () => {
      subscription.unsubscribe()
    }
  }, [supabase.auth, handleAuthStateChange])

  const value = {
    user,
    session,
    isLoading
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
} 