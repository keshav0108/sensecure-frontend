import { useEffect, useState } from 'react';
// import { useNavigate } from 'react-router-dom';  
import Layout from '../components/Layout';
import { Link } from 'react-router-dom';
import {
  Card, CardHeader, CardTitle, CardContent,
} from '../components/ui/card';
import { ShieldAlert, KeyRound, Plus, FileText, FileWarning, Upload } from 'lucide-react';
import { useUser } from '../lib/context/UserContext';
import { OnboardingModal } from '../components/OnboardingModal';
import { Alert, AlertTitle, AlertDescription } from '../components/ui/alert';
import { Button } from '../components/ui/button';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../components/ui/table';
import { Badge } from '../components/ui/badge';

interface Document {
  id: string;
  name: string;
  type: string;
  status: 'encrypted' | 'decrypted' | 'expired';
  expires?: string;
  lastAccess?: string;
}

const DashboardPage = () => {
  // const navigate = useNavigate();
  const { user, isLoading: userLoading, showOnboarding, setShowOnboarding, refreshProfile } = useUser();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [documentsLoading, setDocumentsLoading] = useState(true);
  const [documentsError, setDocumentsError] = useState<string | null>(null);
  const [showNotification, setShowNotification] = useState(true);

  useEffect(() => {
    let mounted = true;
    let documentLoadTimeout: NodeJS.Timeout | undefined;

    const fetchDocuments = async () => {
      if (!user) return;
      setDocumentsLoading(true);
      setDocumentsError(null);

      documentLoadTimeout = setTimeout(() => {
        if (mounted) {
          console.log('Document loading timeout reached');
          setDocumentsLoading(false);
          setDocumentsError('Loading documents timed out. Please refresh to try again.');
        }
      }, 10000);

      try {
        console.log('Fetching documents for user:', user.email);
        const res = await fetch('/api/documents');

        if (!mounted) return;

        if (!res.ok) {
          const text = await res.text();
          throw new Error(`Unexpected response: ${text}`);
        }

        const data = await res.json();
        if (mounted) {
          console.log('Documents loaded:', data.documents?.length || 0, 'documents');
          setDocuments(data.documents || []);
        }
      } catch (err) {
        console.error('Error fetching documents:', err);
        if (mounted) {
          setDocumentsError((err as Error).message || 'Failed to fetch documents');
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
      if (documentLoadTimeout) {
        clearTimeout(documentLoadTimeout);
      }
    };
  }, [user, userLoading]);

  if (userLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white font-sans flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-400 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your dashboard...</p>
          <p className="text-sm text-gray-400 mt-2">Please wait while we verify your session</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const expiringDocs = documents.filter(
    (doc) => doc.expires && new Date(doc.expires) < new Date(Date.now() + 4 * 24 * 60 * 60 * 1000)
  );

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white font-sans">
        <div className="max-w-5xl mx-auto px-2">
          {/* {profile && (
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-gray-800">Welcome, {profile.name || user.email}!</h1>
              {profile.org_name && <p className="text-gray-600">Organization: {profile.org_name}</p>}
            </div>
          )} */}

          {showNotification && expiringDocs.length > 0 && (
            <Alert className="mb-8 flex items-center justify-between rounded-xl shadow border-l-4 border-yellow-400 bg-yellow-50">
              <div className="flex items-center gap-3">
                <FileWarning className="w-6 h-6 text-yellow-500" />
                <div>
                  <AlertTitle className="font-bold">Expiring Soon</AlertTitle>
                  <AlertDescription className="text-sm">
                    {expiringDocs.length} document(s) will expire in the next 3 days!
                  </AlertDescription>
                </div>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setShowNotification(false)} aria-label="Dismiss notification">
                ×
              </Button>
            </Alert>
          )}

          <Card>
            <CardHeader className="sticky top-0 z-10 bg-white/90 rounded-t-2xl border-b border-gray-100 flex flex-row items-center justify-between px-8 py-6">
              <CardTitle className="flex items-center gap-3 text-2xl font-bold">
                <FileText className="w-7 h-7 text-indigo-500" /> My Documents
                <Button variant="link" size="sm" className="text-indigo-600">
                  <Link to="/my-docs">See all</Link>
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0 py-0">
              <div className="overflow-x-auto">
                {documentsLoading ? (
                  <div className="py-8 text-center text-gray-500">Loading documents...</div>
                ) : documentsError ? (
                  <div className="py-8 text-center text-red-500">{documentsError}</div>
                ) : documents.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-20 text-center">
                    <FileText className="w-16 h-16 text-indigo-200 mb-4" />
                    <div className="text-gray-400 mb-6">You have no documents yet.</div>
                    <Button size="sm" variant="default" className="font-semibold gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700">
                      <Link to="/documents/upload" className="flex items-center gap-2">
                        <Plus className="w-4 h-4" /> Upload Document
                      </Link>
                    </Button>
                  </div>
                ) : (
                  <Table className="min-w-[700px] border-separate border-spacing-0">
                    <TableHeader>
                      <TableRow>
                        <TableHead className="px-8 py-4 text-base font-semibold">Name</TableHead>
                        <TableHead className="px-8 py-4 text-base font-semibold">Type</TableHead>
                        <TableHead className="px-8 py-4 text-base font-semibold">Status</TableHead>
                        <TableHead className="px-8 py-4 text-base font-semibold">Expires</TableHead>
                        <TableHead className="px-8 py-4 text-base font-semibold">Last Access</TableHead>
                        <TableHead className="px-8 py-4 text-base font-semibold">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {documents.map((doc, idx) => (
                        <TableRow key={doc.id} className={`transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-indigo-50/40'} hover:bg-indigo-100/60`}>
                          <TableCell className="px-8 py-4 font-medium flex items-center gap-2 text-gray-800">
                            <FileText className="w-5 h-5 text-indigo-400" /> {doc.name}
                          </TableCell>
                          <TableCell className="px-8 py-4">
                            <Badge variant="secondary">{doc.type}</Badge>
                          </TableCell>
                          <TableCell className="px-8 py-4">
                            {doc.status === 'encrypted' && <Badge variant="default" className="bg-yellow-50 text-yellow-700 border-yellow-400">🔒 Encrypted</Badge>}
                            {doc.status === 'decrypted' && <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-400">✅ Decrypted</Badge>}
                            {doc.status === 'expired' && <Badge variant="outline" className="bg-gray-50 text-gray-500 border-gray-300">⏳ Expired</Badge>}
                          </TableCell>
                          <TableCell className="px-8 py-4">{doc?.expires ? new Date(doc.expires).toLocaleDateString() : '—'}</TableCell>
                          <TableCell className="px-8 py-4">{doc?.lastAccess ? new Date(doc.lastAccess).toLocaleDateString() : 'Never'}</TableCell>
                          <TableCell className="px-8 py-4 flex gap-2">
                            <Button size="sm" className="rounded-lg font-semibold">
                              <Link to={`/documents/${doc.id}/view`}>View</Link>
                            </Button>
                            <Button size="sm" variant="secondary" className="rounded-lg font-semibold" disabled>Download</Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-wrap gap-4 mb-10 mt-8">
            <Button variant="outline" className="flex items-center gap-2 px-5 py-2 rounded-lg shadow font-semibold">
              <Link to="/profile/keys" className="flex items-center gap-2">
                <KeyRound className="w-5 h-5" /> Import Private Key
              </Link>
            </Button>
            <Button className="flex items-center gap-2 px-5 py-2 rounded-lg shadow font-semibold">
              <Link to="/profile/keys" className="flex items-center gap-2">
                <Plus className="w-5 h-5" /> Generate New Key Pair
              </Link>
            </Button>
            <Button variant="default" className="flex items-center gap-2 px-5 py-2 rounded-lg shadow font-semibold bg-indigo-600 hover:bg-indigo-700 text-white">
              <Link to="/documents/upload" className="flex items-center gap-2">
                <Upload className="w-5 h-5" /> Upload Document
              </Link>
            </Button>
          </div>

          <Alert className="flex items-center gap-3 rounded-xl shadow bg-blue-50 border-l-4 border-blue-400">
            <ShieldAlert className="w-6 h-6 text-blue-500" />
            <div>
              <AlertTitle className="font-bold">Security Reminder</AlertTitle>
              <AlertDescription className="text-sm">
                Never share your private key. All decryption happens in your browser for maximum security.
              </AlertDescription>
            </div>
          </Alert>
        </div>
      </div>

      <OnboardingModal
        isOpen={showOnboarding}
        onComplete={() => {
          console.log('[Dashboard] OnboardingModal onComplete called');
          setShowOnboarding(false);
          refreshProfile();
        }}
        onClose={() => {
          console.log('[Dashboard] OnboardingModal onClose called');
          setShowOnboarding(false);
        }}
      />
    </Layout>
  );
};

export default DashboardPage;
