// Modal for sharing a document with other users
// - Shows user list, allows selecting users to share with
// - Calls /api/documents/[id]/assign and /unassign 

import React, { useState, useEffect } from 'react';
import { userHelpers, documentHelpers, withErrorHandling } from '../src/helper/backend_helper';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentId: string;
  documentName: string;
}

const ShareModal = ({ isOpen, onClose, documentId, documentName }: ShareModalProps) => {
  const [recipientEmail, setRecipientEmail] = useState('');
  const [accessLevel, setAccessLevel] = useState('read'); // Default to read access
  const [expiresAt, setExpiresAt] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Reset form when modal is opened/closed or document changes
  useEffect(() => {
    if (isOpen) {
      setRecipientEmail('');
      setError(null);
      setSuccessMessage(null);
      setIsLoading(false);
      setExpiresAt(null);
    } else {
      // Clear messages when modal is closed but not immediately on open if you prefer persistence until next open
      // setError(null); 
      // setSuccessMessage(null);
    }
  }, [isOpen, documentId]); // Reset if documentId changes while modal might be open (though unlikely for this flow)

  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      // Get user by email
      const user = await withErrorHandling(userHelpers.getUserByEmail(recipientEmail));
      if (!user) {
        setError('User not found');
        return;
      }

      // Assign access
      await withErrorHandling(documentHelpers.assignAccess(documentId, user.id, accessLevel));
      onClose();
    } catch (error) {
      console.error('Error sharing document:', error);
      setError('Failed to share document');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 transition-opacity duration-300 ease-in-out" onClick={onClose}>
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md transform transition-all duration-300 ease-in-out scale-95 opacity-0 animate-modalShow"
           onClick={e => e.stopPropagation()} // Prevent click inside modal from closing it
      >
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-800">Share Document</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
        </div>
        <p className="mb-1 text-sm text-gray-600">Sharing: <span className="font-medium text-gray-800">{documentName}</span></p>
        {/* <p className="mb-4 text-xs text-gray-500">ID: {documentId}</p> */}

        <div className="my-5">
          <label htmlFor="recipientEmail" className="block text-sm font-medium text-gray-700 mb-1">
            Recipient&apos;s Email Address
          </label>
          <input
            type="email"
            id="recipientEmail"
            value={recipientEmail}
            onChange={(e) => setRecipientEmail(e.target.value)}
            placeholder="user@example.com"
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm disabled:bg-gray-50"
            disabled={isLoading}
          />
          <label htmlFor="accessLevel" className="block text-sm font-medium text-gray-700 mt-4 mb-1">
            Access Level
          </label>
          <select
            id="accessLevel"
            value={accessLevel}
            onChange={(e) => setAccessLevel(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm disabled:bg-gray-50"
            disabled={isLoading}
          >
            <option value="read">Read</option>
            <option value="write">Write</option>
            <option value="admin">Admin</option>
          </select>
          <label htmlFor="expiresAt" className="block text-sm font-medium text-gray-700 mt-4 mb-1">
            (Optional) Access Expiration
          </label>
          <input
            type="datetime-local"
            id="expiresAt"
            value={expiresAt ? expiresAt.toISOString().slice(0, 16) : ''}
            onChange={(e) => setExpiresAt(e.target.value ? new Date(e.target.value) : null)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm disabled:bg-gray-50"
            disabled={isLoading}
          />
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 border border-red-200 rounded-md text-sm">
            <p className="font-medium">Error</p>
            <p>{error}</p>
          </div>
        )}
        {successMessage && (
          <div className="mb-4 p-3 bg-green-50 text-green-700 border border-green-200 rounded-md text-sm">
             <p className="font-medium">Success</p>
            <p>{successMessage}</p>
          </div>
        )}

        <div className="flex justify-end space-x-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleShare}
            disabled={isLoading || !recipientEmail}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md shadow-sm hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:bg-indigo-300"
          >
            {isLoading ? (
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white inline" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : null}
            {isLoading ? 'Sharing...' : 'Share Document'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShareModal;

// Basic CSS for modal animation (could be in a global CSS file or Tailwind config)
// Add this to your global CSS or a style tag if not using Tailwind JIT for animations:
/*
@keyframes modalShow {
  0% { transform: scale(0.95); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}
.animate-modalShow {
  animation: modalShow 0.3s ease-out forwards;
}
*/ 