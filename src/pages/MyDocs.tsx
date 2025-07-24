import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import CardWrapper from '../components/CardWrapper';
import { FileText, FolderOpen, Loader2, Trash2 } from 'lucide-react';
import { Document } from '../types';
import { documentHelpers } from '../helper/backend_helper';
import ShareModal from '../components/ShareModal';
// import { Helmet } from 'react-helmet';

type TabType = 'active' | 'deleted';

const MyDocs = () => {
  const [activeTab, setActiveTab] = useState<TabType>('active');
  const [activeDocuments, setActiveDocuments] = useState<Document[]>([]);
  const [deletedDocuments, setDeletedDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingIds, setDeletingIds] = useState<string[]>([]);
  const [shareModal, setShareModal] = useState<{ open: boolean; docId: string | null; docName: string | null }>({ open: false, docId: null, docName: null });

  const fetchActiveDocuments = async () => {
    setLoading(true);
    setError(null);
    try {
      const docs = await documentHelpers.listDocuments();
      setActiveDocuments(docs as Document[]);
    } catch (err) {
      setError('Failed to load active documents');
    } finally {
      setLoading(false);
    }
  };

  const fetchDeletedDocuments = async () => {
    setLoading(true);
    setError(null);
    try {
      const docs = await documentHelpers.listDeletedDocuments();
      setDeletedDocuments(docs as Document[]);
    } catch (err) {
      setError('Failed to load deleted documents');
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
  };

  useEffect(() => {
    if (activeTab === 'active') {
      fetchActiveDocuments();
    } else {
      fetchDeletedDocuments();
    }
  }, [activeTab]);

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this document?')) {
      return;
    }

    setDeletingIds(prev => [...prev, id]);
    try {
      await documentHelpers.deleteDocument(id);
      setActiveDocuments((docs) => docs.filter((doc) => doc.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document');
    } finally {
      setDeletingIds(prev => prev.filter(deleteId => deleteId !== id));
    }
  };

  const currentDocuments = activeTab === 'active' ? activeDocuments : deletedDocuments;

  const renderDocumentList = (documents: Document[], showActions: boolean = true) => {
    if (loading) {
      return (
        <div className="text-center text-gray-500 py-10">Loading documents...</div>
      );
    }

    if (documents.length === 0) {
      return (
        <div className="flex flex-col items-center py-16 text-center">
          {activeTab === 'active' ? (
            <>
              <FolderOpen className="w-12 h-12 text-gray-300 mb-4" />
              <p className="text-gray-600 text-lg mb-2">No documents found.</p>
              <p className="text-gray-400 mb-4 text-sm">Start by uploading your first document.</p>
              <Link
                to="/documents/upload"
                className="text-white bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-md text-sm font-medium"
              >
                Upload New
              </Link>
            </>
          ) : (
            <>
              <Trash2 className="w-12 h-12 text-gray-300 mb-4" />
              <p className="text-gray-600 text-lg mb-2">No deleted documents found.</p>
              <p className="text-gray-400 text-sm">Deleted documents will appear here.</p>
            </>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-5">
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="flex items-center justify-between py-4 px-[10px]"
          >
            {/* Left Side - File Info */}
            <div className="flex items-center gap-4">
              <FileText className="w-5 h-5 text-indigo-400" />
              <div>
                <p className="text-sm font-medium text-gray-900 flex items-center gap-2">
                  {doc.name}
                  {doc.s3Link && (
                    <span
                      className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs font-semibold ml-2"
                      aria-label="On Cloud"
                      tabIndex={0}
                    >
                      OnCloud
                    </span>
                  )}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {doc.type} · {doc.size ? (doc.size / 1024).toFixed(1) : '-'} KB ·{' '}
                  {new Date(doc.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
            {/* Right Side - Action Buttons */}
            {showActions && (
              <div className="flex gap-2 flex-shrink-0">
                <Link
                  to={`/documents/manage/${doc.id}`}
                  className="flex text-xs px-3 py-1 bg-purple-100 text-purple-700 hover:bg-purple-200 rounded-md"
                  aria-label={`Manage document ${doc.name}`}
                  tabIndex={0}
                >
                  Manage
                </Link>
                {doc.s3Link && activeTab === 'active' && (
                  <button
                    className="text-xs px-3 py-1 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded-md font-semibold focus:outline-none focus:ring-2 focus:ring-blue-400"
                    aria-label="Share document"
                    tabIndex={0}
                    onClick={() => setShareModal({ open: true, docId: doc.id, docName: doc.name })}
                    type="button"
                  >
                    Share
                  </button>
                )}
                {activeTab === 'active' && (
                  <>
                    {/* <Link
                      to={`/documents/${doc.id}/share`}
                      className="text-xs px-3 py-1 bg-green-100 text-green-700 hover:bg-green-200 rounded-md"
                    >
                      Share
                    </Link> */}
                    <button
                      onClick={() => handleDelete(doc.id)}
                      disabled={deletingIds.includes(doc.id)}
                      className="text-xs px-3 py-1 bg-red-100 text-red-700 hover:bg-red-200 rounded-md inline-flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {deletingIds.includes(doc.id) ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          Deleting...
                        </>
                      ) : (
                        'Delete'
                      )}
                    </button>
                  </>
                )}
                {activeTab === 'deleted' && (
                  <span className="text-xs px-3 py-1 bg-gray-100 text-gray-600 rounded-md">
                    Deleted
                  </span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <Layout>
      {/* <Helmet>
        <title>Sensecure Docs</title>
      </Helmet> */}
      <div className="container">
        <CardWrapper>
          <div className="w-full flex py-[5px] justify-between items-center">
            {/* Left-aligned heading */}
            <div className="flex items-center gap-2">
              <FileText className="text-indigo-500 " />
              <h1 className="text-xl font-semibold text-gray-800">My Documents</h1>
            </div>

            {/* Right-aligned button */}
            <Link
              to="/documents/upload"
              className="text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-md"
            >
              Upload New
            </Link>
          </div>
        </CardWrapper>
        <br />
        <CardWrapper>
          <div className="w-[940px] bg-white rounded-xl px-4 py-6">
            {/* Tab Navigation */}
            <div className="mb-6">
              <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                  <button
                    onClick={() => handleTabChange('active')}
                    className={`py-2 px-1 border-b-2 font-medium text-sm ${
                      activeTab === 'active'
                        ? 'border-indigo-500 text-indigo-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                    aria-label="View active documents"
                    tabIndex={0}
                  >
                    Active Documents
                  </button>
                  <button
                    onClick={() => handleTabChange('deleted')}
                    className={`py-2 px-1 border-b-2 font-medium text-sm ${
                      activeTab === 'deleted'
                        ? 'border-indigo-500 text-indigo-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                    aria-label="View deleted documents"
                    tabIndex={0}
                  >
                    Deleted Documents
                  </button>
                </nav>
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-md">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}
            
            {/* Document List */}
            {renderDocumentList(currentDocuments, true)}
          </div>
        </CardWrapper>
        <ShareModal
          isOpen={shareModal.open}
          onClose={() => setShareModal({ open: false, docId: null, docName: null })}
          documentId={shareModal.docId || ''}
          documentName={shareModal.docName || ''}
        />
      </div>
    </Layout>
  );
};

export default MyDocs;
