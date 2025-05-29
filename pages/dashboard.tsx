import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom'; // If you're now using React Router
import Layout from '../components/Layout';
import { Link } from 'react-router-dom';

import { Card, CardHeader, CardTitle, CardContent } from '../src/components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../src/components/ui/table';
import { Button } from '../src/components/ui/button';
import { Alert, AlertTitle, AlertDescription } from '../src/components/ui/alert';
import { Badge } from '../src/components/ui/badge';

import { ShieldAlert, KeyRound, Plus, FileText, FileWarning, Upload } from 'lucide-react';
import { useUser } from '../src/lib/context/UserContext';
import { OnboardingModal } from '../components/OnboardingModal';
import { documentHelpers, withErrorHandling } from '../helper/backend_helper';
import type { DocumentMetadata } from '../helper/backend_helper';
import React from 'react';

interface DocumentRow extends DocumentMetadata {
  status: string;
  expires: string | null;
  lastAccess: string | null;
}

const DashboardPage = () => {
  const navigate = useNavigate();
  const { user, profile, isLoading: userLoading, showOnboarding, setShowOnboarding, refreshProfile } = useUser();
  const [documents, setDocuments] = useState<DocumentRow[]>([]);
  const [documentsLoading, setDocumentsLoading] = useState(true);
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const [showNotification, setShowNotification] = useState(true);

  useEffect(() => {
    let mounted = true;
    let documentLoadTimeout: NodeJS.Timeout;

    if (!userLoading && !user) {
      console.log('No user found, redirecting to login');
      navigate('/login');
      return;
    }

    const fetchDocuments = async () => {
      if (!user) return;

      setDocumentsLoading(true);
      setDocumentsError(null);

      documentLoadTimeout = setTimeout(() => {
        if (mounted) {
          setDocumentsLoading(false);
          setDocumentsError('Loading documents timed out. Please refresh to try again.');
        }
      }, 10000);

      try {
        const docs = await withErrorHandling(documentHelpers.listDocuments());
        if (mounted) {
          const documentRows: DocumentRow[] = docs.map(doc => ({
            ...doc,
            status: 'Active',
            expires: null,
            lastAccess: null,
          }));
          setDocuments(documentRows);
        }
      } catch (err: unknown) {
        if (mounted) {
          setDocumentsError(err instanceof Error ? err.message : 'An error occurred while fetching documents');
        }
      } finally {
        if (mounted) {
          clearTimeout(documentLoadTimeout);
          setDocumentsLoading(false);
        }
      }
    };

    if (user && !userLoading) {
      fetchDocuments();
    }

    return () => {
      mounted = false;
      clearTimeout(documentLoadTimeout);
    };
  }, [user, userLoading, navigate]);

  if (userLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-400 border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const expiringDocs = documents.filter(
    (doc) => doc.expires && new Date(doc.expires) < new Date(Date.now() + 4 * 24 * 60 * 60 * 1000)
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white">
      <Layout>
        <div className="max-w-5xl mx-auto px-2">
          {profile && (
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-gray-800">
                Welcome, {profile.name || user.email}!
              </h1>
              {profile.org_name && (
                <p className="text-gray-600">Organization: {profile.org_name}</p>
              )}
            </div>
          )}

          {showNotification && expiringDocs.length > 0 && (
            <Alert className="mb-8 border-l-4 border-yellow-400 bg-yellow-50">
              <div className="flex items-center gap-3">
                <FileWarning className="w-6 h-6 text-yellow-500" />
                <div>
                  <AlertTitle className="font-bold">Expiring Soon</AlertTitle>
                  <AlertDescription>
                    {expiringDocs.length} document(s) will expire in the next 3 days!
                  </AlertDescription>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setShowNotification(false)} aria-label="Dismiss">
                ×
              </Button>
            </Alert>
          )}

          <Card className="mb-10 shadow-xl rounded-2xl">
            <CardHeader className="bg-white rounded-t-2xl border-b px-8 py-6 flex justify-between">
              <CardTitle className="flex items-center gap-3 text-2xl font-bold">
                <FileText className="w-7 h-7 text-indigo-500" /> My Documents
                <Button asChild variant="link" size="sm" className="text-indigo-600">
                  <Link to="/my-docs">See all</Link>
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0">
              {documentsLoading ? (
                <div className="py-8 text-center text-gray-500">Loading documents...</div>
              ) : documentsError ? (
                <div className="py-8 text-center text-red-500">{documentsError}</div>
              ) : documents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <FileText className="w-16 h-16 text-indigo-200 mb-4" />
                  <div className="text-gray-400 mb-6">You have no documents yet.</div>
                  <Button asChild size="sm" className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white">
                    <Link to="/documents/upload"><Plus className="w-4 h-4" /> Upload Document</Link>
                  </Button>
                </div>
              ) : (
                <Table className="min-w-[700px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead>Last Access</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documents.map((doc) => (
                      <TableRow key={doc.id}>
                        <TableCell className="font-medium flex items-center gap-2 text-gray-800">
                          <FileText className="w-5 h-5 text-indigo-400" /> {doc.name}
                        </TableCell>
                        <TableCell><Badge>{doc.type}</Badge></TableCell>
                        <TableCell>{doc.status}</TableCell>
                        <TableCell>{doc.expires ? new Date(doc.expires).toLocaleDateString() : '—'}</TableCell>
                        <TableCell>{doc.lastAccess ? new Date(doc.lastAccess).toLocaleDateString() : 'Never'}</TableCell>
                        <TableCell className="flex gap-2">
                          <Button asChild size="sm"><Link to={`/documents/${doc.id}/view`}>View</Link></Button>
                          <Button size="sm" variant="secondary" disabled>Download</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <div className="flex flex-wrap gap-4 mb-10">
            <Button asChild variant="outline"><Link to="/profile/keys"><KeyRound /> Import Private Key</Link></Button>
            <Button asChild><Link to="/profile/keys"><Plus /> Generate New Key Pair</Link></Button>
            <Button asChild className="bg-indigo-600 text-white"><Link to="/documents/upload"><Upload /> Upload Document</Link></Button>
          </div>

          <Alert className="flex items-center gap-3 bg-blue-50 border-l-4 border-blue-400">
            <ShieldAlert className="w-6 h-6 text-blue-500" />
            <div>
              <AlertTitle>Security Reminder</AlertTitle>
              <AlertDescription>Never share your private key. All decryption happens in your browser for maximum security.</AlertDescription>
            </div>
          </Alert>
        </div>
      </Layout>

      <OnboardingModal
        isOpen={showOnboarding}
        onComplete={() => {
          setShowOnboarding(false);
          refreshProfile();
        }}
        onClose={() => setShowOnboarding(false)}
      />
    </div>
  );
};

export default DashboardPage;
