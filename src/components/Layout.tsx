import React from 'react';
import Sidebar from './Sidebar';
import { Card } from './ui/card';

const Layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50 to-white">
      <Sidebar />
      <div className="ml-[290px] flex flex-col min-h-screen" style={{ background: '#F6F6F8' }}>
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
