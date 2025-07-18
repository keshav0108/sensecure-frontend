import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import CardWrapper from '../../components/CardWrapper';
import { DocumentService } from '../../services/documentService';
import { AlertTriangle, Loader2, Trash2, Plus } from 'lucide-react';

const DocumentShare = () => {
  const { documentId } = useParams();
  const documentService = new DocumentService();
  const [accessList, setAccessList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [newEmail, setNewEmail] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [removeLoadingId, setRemoveLoadingId] = useState<string | null>(null);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch access list
  const fetchAccessList = useCallback(async () => {
    if (!documentId) return;
    setLoading(true);
    setError(null);
    try {
      const result = await documentService.listDocumentAccess(documentId);
      setAccessList(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch access list');
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    fetchAccessList();
    // Polling for real-time updates
    if (pollingRef.current) clearInterval(pollingRef.current);
    pollingRef.current = setInterval(fetchAccessList, 10000);
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [fetchAccessList]);

  // Add new email/org to access list
  const handleAddAccess = async () => {
    if (!documentId || !newEmail.trim()) return;
    setAddLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await documentService.addDocumentAccess(documentId, [newEmail.trim()], []);
      setNewEmail('');
      setSuccess('Access granted successfully.');
      await fetchAccessList();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add access');
    } finally {
      setAddLoading(false);
      setTimeout(() => setSuccess(null), 3000);
    }
  };

  // Remove access (if supported)
  // (Assume backend supports removal by sharedAccessId)
  const handleRemoveAccess = async (sharedAccessId: string) => {
    // Not implemented: would require a DELETE endpoint
    // setRemoveLoadingId(sharedAccessId);
    // ...
    // setRemoveLoadingId(null);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <CardWrapper>
        <h1 className="text-2xl font-bold mb-6">Share Document</h1>
        <div className="bg-white rounded-lg p-6">
          {error && (
            <div className="bg-red-100 text-red-700 px-4 py-2 rounded mb-2 flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              {error}
            </div>
          )}
          {success && (
            <div className="bg-green-100 text-green-700 px-4 py-2 rounded mb-2">
              {success}
            </div>
          )}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Add Access (Email)</label>
            <div className="flex gap-2 mb-2">
              <input
                type="email"
                value={newEmail}
                onChange={e => setNewEmail(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddAccess(); }}}
                className="w-full md:w-64 p-2 border border-gray-300 rounded-md"
                placeholder="Enter email and press Enter"
                aria-label="Add email to access list"
                disabled={addLoading}
              />
              <button
                type="button"
                onClick={handleAddAccess}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-md"
                aria-label="Add email"
                disabled={!newEmail.trim() || addLoading}
              >
                {addLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Add
              </button>
            </div>
          </div>
          <div className="rounded-md border">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">#</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Access Level</th>
                  <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Shared At</th>
                  {/* <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Actions</th> */}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {loading ? (
                  <tr><td colSpan={4} className="text-center py-4"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></td></tr>
                ) : accessList.length === 0 ? (
                  <tr><td colSpan={4} className="text-center text-gray-500 py-4">No access granted yet.</td></tr>
                ) : (
                  accessList.map((entry, idx) => (
                    <tr key={entry.sharedAccessId}>
                      <td className="px-4 py-2">{idx + 1}</td>
                      <td className="px-4 py-2">{entry.email || '-'}</td>
                      <td className="px-4 py-2">{entry.accessLevel}</td>
                      <td className="px-4 py-2">{entry.sharedAt ? new Date(entry.sharedAt).toLocaleString() : '-'}</td>
                      {/* <td className="px-4 py-2">
                        <button
                          type="button"
                          onClick={() => handleRemoveAccess(entry.sharedAccessId)}
                          className="text-red-600 hover:text-red-800"
                          aria-label={`Remove access for ${entry.email}`}
                          disabled={removeLoadingId === entry.sharedAccessId}
                        >
                          {removeLoadingId === entry.sharedAccessId ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                        </button>
                      </td> */}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <p className="text-sm text-gray-400 mt-2">Document ID: {documentId}</p>
        </div>
      </CardWrapper>
    </div>
  );
};

export default DocumentShare; 