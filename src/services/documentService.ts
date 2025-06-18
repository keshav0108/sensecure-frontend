import { DocumentAccessRequest, CreateAccessRequestPayload, ProcessAccessRequestPayload } from '../types';
import { ACCESS_REQUEST_PATHS, getFullUrl } from '../utils/api-paths';

interface Document {
  size: number;
  type: string;
  name: string;
  id: string;
  created_at: string;
  updated_at: string;
  owner_id: string;
  shared_with: string[];
  // Add other document properties as needed
}

interface ShareDetails {
  document_id: string;
  shared_with: string;
}

export class DocumentService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('access_token');
    if (!token) {
      throw new Error('No authentication token found');
    }
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  }

  async uploadDocument(document: Omit<Document, 'id' | 'created_at' | 'updated_at'>): Promise<Document> {
    throw new Error('Not implemented - needs backend implementation');
  }

  async getMyDocuments(): Promise<Document[]> {
    throw new Error('Not implemented - needs backend implementation');
  }

  async getSharedDocuments(): Promise<Document[]> {
    throw new Error('Not implemented - needs backend implementation');
  }

  async shareDocument(shareDetails: ShareDetails): Promise<void> {
    throw new Error('Not implemented - needs backend implementation');
  }

  async deleteDocument(documentId: string): Promise<void> {
    throw new Error('Not implemented - needs backend implementation');
  }

  async requestAccess(documentId: string): Promise<void> {
    const response = await fetch(getFullUrl(ACCESS_REQUEST_PATHS.CREATE), {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ documentId }),
    });

    if (!response.ok) {
      if (response.status === 400) {
        throw new Error('You already have access or a pending request for this document');
      } else if (response.status === 404) {
        throw new Error('Document not found');
      }
      throw new Error('Failed to request access');
    }
  }

  async getPendingAccessRequests(): Promise<DocumentAccessRequest[]> {
    const response = await fetch(getFullUrl(ACCESS_REQUEST_PATHS.LIST_PENDING), {
      headers: this.getAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to fetch pending access requests');
    }

    return response.json();
  }

  async processAccessRequest(requestId: string, approve: boolean): Promise<void> {
    const response = await fetch(getFullUrl(ACCESS_REQUEST_PATHS.PROCESS), {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ requestId, approve }),
    });

    if (!response.ok) {
      if (response.status === 400) {
        throw new Error('Request already processed or not authorized');
      } else if (response.status === 404) {
        throw new Error('Request not found');
      }
      throw new Error('Failed to process access request');
    }
  }
} 