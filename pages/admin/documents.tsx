import { useEffect } from 'react';
import { useRouter } from 'next/router';
import Layout from '../../components/Layout';
import Head from 'next/head';
import { useAuth } from '../../lib/context/AuthContext';

// TODO: Implement proper role-based access control for this page.
// For now, any authenticated user can access it, but it should be admin-only.

const AdminDocumentsPage = () => {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login');
      return;
    }
    // TODO: Add admin role check. Redirect if not admin.
    // if (!isLoading && user && !isAdmin(user)) { router.push('/dashboard'); }
  }, [user, isLoading, router]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <Layout>
      <Head>
        <title>Admin: Manage Documents</title>
        <meta name="description" content="Administrator page for managing all organization documents and access."/>
      </Head>
      <h1 className="text-3xl font-bold mb-6 text-gray-800">Manage Organization Documents (Admin)</h1>
      <p className="text-gray-600 mb-4">
        This page will allow administrators to view all documents within their organization,
        assign document access to users, and manage document settings.
      </p>
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-semibold mb-3">Features to be Implemented:</h2>
        <ul className="list-disc list-inside text-gray-700 space-y-1">
          <li>List all documents in the admin&apos;s organization.</li>
          <li>Filter and search documents.</li>
          <li>Select a document to view details.</li>
          <li>Interface to assign/revoke document access to users (calls /api/documents/[docId]/assign).</li>
          <li>(Optional) Edit document metadata, expiry, max views.</li>
        </ul>
      </div>
    </Layout>
  );
};

export default AdminDocumentsPage; 