//   import { useEffect, useState } from 'react';
//   import { Link } from 'react-router-dom';
//   import Layout from '../components/Layout';
//   import { useDocuments } from '../hooks/useDocuments';
//   import { Document } from '../types';
//   import CardWrapper from '../components/CardWrapper';

//   const MyDocs = () => {
//     const { getMyDocuments, deleteDocument, loading, error } = useDocuments();
//     const [documents, setDocuments] = useState<Document[]>([]);

//     useEffect(() => {
//       fetchDocuments();
//     }, []);

// const fetchDocuments = async () => {
//   try {
//     const docs = await getMyDocuments();

//     // Normalize docs so they fit your Document type exactly
//     const normalizedDocs: Document[] = docs.map(doc => ({
//   id: doc.id,
//   name: doc.name || 'Unknown name',
//   type: doc.type || 'Unknown type',
//   size: doc.size || 0,
//   created_at: doc.created_at,
//   updated_at: doc.updated_at || doc.created_at, // fallback if missing
//   owner_id: doc.owner_id || 'unknown-owner',   // fallback or fix this
// }));


//     setDocuments(normalizedDocs);
//   } catch (err) {
//     console.error('Error fetching documents:', err);
//   }
// };


//     const handleDelete = async (documentId: string) => {
//       if (window.confirm('Are you sure you want to delete this document?')) {
//         try {
//           await deleteDocument(documentId);
//           setDocuments(documents.filter(doc => doc.id !== documentId));
//         } catch (err) {
//           console.error('Error deleting document:', err);
//         }
//       }
//     };

//     if (loading) {
//       return (
//         <div className="flex items-center justify-center h-full">
//           <p className="text-gray-600">Loading...</p>
//         </div>
//       );
//     }

//     if (error) {
//       return (
//         <div className="bg-red-50 p-4 rounded-md">
//           <p className="text-sm text-red-700">{error}</p>
//         </div>
//       );
//     }

//     return (
//       <Layout>
//       <div className="container mx-auto px-4 py-8">
//         <CardWrapper>
//           <h1 className="text-2xl font-bold mb-6">My Documents</h1>
//           <div className="bg-white rounded-lg p-6">
//             <div className="flex justify-between items-center">
//               <Link
//                 to="/documents/upload"
//                 className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700"
//               >
//                 Upload New Document
//               </Link>
//             </div>

//             {documents.length === 0 ? (
//               <div className="text-center py-12">
//                 <p className="text-gray-500">No documents found. Upload your first document!</p>
//               </div>
//             ) : (
//               <div className="bg-white shadow overflow-hidden sm:rounded-md">
//                 <ul className="divide-y divide-gray-200">
//                   {documents.map((doc) => (
//                     <li key={doc.id}>
//                       <div className="px-4 py-4 sm:px-6">
//                         <div className="flex items-center justify-between">
//                           <div className="flex-1 min-w-0">
//                             <p className="text-sm font-medium text-indigo-600 truncate">
//                               {doc.name}
//                             </p>
//                             <p className="mt-1 text-xs text-gray-500">
//                               Type: {doc.type} · Size: {(doc.size / 1024).toFixed(2)} KB
//                             </p>
//                             <p className="mt-1 text-xs text-gray-500">
//                               Created: {new Date(doc.created_at).toLocaleDateString()}
//                             </p>
//                           </div>
//                           <div className="flex space-x-2">
//                             <Link
//                               to={`/documents/${doc.id}/view`}
//                               className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-indigo-700 bg-indigo-100 hover:bg-indigo-200"
//                             >
//                               View
//                             </Link>
//                             <Link
//                               to={`/documents/${doc.id}/share`}
//                               className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-green-700 bg-green-100 hover:bg-green-200"
//                             >
//                               Share
//                             </Link>
//                             <button
//                               onClick={() => handleDelete(doc.id)}
//                               className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-red-700 bg-red-100 hover:bg-red-200"
//                             >
//                               Delete
//                             </button>
//                           </div>
//                         </div>
//                       </div>
//                     </li>
//                   ))}
//                 </ul>
//               </div>
//             )}
//           </div>
//         </CardWrapper>
//       </div>
//       </Layout>
//     );
//   };

//   export default MyDocs; 

import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import CardWrapper from '../components/CardWrapper';
import { FileText, Settings, FolderOpen, FileWarning } from 'lucide-react';
import { Document } from '../types';
import { documentHelpers } from '../helper/backend_helper'; 

const MyDocs = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // useEffect(() => {
  //   const timeout = setTimeout(() => {
  //     const mockDocuments: Document[] = [
  //       {
  //         id: '1',
  //         name: 'Company Policy',
  //         type: 'application/pdf',
  //         size: 153600,
  //         created_at: new Date().toISOString(),
  //         updated_at: new Date().toISOString(),
  //         owner_id: 'user_123',
  //       },
  //       {
  //         id: '2',
  //         name: 'Meeting Notes',
  //         type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  //         size: 20480,
  //         created_at: new Date().toISOString(),
  //         updated_at: new Date().toISOString(),
  //         owner_id: 'user_123',
  //       },
  //     ];
  //     setDocuments(mockDocuments);
  //     setLoading(false);
  //   }, 1000);

  //   return () => clearTimeout(timeout);
  // }, []);
    // Fetch documents on mount
    useEffect(() => {
      const fetchDocs = async () => {
        setLoading(true);
        setError(null);
        try {
          const docs = await documentHelpers.listDocuments();
          setDocuments(docs as Document[]);
        } catch (err) {
          setError('Failed to load documents');
        } finally {
          setLoading(false);
        }
      };
      fetchDocs();
    }, []);

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this document?')) {
      setDocuments((docs) => docs.filter((doc) => doc.id !== id));
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-10">
        <CardWrapper>
               <div className="w-full flex p-[10px] justify-between items-center">
                {/* Left-aligned heading */}
                <div className="flex items-center gap-2">
                  <FileText className="text-indigo-500 w-6 h-6" />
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
          <div className="bg-white rounded-xl px-4 py-6">
            {loading ? (
              <div className="text-center text-gray-500 py-10">Loading documents...</div>
            ) : documents.length === 0 ? (
              <div className="flex flex-col items-center py-16 text-center">
                <FolderOpen className="w-12 h-12 text-gray-300 mb-4" />
                <p className="text-gray-600 text-lg mb-2">No documents found.</p>
                <p className="text-gray-400 mb-4 text-sm">Start by uploading your first document.</p>
                <Link
                  to="/documents/upload"
                  className="text-white bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-md text-sm font-medium"
                >
                  Upload New
                </Link>
              </div>
            ) : (
              <div className="space-y-5">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between border-b border-gray-100 py-4"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
                      <FileText className="w-5 h-5 text-indigo-400" />
                      <div>
                        <p className="text-sm font-medium text-gray-900 truncate">{doc.name}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {doc.type} · {(doc.size / 1024).toFixed(1)} KB ·{' '}
                          {new Date(doc.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      {/* <Link
                        to={`/documents/${doc.id}/view`}
                        className="text-xs px-3 py-1 bg-indigo-100 text-indigo-700 hover:bg-indigo-200 rounded-md"
                      >
                        View
                      </Link> */}
                      <Link
                        to={`/manage`}
                        className="text-xs px-3 py-1 bg-purple-100 text-purple-700 hover:bg-purple-200 rounded-md"
                      >
                        Manage
                      </Link>
                      <Link
                        to={`/documents/${doc.id}/share`}
                        className="text-xs px-3 py-1 bg-green-100 text-green-700 hover:bg-green-200 rounded-md"
                      >
                        Share
                      </Link>
                      <button
                        onClick={() => handleDelete(doc.id)}
                        className="text-xs px-3 py-1 bg-red-100 text-red-700 hover:bg-red-200 rounded-md"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardWrapper>
      </div>
    </Layout>
  );
};

export default MyDocs;
