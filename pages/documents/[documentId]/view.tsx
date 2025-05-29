import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Layout from '../../../components/Layout';
import Head from 'next/head';
// import { type User as SupabaseUser } from '@supabase/supabase-js';
import { useUser } from '../../../components/useUser';
import { useIsAdmin } from '../../../components/useIsAdmin';
// import * as pdfjsLib from 'pdfjs-dist'; // No longer needed for client-side rendering
import ShareModal from '../../../components/ShareModal';
import { FileText } from 'lucide-react';
import { documentHelpers, withErrorHandling } from '../../../src/helper/backend_helper';

// pdf.js worker setup is no longer needed here as we are not rendering PDFs client-side.
// if (typeof window !== 'undefined') {
//   pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js'; 
// }

// Assuming AppUser has at least an 'id' string property
interface AppUserMinimal {
    id: string;
    // Add other properties from AppUser that ClientSideDecrypter might need
}

interface ClientSideDecrypterProps {
  documentId: string;
  currentUser: AppUserMinimal | null; 
  isCurrentUserAdmin: boolean;
}

// Renaming to reflect its new role: primarily displaying info and actions, not full client decryption for view
const DocumentInfoViewer = ({ documentId, currentUser, isCurrentUserAdmin }: ClientSideDecrypterProps) => {
  const [status, setStatus] = useState('Loading document information...');
  const [error, setError] = useState<string | null>(null);
  // DecryptedData is no longer stored for direct rendering here
  // const [decryptedData, setDecryptedData] = useState<ArrayBuffer | null>(null);
  const [docName, setDocName] = useState<string | null>(null);
  const [docMimeType, setDocMimeType] = useState<string | null>(null);
  const [docCreatorId, setDocCreatorId] = useState<string | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isDataLoaded, setIsDataLoaded] = useState(false); // To enable download button once metadata is loaded

  useEffect(() => {
    if (!documentId || !currentUser) {
        if (!currentUser && documentId) setStatus('Authenticating user...');
        return;
    }

    const fetchDocumentMetadata = async () => {
      setStatus('Fetching document information...');
      setError(null);
      setIsDataLoaded(false);

      try {
        // This API endpoint might be simplified if it no longer needs to send encrypted blobs for client decryption
        const response = await fetch(`/api/documents/${documentId}/view`); 
        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.error || `Failed to fetch document information: ${response.statusText}`);
        }
        const data = await response.json();
        setDocName(data.documentName || documentId);
        setDocMimeType(data.documentMimeType || 'application/octet-stream'); 
        setDocCreatorId(data.creatorId || null);
        // We don't need to process encryptedDocumentBlob or userSpecificEncryptedAesPassword here anymore
        
        setStatus('Document information loaded.');
        setIsDataLoaded(true);
      } catch (err: unknown) {
        console.error('Error fetching document information:', err);
        const errorMessage = err instanceof Error ? err.message : String(err);
        setError(errorMessage);
        setStatus('Error loading document information.');
      }
    };

    fetchDocumentMetadata();
  }, [documentId, currentUser]);

  const canShare = currentUser && docCreatorId && (docCreatorId === currentUser.id || isCurrentUserAdmin);
  // Download button is enabled if metadata has loaded and no critical error fetching metadata occurred
  const canDownload = isDataLoaded && !error;

  // const handleDownloadWatermarked = () => {
    // window.location.href = `/api/documents/${documentId}/download-watermarked-decrypted`;
  // };
 
  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      <div className="flex justify-between items-start mb-4">
        <div>
            <h2 className="text-xl font-semibold">Document Details</h2>
            {docName && <p className="text-sm text-gray-600"><span className="font-semibold">Name:</span> {docName}</p>}
            <p className="text-xs text-gray-500 mb-1"><span className="font-semibold">ID:</span> {documentId}</p>
            {docMimeType && <p className="text-xs text-gray-500"><span className="font-semibold">Type:</span> {docMimeType}</p>}
        </div>
        <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2 mt-2 sm:mt-0">
            {canDownload && (
                <div className="flex flex-col gap-2 sm:flex-row sm:gap-2">
                    <button
                        onClick={() => {
                            const url = `/documents/pdf-viewer.html?documentId=${documentId}`;
                            window.open(url, '_blank', 'noopener');
                        }}
                        className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors w-full sm:w-auto"
                    >
                        <span className="inline-flex items-center"><FileText className="w-4 h-4 mr-2" />Open Secure Viewer</span>
                    </button>
                    <button
                        onClick={() => {
                            const url = `/documents/pdf-viewer.html?documentId=${documentId}`;
                            const link = document.createElement('a');
                            link.href = url;
                            link.download = `secure_viewer_${documentId}.html`;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                        }}
                        className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors w-full sm:w-auto"
                    >
                        <span className="inline-flex items-center"><FileText className="w-4 h-4 mr-2" />Download Secure Viewer</span>
                    </button>
                </div>
            )}
            {canShare && (
                <button 
                    onClick={() => setIsShareModalOpen(true)}
                    className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors w-full sm:w-auto"
                >
                    Share Document
                </button>
            )}
        </div>
      </div>
      <p className="mb-2">Status: <span className={`font-medium ${error ? 'text-red-600' : 'text-green-600'}`}>{status}</span></p>
      {error && <p className="text-red-600 bg-red-100 p-3 rounded mb-4">Error: {error}</p>}
      
      {!isDataLoaded && !error && (
        <div className="mt-4 p-4 border rounded bg-gray-50 text-center">
          <p>Loading document details...</p>
        </div>
      )}

      {isDataLoaded && !error && docMimeType && !docMimeType.startsWith('application/pdf') && (
        <div className="mt-4 p-3 bg-yellow-50 text-yellow-700 rounded-md text-sm">
            <p><strong>Note:</strong> This document is of type &apos;{docMimeType}&apos;. The downloaded version will be a watermarked PDF if the original was a PDF processed by the system. For other types, behavior may vary.</p>
        </div>
      )}
      
      {/* The direct rendering of decrypted content is removed. */}
      {/* <canvas id="pdf-canvas"></canvas> or <img> tags are no longer populated here. */}

      <ShareModal 
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        documentId={documentId}
        documentName={docName || 'this document'}
      />
    </div>
  );
};

// The ClientSideDecrypterWithPdf component is redundant and removed.
/*
const ClientSideDecrypterWithPdf = ({ documentId, currentUser, isCurrentUserAdmin }: ClientSideDecrypterProps) => {
  const [status, setStatus] = useState('Loading document data... (PDF Decrypter)');
  return <div>PDF Decrypter for {documentId} - (Content needs implementing or component removal)</div>;
};
*/

const DocumentViewPage = () => {
  const router = useRouter();
  const { documentId } = router.query;
  
  // Updated useUser destructuring: no 'error' property returned by the hook.
  const { user: currentUser, loading: userIsLoading } = useUser();
  
  // useIsAdmin returns a direct boolean, this is correct.
  const isAdmin = useIsAdmin();

  const [clientDocumentId, setClientDocumentId] = useState<string | null>(null);

  useEffect(() => {
    if (documentId && typeof documentId === 'string') {
      setClientDocumentId(documentId);
    }
  }, [documentId]);

  if (userIsLoading) { 
    return (
        <Layout>
            <Head><title>Loading Document...</title></Head>
            <div className="flex justify-center items-center h-screen">
                <p className="text-xl text-gray-700">Loading user and document data...</p>
            </div>
        </Layout>
    );
  }
  
  // Removed userAuthError block as the hook doesn't provide it.
  // Authentication issues will primarily be handled by !currentUser check below.

  if (!currentUser) {
    return (
        <Layout>
            <Head><title>Access Denied</title></Head>
            <div className="container mx-auto px-4 py-8">
                <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
                <p className="text-red-700 bg-red-100 p-4 rounded">You must be logged in to view this document.</p>
            </div>
        </Layout>
    );
  }

  return (
    <Layout>
      <Head>
        <title>View Document</title>
      </Head>
      <div className="container mx-auto px-4 py-8">
        {clientDocumentId ? (
          <DocumentInfoViewer
            documentId={clientDocumentId} 
            currentUser={currentUser as AppUserMinimal} // Casting is okay, AppUser is a superset of AppUserMinimal
            isCurrentUserAdmin={isAdmin} 
          />
        ) : (
          <p>Loading document ID...</p>
        )}
      </div>
    </Layout>
  );
};

export default DocumentViewPage; 