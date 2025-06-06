// src/App.tsx
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';

import { AuthProvider } from './lib/context/AuthContext';
import { UserProvider } from './lib/context/UserContext';
import './globals.css';

// Pages
import LoginPage from './pages/auth/Login';
import DashboardPage from './pages/Dashboard';
import PdfViewer from './pages/documents/PdfViewer';
import MyDocs from './pages/MyDocs';
import SharedDocsPage from './pages/SharedDocs';
import DocumentUpload from './pages/documents/DocumentUpload';
import DocumentManagePage from './pages/documents/manage/[documentId]';
import Requestlogs from './pages/Requestlogs';
import AdminPage from './pages/AdminPage';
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
           <Route path="/my-docs" element={<MyDocs />} />
           <Route path="/shared-docs" element={<SharedDocsPage />} />
           <Route path="/documents/upload" element={<DocumentUpload />} />
           <Route path="/documents/manage/:documentId" element={<DocumentManagePage />} />
           <Route path="/requestedlogs" element={<Requestlogs />} />
           <Route path="/adminpage" element={<AdminPage />} />
        {/* Add other routes here */}
      </Routes>
    </>
  );
}

function App() {
  return (  
      <AuthProvider>
        <UserProvider>
          {/* <DocumentsProvider> */}
          <AppRoutes />
          {/* </DocumentsProvider> */}
        </UserProvider>
      </AuthProvider> 
  );
}

export default App;
