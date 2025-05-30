// src/App.tsx
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';

import { AuthProvider } from './lib/context/AuthContext';
import { UserProvider } from './lib/context/UserContext';
import './globals.css';

// Pages
import LoginPage from './pages/auth/Login';
import DashboardPage from './pages/Dashboard';
import PdfViewer from './pages/documents/PdfViewer';
// Add your other page imports...

const publicPaths = ['/Login'];

function AppRoutes() {
  const location = useLocation();
  const isPublicPath = publicPaths.includes(location.pathname);

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
           <Route path="/documents/view/:documentId" element={<PdfViewer />} />
        {/* Add other routes here */}
      </Routes>
    </>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <UserProvider>
          <AppRoutes />
        </UserProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
