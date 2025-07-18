// src/App.tsx
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';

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

function AppRoutes() {

  return (
    <>
      <Routes>
        {/* Root route redirects to /my-docs */}
        <Route path="/" element={<Navigate to="/my-docs" replace />} />
        
        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />
        
        {/* Protected routes */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        } />
        <Route path="/documents/view/:documentId" element={
          <ProtectedRoute>
            <PdfViewer />
          </ProtectedRoute>
        } />
        <Route path="/my-docs" element={
          <ProtectedRoute>
            <MyDocs />
          </ProtectedRoute>
        } />
        <Route path="/shared-docs" element={
          <ProtectedRoute>
            <SharedDocsPage />
          </ProtectedRoute>
        } />
        <Route path="/documents/upload" element={
          <ProtectedRoute>
            <DocumentUpload />
          </ProtectedRoute>
        } />
        <Route path="/documents/manage/:documentId" element={
          <ProtectedRoute>
            <DocumentManagePage />
          </ProtectedRoute>
        } />
        <Route path="/requestedlogs" element={
          <ProtectedRoute>
            <Requestlogs />
          </ProtectedRoute>
        } />
        <Route path="/adminpage" element={
          <ProtectedRoute>
            <AdminPage />
          </ProtectedRoute>
        } />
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
