import { useEffect } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../lib/context/AuthContext'

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    // Check if we're on the client-side
    if (typeof window !== 'undefined') {
      if (!isLoading && !user && router.pathname !== '/login') {
        router.push('/login')
      }
    }
  }, [user, isLoading, router])

  // Show loading indicator while checking auth status
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  // If we're on a protected route and there's no user, don't render children
  if (!user && router.pathname !== '/login') {
    return null
  }

  // If we have a user or we're on the login page, render children
  return <>{children}</>
} 