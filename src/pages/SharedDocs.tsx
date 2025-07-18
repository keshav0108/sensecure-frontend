import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import Layout from '../components/Layout';
import { useUser } from '../lib/context/UserContext';
import {
  Card,
  CardContent,
} from '../components/ui/card';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../components/ui/table';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../components/ui/alert';
import {
  FileText,
  AlertTriangle,
  FolderOpen,
  ChevronLeft,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import CardWrapper from '../components/CardWrapper';

interface SharedDocument {
  id: string;
  name: string;
  mime_type: string;
  created_at: string;
  creator_email: string;
}

const SkeletonRow = () => (
  <TableRow>
    <TableCell className="animate-pulse bg-gray-100 h-6 rounded" colSpan={5}></TableCell>
  </TableRow>
);

const SharedDocsPage = () => {
  const navigate = useNavigate();
  const { user, isLoading: userLoading } = useUser();
  const [documents, setDocuments] = useState<SharedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userLoading && !user) {
      navigate('/login');
    }
  }, [user, userLoading, navigate]);

  useEffect(() => {
    if (user) {
      const fetchSharedDocuments = async () => {
        setLoading(true);
        setError(null);
        try {
          const response = await fetch('/api/documents/shared-with-me'); // Adjust if needed
          if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || 'Failed to fetch shared documents');
          }
          const data = await response.json();
          setDocuments(data.documents || []);
        } catch (err: unknown) {
          console.error('Error fetching shared documents:', err);
          if (err instanceof Error) {
            setError(err.message);
          } else {
            setError('Failed to fetch shared documents');
          }
        } finally {
          setLoading(false);
        }
      };

      fetchSharedDocuments();
    }
  }, [user]);

  if (userLoading || (!user && !error && loading)) {
    return (
      <Layout>
        <Helmet>
          <title>Loading Shared Documents...</title>
        </Helmet>
        <div className="max-w-3xl w-full mx-auto px-4 py-8 text-center">
          <p className="text-xl">Loading...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Helmet>
        <title>Shared Docs</title>
      </Helmet>

      <Card className=" w-full rounded-2xl border-none ">
        <CardWrapper>
          <div className="w-full p-[10px] flex justify-between items-center">
            <div className="flex items-center gap-2">
              <span
                onClick={() => navigate(-1)}
                className="inline-flex items-center cursor-pointer"
              >
                <ChevronLeft style={{ color: '#707070' }} className="w-4 h-10" />
              </span>
              <h1 className="text-xl font-semibold text-gray-800">Shared Documents</h1>
            </div>
          </div>
        </CardWrapper>

        <br />

        <CardWrapper>
        <CardContent className="px-0 py-0">
          <div className="overflow-x-auto">
            {loading ? (
              <Table className="min-w-[600px] border-separate border-spacing-0">
                <TableHeader>
                  <TableRow>
                    <TableHead className="px-8 py-4">Name</TableHead>
                    <TableHead className="px-8 py-4">Shared By</TableHead>
                    <TableHead className="px-8 py-4">Type</TableHead>
                    <TableHead className="px-8 py-4">Shared On</TableHead>
                    <TableHead className="px-8 py-4">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...Array(3)].map((_, i) => <SkeletonRow key={i} />)}
                </TableBody>
              </Table>
            ) : error ? (
              <div className="flex flex-col items-center justify-center py-16">
                <AlertTriangle className="w-12 h-12 text-red-400 mb-4" />
                <Alert variant="destructive" className="mb-4 max-w-md mx-auto">
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              </div>
            ) : documents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <FolderOpen className="w-16 h-16 text-indigo-200 mb-4" />
                <div className="text-lg text-gray-500 mb-2 font-semibold">No documents shared with you.</div>
                <div className="text-gray-400 mb-6">When someone shares a document, it will appear here.</div>
              </div>
            ) : (
              <Table className="min-w-[600px] border-separate border-spacing-0">
                <TableHeader>
                  <TableRow>
                    <TableHead className="px-8 py-4 text-base font-semibold">Name</TableHead>
                    <TableHead className="px-8 py-4 text-base font-semibold">Shared By</TableHead>
                    <TableHead className="px-8 py-4 text-base font-semibold">Type</TableHead>
                    <TableHead className="px-8 py-4 text-base font-semibold">Shared On</TableHead>
                    <TableHead className="px-8 py-4 text-base font-semibold">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {documents.map((doc, idx) => (
                    <TableRow
                      key={doc.id}
                      className={`transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-indigo-50/40'} hover:bg-indigo-100/60`}
                    >
                      <TableCell className="px-8 py-4 font-medium text-gray-800 flex items-center gap-2">
                        <FileText className="w-5 h-5 text-indigo-400" /> {doc.name}
                      </TableCell>
                      <TableCell className="px-8 py-4 text-sm text-gray-500">{doc.creator_email}</TableCell>
                      <TableCell className="px-8 py-4 text-sm text-gray-500">{doc.mime_type}</TableCell>
                      <TableCell className="px-8 py-4 text-sm text-gray-500">
                        {new Date(doc.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="px-8 py-4 text-sm font-medium">
                        {doc.mime_type === 'application/pdf' ? (
                          <div className="flex flex-col gap-2 sm:flex-row sm:gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const url = `/documents/pdf-viewer.html?documentId=${doc.id}`;
                                window.open(url, '_blank', 'noopener');
                              }}
                              className="flex items-center gap-2"
                            >
                              <FileText className="w-4 h-4" /> Open Secure Viewer
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const url = `/documents/pdf-viewer.html?documentId=${doc.id}`;
                                const link = document.createElement('a');
                                link.href = url;
                                link.download = `secure_viewer_${doc.id}.html`;
                                document.body.appendChild(link);
                                link.click();
                                document.body.removeChild(link);
                              }}
                              className="flex items-center gap-2"
                            >
                              <FileText className="w-4 h-4" /> Download Secure Viewer
                            </Button>
                          </div>
                        ) : (
                          <span className="text-gray-400">N/A (not a PDF)</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </CardContent>
        </CardWrapper>
      </Card>
    </Layout>
  );
};

export default SharedDocsPage;
