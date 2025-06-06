import React from 'react'
import { Link, useLocation } from 'react-router-dom'
// import { useIsAdmin } from 'components/useIsAdmin'
import { useIsAdmin } from '../components/ui/useIsAdmin'
import { Separator } from '../components/ui/separator'
import { FileText, Upload, Users } from 'lucide-react'
import { Button } from '../components/ui/button'
import { UserProvider } from '@/lib/context/UserContext'

interface SidebarLink {
  label: string
  href: string
  icon: React.ElementType
  section?: 'main' | 'admin' | 'account'
}

interface SidebarProps {
  children?: React.ReactNode
}


export const Sidebar: React.FC<SidebarProps> = ({ children }) => {
  const isAdmin = useIsAdmin()
  const location = useLocation()

  const navLinks = [
    // { label: 'Dashboard', href: '/dashboard', icon: FileText, section: 'main' }, // Removed Dashboard
    { label: 'My Documents', href: '/my-docs', icon: FileText, section: 'main' },
    // { label: 'Shared Docs', href: '/shared-docs', icon: Users, section: 'main' },
    { label: 'Requested Logs', href: '/requestedlogs', icon: Upload, section: 'main' },
    { label: 'Upload Document', href: '/documents/upload', icon: Upload, section: 'main' },
     ...(isAdmin ? [{ label: 'Admin Page', href: '/adminpage', icon: Upload, section: 'main' }] : [])
    
  ]

  const adminLinks: SidebarLink[] = isAdmin ? [
        // { label: 'Audit Logs', href: '/admin/logs', icon: ClipboardList, section: 'admin' },
    // { label: 'Users', href: '/admin/users', icon: Users, section: 'admin' },
     // Removed Audit Logs and Users from admin navigation
  ] : []
     // const accountLinks: SidebarLink[] = [];

  return (
    <aside
      style={{ width: '300px', background: '#F7FAFC' }}
      className="flex flex-col w-64 min-h-screen bg-sidebar text-sidebar-foreground px-6 py-8 gap-4 shadow-xl sticky top-0 z-40"
    >
      {/* Logo at the top */}
      <div className="flex justify-center items-center mb-8">
        <img
          src="/Sensecure_Horizontal Logo_SVG.svg"
          alt="Sensecure Logo"
          className=" mt-[12px] h-16 w-[250px]"
        />
      </div>
      <nav style={{ width: '250px', margin:'auto'}} className="flex flex-col gap-5 ">
        {navLinks.map((link) => {
          const isActive =
            location.pathname === link.href ||
            (link.href !== '/' && location.pathname.startsWith(link.href))
          return (
            <Button
              asChild
              key={link.href}
              variant={isActive ? 'secondary' : 'ghost'}
              // className={`justify-start w-full px-[40px] py-[20px] rounded-lg font-medium text-base gap-3 transition-colors ${
              //   isActive
              //     ? 'bg-indigo-100 text-indigo-700'
              //     : 'text-gray-700 hover:bg-indigo-50 hover:text-indigo-700'
              // }`}
              className={`justify-start w-full px-[40px] py-[20px] rounded-lg font-medium text-base gap-3 transition-colors ${isActive ? 'bg-indigo-100 text-indigo-700' : 'text-gray-700 hover:bg-indigo-50 hover:text-indigo-700'}`}
            
            >
              <Link
                to={link.href}
                aria-current={isActive ? 'page' : undefined}
                style={{
                  color: '#404B69',
                  fontSize: 20,
                  fontWeight: '400',
                  wordWrap: 'break-word',
                  textDecoration: 'none',
                }}
              >
                <link.icon className="w-2 h-2 px-[10px]" /> {link.label}
              </Link>
            </Button>
          )
        })}
      </nav>
      {adminLinks.length > 0 && (
        <>
          <Separator className="my-6" />
          <div className="mb-2 text-xs font-semibold text-sidebar-muted-foreground tracking-wider uppercase pl-1">
            Admin
          </div>
          <nav className="flex flex-col gap-1">
            {adminLinks.map((link) => {
              const isActive =
                location.pathname === link.href ||
                (link.href !== '/' && location.pathname.startsWith(link.href))
              return (
                <Button
                  asChild
                  key={link.href}
                  variant={isActive ? 'secondary' : 'ghost'}
                  className={`justify-start w-full px-3 py-2 rounded-lg font-medium text-base gap-3 transition-colors ${
                    isActive
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'text-gray-700 hover:bg-indigo-50 hover:text-indigo-700'
                  }`}
                >
                  <Link to={link.href} aria-current={isActive ? 'page' : undefined}>
                    <link.icon className="w-5 h-5" /> {link.label}
                  </Link>
                </Button>
              )
            })}
          </nav>
        </>
      )}
      <div className="flex-1" />
      {children}
    </aside>
  )
}

export default Sidebar
