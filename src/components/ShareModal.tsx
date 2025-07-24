// Modal for sharing a document with other users
// - Shows user list, allows selecting users to share with
// - Calls /api/documents/[id]/assign and /unassign 

import React, { useState, useEffect } from 'react';
import { documentHelpers } from '../helper/backend_helper';
import { Input } from './ui/input';
import { Button } from './ui/button';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentId: string;
  documentName: string;
}

type EmailResult = { email: string; success: boolean; error?: string };

const ShareModal = ({ isOpen, onClose, documentId, documentName }: ShareModalProps) => {
  const [emails, setEmails] = useState<string[]>(['']);
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<EmailResult[] | null>(null);

  useEffect(() => {
    if (isOpen) {
      setEmails(['']);
      setError(null);
      setIsLoading(false);
      setExpiresAt('');
      setResults(null);
    }
  }, [isOpen, documentId]);

  const handleEmailChange = (idx: number, value: string) => {
    setEmails((prev) => prev.map((e, i) => (i === idx ? value : e)));
  };

  const handleAddEmail = () => {
    setEmails((prev) => [...prev, '']);
  };

  const handleRemoveEmail = (idx: number) => {
    setEmails((prev) => prev.filter((_, i) => i !== idx));
  };

  const isValidEmail = (email: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const canSubmit = emails.filter(Boolean).every(isValidEmail) && emails.filter(Boolean).length > 0 && !isLoading;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    setResults(null);
    try {
      const response = await documentHelpers.shareDocumentLink(
        documentId,
        emails.filter(Boolean),
        expiresAt ? new Date(expiresAt).toISOString() : undefined
      );
      setResults(response.results || []);
    } catch (err: any) {
      setError(err.message || 'Failed to share document');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-800">Share Document</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl" aria-label="Close">&times;</button>
        </div>
        <p className="mb-1 text-sm text-gray-600">Sharing: <span className="font-medium text-gray-800">{documentName}</span></p>
        <form onSubmit={handleSubmit} className="my-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Recipient Emails</label>
            {emails.map((email, idx) => (
              <div key={idx} className="flex items-center gap-2 mb-2">
                <Input
                  type="email"
                  value={email}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleEmailChange(idx, e.target.value)}
                  placeholder="user@example.com"
                  aria-label={`Recipient email ${idx + 1}`}
                  required
                  className={isValidEmail(email) || !email ? '' : 'border-red-400'}
                  disabled={isLoading}
                />
                {emails.length > 1 && (
                  <Button type="button" variant="destructive" size="sm" onClick={() => handleRemoveEmail(idx)} aria-label="Remove email" disabled={isLoading}>-</Button>
                )}
                {idx === emails.length - 1 && (
                  <Button type="button" variant="secondary" size="sm" onClick={handleAddEmail} aria-label="Add email" disabled={isLoading}>+</Button>
                )}
              </div>
            ))}
            <p className="text-xs text-gray-500">Enter one or more emails to share with.</p>
          </div>
          <div>
            <label htmlFor="expiresAt" className="block text-sm font-medium text-gray-700 mb-1">(Optional) Expiry Date</label>
            <Input
              id="expiresAt"
              type="datetime-local"
              value={expiresAt}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setExpiresAt(e.target.value)}
              disabled={isLoading}
            />
          </div>
          {error && <div className="mb-2 p-2 bg-red-50 text-red-700 border border-red-200 rounded text-sm">{error}</div>}
          {results && (
            <div className="mb-2">
              <p className="font-medium text-sm mb-1">Results:</p>
              <ul className="space-y-1">
                {results.map(r => (
                  <li key={r.email} className={r.success ? 'text-green-700' : 'text-red-700'}>
                    {r.email}: {r.success ? 'Success' : `Error: ${r.error || 'Unknown error'}`}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isLoading}>Cancel</Button>
            <Button type="submit" variant="default" disabled={!canSubmit}>{isLoading ? 'Sharing...' : 'Share'}</Button>
          </div>
        </form>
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