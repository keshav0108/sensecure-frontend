import React, { JSX } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from '../lib/context/AuthContext';
import { UserProvider } from '../lib/context/UserContext';
import '../styles/globals.css';

// Your page components

import LoginPage from './login';
// import HomePage from '../pages/HomePage';
import MyDocsPage from './my-docs';
import SharedDocsPage from './shared-docs';
// import SharedDocsPage from '../pages/SharedDocsPage';
// ...import other pages as needed

// Public paths that don't require authentication
const publicPaths = ['/login'];

// AuthGuard component to protect private routes
function AuthGuard({ children }: { children: JSX.Element }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (!user && !publicPaths.includes(location.pathname)) {
    // Redirect to login if not authenticated and route is private
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

function App() {
  return (
    <AuthProvider>
      <UserProvider>
        <Router>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<LoginPage />} />

            {/* Private routes wrapped in AuthGuard */}
            <Route
              path="/"
              element={
                <AuthGuard>
                  <MyDocsPage />
                </AuthGuard>
              }
            />
            <Route
              path="/shared-docs"
              element={
                <AuthGuard>
                  <SharedDocsPage />
                </AuthGuard>
              }
            />

            {/* Add other routes here */}
          </Routes>
        </Router>
      </UserProvider>
    </AuthProvider>
  );
}

export default App;
