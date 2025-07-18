import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import Layout from '../../components/Layout';
import { useUser } from '../../../components/useUser';
import { useIsAdmin } from '../../components/ui/useIsAdmin';
import ShareModal from '../../../components/ShareModal';
import { FileText } from 'lucide-react';
import { RequestAccessDialog } from '../../components/ui/RequestAccessDialog';

interface AppUserMinimal {
  id: string;
}

interface ClientSideDecrypterProps {
  documentId: string;
  currentUser: AppUserMinimal | null;
  isCurrentUserAdmin: boolean;
}

const DocumentInfoViewer = ({
  documentId,
  currentUser,
  isCurrentUserAdmin,
}: ClientSideDecrypterProps) => {
  const [status, setStatus] = useState('Loading document information...');
  const [error, setError] = useState<string | null>(null);
  const [docName, setDocName] = useState<string | null>(null);
  const [docMimeType, setDocMimeType] = useState<string | null>(null);
  const [docCreatorId, setDocCreatorId] = useState<string | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [showRequestAccess, setShowRequestAccess] = useState(false);

  useEffect(() => {
    if (!documentId || !currentUser) {
      if (!currentUser && documentId) setStatus('Authenticating user...');
      return;
    }

    const fetchMetadata = async () => {
      setStatus('Fetching document information...');
      setError(null);
      setIsDataLoaded(false);

      try {
        const response = await fetch(`/api/documents/${documentId}/view`);
        if (!response.ok) {
          const errData = await response.json();
          if (response.status === 403) {
            setShowRequestAccess(true);
            setError('You do not have access to this document.');
            setStatus('Access denied.');
            setIsDataLoaded(false);
            return;
          }
          throw new Error(errData.error || 'Failed to fetch document metadata');
        }

        const data = await response.json();
        setDocName(data.documentName || documentId);
        setDocMimeType(data.documentMimeType || 'application/octet-stream');
        setDocCreatorId(data.creatorId || null);
        setStatus('Document information loaded.');
        setIsDataLoaded(true);
      } catch (err: any) {
        setError(err.message);
        setStatus('Error loading document information.');
      }
    };

    fetchMetadata();
  }, [documentId, currentUser]);

  const handleRequestSent = () => {
    setStatus('Access request sent successfully.');
    setError('Waiting for document owner to approve your access request.');
  };

  const canShare =
    currentUser && docCreatorId && (docCreatorId === currentUser.id || isCurrentUserAdmin);

  const canDownload = isDataLoaded && !error;

  return (
    <div className="bg-white p-6 rounded-lg shadow-md">
      {error === 'You do not have access to this document.' ? (
        <div className="flex flex-col items-center justify-center min-h-[200px]">
          <div className="bg-red-100 text-red-700 p-4 rounded mb-4 text-center">
            <strong>{error}</strong>
          </div>
          <button
            onClick={() => window.history.back()}
            className="px-4 py-2 bg-gray-600 text-white text-sm rounded-md hover:bg-gray-700"
            aria-label="Go back"
          >
            Back
          </button>
        </div>
      ) : (
        <>
          <div className="flex justify-between items-start mb-4">
            <div>
              <h2 className="text-xl font-semibold">Document Details</h2>
              {docName && (
                <p className="text-sm text-gray-600">
                  <strong>Name:</strong> {docName}
                </p>
              )}
              <p className="text-xs text-gray-500">
                <strong>ID:</strong> {documentId}
              </p>
              {docMimeType && (
                <p className="text-xs text-gray-500">
                  <strong>Type:</strong> {docMimeType}
                </p>
              )}
            </div>
            <div className="flex flex-col space-y-2 sm:flex-row sm:space-x-2">
              {canDownload && (
                <>
                  <button
                    onClick={() => {
                      const url = `/documents/pdf-viewer.html?documentId=${documentId}`;
                      window.open(url, '_blank', 'noopener');
                    }}
                    className="px-4 py-2 bg-indigo-600 text-white text-sm rounded-md hover:bg-indigo-700"
                  >
                    <span className="inline-flex items-center">
                      <FileText className="w-4 h-4 mr-2" /> Open Secure Viewer
                    </span>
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
                    className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700"
                  >
                    <span className="inline-flex items-center">
                      <FileText className="w-4 h-4 mr-2" /> Download Secure Viewer
                    </span>
                  </button>
                </>
              )}
              {canShare && (
                <button
                  onClick={() => setIsShareModalOpen(true)}
                  className="px-4 py-2 bg-green-600 text-white text-sm rounded-md hover:bg-green-700"
                >
                  Share Document
                </button>
              )}
            </div>
          </div>

          <p className="mb-2">
            Status:{' '}
            <span className={`font-medium ${error ? 'text-red-600' : 'text-green-600'}`}>
              {status}
            </span>
          </p>

          {error && <div className="bg-red-100 text-red-700 p-3 rounded">{error}</div>}

          {!isDataLoaded && !error && (
            <div className="p-4 border rounded bg-gray-50 text-center">
              Loading document details...
            </div>
          )}

          {isDataLoaded && !error && docMimeType && !docMimeType.startsWith('application/pdf') && (
            <div className="mt-4 p-3 bg-yellow-50 text-yellow-700 rounded-md text-sm">
              <strong>Note:</strong> This document is of type &apos;{docMimeType}&apos;. Watermarked
              PDFs are only guaranteed for PDF types.
            </div>
          )}

          <ShareModal
            isOpen={isShareModalOpen}
            onClose={() => setIsShareModalOpen(false)}
            documentId={documentId}
            documentName={docName || 'this document'}
          />

          <RequestAccessDialog
            isOpen={showRequestAccess}
            onClose={() => setShowRequestAccess(false)}
            documentId={documentId}
            documentName={docName || 'this document'}
            onRequestSent={handleRequestSent}
          />
        </>
      )}
    </div>
  );
};

const DocumentViewPage = () => {
  const { documentId } = useParams<{ documentId: string }>();
  const navigate = useNavigate();
  const { user: currentUser, loading: userIsLoading } = useUser();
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
        <Helmet>
          <title>Loading Document...</title>
        </Helmet>
        <div className="flex justify-center items-center h-screen">
          <p className="text-xl text-gray-700">Loading user and document data...</p>
        </div>
      </Layout>
    );
  }

  if (!currentUser) {
    return (
      <Layout>
        <Helmet>
          <title>Access Denied</title>
        </Helmet>
        <div className="container mx-auto px-4 py-8">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
          <p className="text-red-700 bg-red-100 p-4 rounded">
            You must be logged in to view this document.
          </p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Helmet>
        <title>View Document</title>
      </Helmet>
      <div className="container mx-auto px-4 py-8">
        {clientDocumentId ? (
          <DocumentInfoViewer
            documentId={clientDocumentId}
            currentUser={currentUser as AppUserMinimal}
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
