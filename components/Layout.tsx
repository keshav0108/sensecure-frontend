import React, { useEffect, useState } from 'react';
import Sidebar from './Sidebar';
import { Card } from '../src/components/ui/card';
import { useUser } from './useUser';
import { Avatar, AvatarFallback } from '../src/components/ui/avatar';
import { Button } from '../src/components/ui/button';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../src/components/ui/dropdown-menu';
import { LogOut } from 'lucide-react';

const Layout = ({ children }) => {
  const { user, profile } = useUser();

  const [orgName, setOrgName] = useState('Acme Inc.');

  // Remove supabase fetch, optionally you can add your own logic here
  useEffect(() => {
    // Example: if you want to dynamically set orgName from profile or elsewhere, do it here
    if (profile?.org_name) {
      setOrgName(profile.org_name);
    } else {
      setOrgName('Acme Inc.');
    }
  }, [profile?.org_name]);

  const userName =
    (profile && profile.name) ||
    (user && user.email && user.email.split('@')[0]) ||
    (user && user.email) ||
    '';

  // Dummy logout function - replace with your own auth logout logic if needed
  const handleLogout = () => {
    // e.g. clear tokens, redirect, etc.
    alert('Logout clicked - implement your logout logic here.');
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-slate-50 via-indigo-50 to-white">
      <Sidebar />
      <div style={{ background: '#F6F6F8' }} className="flex-1 flex flex-col min-h-screen">
        <Card className="rounded-none border-0 shadow-none bg-gradient-to-r from-indigo-600 to-indigo-500 text-white sticky top-0 z-30">
          <header>
            <nav className="container mx-auto px-6 py-3 flex justify-between items-center">
              <div>{/* Placeholder for left content if any, or remove if truly empty */}</div>
              {user && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      // variant="ghost"
                      className="relative h-10 w-10 rounded-full focus-visible:ring-0 focus-visible:ring-offset-0"
                    >
                      <Avatar className="h-10 w-10 border-2 border-indigo-300 hover:border-indigo-200 transition-colors">
                        <AvatarFallback className="bg-indigo-700 text-indigo-100">
                          {userName?.[0]?.toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56 mr-4 mt-2" align="end" forceMount>
                    <DropdownMenuLabel className="font-normal">
                      <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium leading-none text-gray-900 dark:text-gray-50">
                          {userName}
                        </p>
                        <p className="text-xs leading-none text-gray-500 dark:text-gray-400">{orgName}</p>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={handleLogout}
                      className="cursor-pointer text-red-600 dark:text-red-500 hover:!text-red-600 dark:hover:!text-red-500 focus:!text-red-600 dark:focus:!text-red-500"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Log out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </nav>
          </header>
        </Card>
        <main className="flex-grow container mx-auto px-6 py-10 text-gray-800">
          <div className="space-y-8 divide-y divide-gray-200">{children}</div>
        </main>
        <Card className="rounded-none border-0 shadow-none bg-gradient-to-r from-gray-800 to-gray-700 text-white">
          <footer className="text-center py-4">
            <p>&copy; {new Date().getFullYear()} Secure Document System. All rights reserved.</p>
          </footer>
        </Card>
      </div>
    </div>
  );
};

export default Layout;
