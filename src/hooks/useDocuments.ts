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

  const uploadDocument = useCallback(async (file: File, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const key = await generateKey(password);
      const fileContent = await file.text();
      const encryptedContent = await encryptData(fileContent, key);

      const document: Omit<Document, 'id' | 'created_at' | 'updated_at'> = {
        name: file.name,
        type: file.type,
        size: file.size,
        owner_id: user?.id || '',
        encrypted_data: JSON.stringify(encryptedContent),
        shared_with: []
      };

      return await documentService.uploadDocument(document);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload document');
      throw err;
    } finally {
      setLoading(false);
    }
  }, [user, documentService]);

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