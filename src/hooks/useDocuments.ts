import { useState, useCallback } from 'react';
// import { useAuth } from '../context/AuthContext';
import { useAuth } from '../lib/context/AuthContext';
import { DocumentService } from '../services/documentService';
import { generateKey, encryptData, decryptData } from '../utils/encryption';

interface Document {
  id: string;
  name: string;
  type: string;
  size: number;
  owner_id: string;
  encrypted_data?: string;
  created_at: string;
  updated_at: string;
  shared_with: string[];
}

interface ShareDetails {
  document_id: string;
  shared_with: string;
}

export function useDocuments() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const documentService = new DocumentService();

  const uploadDocument = useCallback(async (file: File, sharingType: 'PUBLIC' | 'INTERNAL' | 'SECRET' = 'INTERNAL', accessEmails: string[] = []) => {
    setLoading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('name', file.name);
      formData.append('type', file.type);
      formData.append('sharingType', sharingType);
      if (sharingType === 'SECRET' && accessEmails.length > 0) {
        formData.append('emails', JSON.stringify(accessEmails));
      }
      return await documentService.uploadDocumentWithSharing(formData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload document');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [documentService]);

  const getMyDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      return await documentService.getMyDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch documents');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [documentService]);

  const getSharedDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      return await documentService.getSharedDocuments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch shared documents');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [documentService]);

  const shareDocument = useCallback(async (shareDetails: ShareDetails) => {
    setLoading(true);
    setError(null);
    try {
      await documentService.shareDocument(shareDetails);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to share document');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [documentService]);

  const decryptDocument = useCallback(async (document: Document, password: string) => {
    try {
      const key = await generateKey(password);
      const encryptedContent = JSON.parse(document.encrypted_data || '');
      return await decryptData(encryptedContent, key);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to decrypt document');
      throw err;
    }
  }, []);

  const deleteDocument = useCallback(async (documentId: string) => {
    setLoading(true);
    setError(null);
    try {
      await documentService.deleteDocument(documentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [documentService]);

  return {
    loading,
    error,
    uploadDocument,
    getMyDocuments,
    getSharedDocuments,
    shareDocument,
    decryptDocument,
    deleteDocument,
  };
} 