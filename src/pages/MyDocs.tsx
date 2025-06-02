  import React, { useEffect, useState } from 'react';
  import { Link } from 'react-router-dom';
  import { useDocuments } from '../hooks/useDocuments';
  import { Document } from '../types';
  import CardWrapper from '../components/CardWrapper';
  // import 

  const MyDocs = () => {
    const { getMyDocuments, deleteDocument, loading, error } = useDocuments();
    const [documents, setDocuments] = useState<Document[]>([]);

    useEffect(() => {
      fetchDocuments();
    }, []);

  const fetchDocuments = async () => {
    try {
      const docs = await getMyDocuments();

      // Normalize docs so they fit your Document type exactly
      const normalizedDocs: Document[] = docs.map(doc => ({
    id: doc.id,
    name: doc.name || 'Unknown name',
    type: doc.type || 'Unknown type',
    size: doc.size || 0,
    created_at: doc.created_at,
    updated_at: doc.updated_at || doc.created_at, // fallback if missing
    owner_id: doc.owner_id || 'unknown-owner',   // fallback or fix this
  }));


    setDocuments(normalizedDocs);
  } catch (err) {
    console.error('Error fetching documents:', err);
  }
};


    const handleDelete = async (documentId: string) => {
      if (window.confirm('Are you sure you want to delete this document?')) {
        try {
          await deleteDocument(documentId);
          setDocuments(documents.filter(doc => doc.id !== documentId));
        } catch (err) {
          console.error('Error deleting document:', err);
        }
      }
    };

    if (loading) {
      return (
        <div className="flex items-center justify-center h-full">
          <p className="text-gray-600">Loading...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="bg-red-50 p-4 rounded-md">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      );
    }

    return (
      <div className="container mx-auto px-4 py-8">
        <CardWrapper>
          <h1 className="text-2xl font-bold mb-6">My Documents</h1>
          <div className="bg-white rounded-lg p-6">
            <div className="flex justify-between items-center">
              <Link
                to="/documents/upload"
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
              >
                Upload New Document
              </Link>
            </div>

            {documents.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-500">No documents found. Upload your first document!</p>
              </div>
            ) : (
              <div className="bg-white shadow overflow-hidden sm:rounded-md">
                <ul className="divide-y divide-gray-200">
                  {documents.map((doc) => (
                    <li key={doc.id}>
                      <div className="px-4 py-4 sm:px-6">
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-indigo-600 truncate">
                              {doc.name}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              Type: {doc.type} · Size: {(doc.size / 1024).toFixed(2)} KB
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              Created: {new Date(doc.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex space-x-2">
                            <Link
                              to={`/documents/${doc.id}/view`}
                              className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-indigo-700 bg-indigo-100 hover:bg-indigo-200"
                            >
                              View
                            </Link>
                            <Link
                              to={`/documents/${doc.id}/share`}
                              className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-green-700 bg-green-100 hover:bg-green-200"
                            >
                              Share
                            </Link>
                            <button
                              onClick={() => handleDelete(doc.id)}
                              className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-red-700 bg-red-100 hover:bg-red-200"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </CardWrapper>
      </div>
    );
  };

  export default MyDocs; 