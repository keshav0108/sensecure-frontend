import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useUser } from '../components/useUser';
import { Card, CardHeader, CardTitle, CardContent } from '../src/components/ui/card';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../src/components/ui/table';
import { Alert, AlertDescription, AlertTitle } from '../src/components/ui/alert';
import { FileText, AlertTriangle, FolderOpen, Users } from 'lucide-react';
// import { Button } from '../src/components/ui/button';
import { documentHelpers, withErrorHandling } from '../src/helper/backend_helper';
import type { DocumentMetadata } from '../src/helper/backend_helper';
import React from 'react';

interface SharedDocument extends DocumentMetadata {
  mime_type: string;
  creator_email: string;
}

const SkeletonRow = () => (
  <TableRow>
    <TableCell className="animate-pulse bg-gray-100 h-6 rounded" colSpan={5}></TableCell>
  </TableRow>
);

const SharedDocsPage = () => {
  const navigate = useNavigate();
  const { user, loading: userLoading } = useUser();
  const [documents, setDocuments] = useState<SharedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Shared With Me';
  }, []);

  useEffect(() => {
    if (!userLoading && !user) {
      navigate('/login');
    }
  }, [user, userLoading, navigate]);

  const fetchSharedDocuments = async () => {
    setLoading(true);
    try {
      const docs = await withErrorHandling(documentHelpers.getSharedDocuments());
      const sharedDocs: SharedDocument[] = docs.map(doc => ({
        ...doc,
        mime_type: doc.type,
        creator_email: '', // TODO: Add API to fetch actual creator email if needed
      }));
      setDocuments(sharedDocs);
    } catch (err) {
      console.error('Error fetching shared documents:', err);
      setError('Failed to load shared documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSharedDocuments();
  }, []);

  if (userLoading || (!user && !error && loading)) {
    return (
      <Layout>
        <div className="max-w-3xl w-full mx-auto px-4 py-8 text-center">
          <p className="text-xl">Loading...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Card className="max-w-3xl w-full mx-auto shadow-2xl rounded-2xl border border-gray-200 bg-white/90 p-0 animate-fade-in mt-8 mb-8">
        <CardHeader className="sticky top-0 z-10 bg-white/90 rounded-t-2xl border-b border-gray-100 flex flex-col gap-1 px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Users className="w-7 h-7 text-indigo-500" />
              <CardTitle className="text-2xl font-bold tracking-tight">Documents Shared With Me</CardTitle>
            </div>
          </div>
        </CardHeader>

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
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </CardContent>
      </Card>
    </Layout>
  );
};

export default SharedDocsPage;
