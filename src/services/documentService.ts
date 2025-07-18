import { DocumentAccessRequest, CreateAccessRequestPayload, ProcessAccessRequestPayload } from '../types';
import { ACCESS_REQUEST_PATHS, getFullUrl } from '../utils/api-paths';
import {
  ORG_DOMAIN_PATHS,
  ORG_MEMBER_PATHS,
  DOC_UPLOAD_PATH,
  DOC_ACCESS_PATHS,
  getFullUrl as getApiUrl,
} from '../utils/api-paths';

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

  /**
   * List organization domains
   */
  async listOrganizationDomains(orgId: string): Promise<string[]> {
    const response = await fetch(getApiUrl(ORG_DOMAIN_PATHS.LIST(orgId)), {
      headers: this.getAuthHeaders(),
    });
    if (!response.ok) {
      if (response.status === 403) throw new Error('Forbidden: You do not have access to this organization.');
      throw new Error('Failed to fetch organization domains');
    }
    return response.json();
  }

  /**
   * Add a domain to organization
   */
  async addOrganizationDomain(orgId: string, domain: string): Promise<string> {
    const response = await fetch(getApiUrl(ORG_DOMAIN_PATHS.ADD(orgId)), {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ domain }),
    });
    if (!response.ok) {
      if (response.status === 403) throw new Error('Forbidden: You do not have access to add domains.');
      throw new Error('Failed to add organization domain');
    }
    return response.json();
  }

  /**
   * Remove a domain from organization
   */
  async removeOrganizationDomain(orgId: string, domain: string): Promise<string> {
    const response = await fetch(getApiUrl(ORG_DOMAIN_PATHS.REMOVE(orgId)), {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ domain }),
    });
    if (!response.ok) {
      if (response.status === 403) throw new Error('Forbidden: You do not have access to remove domains.');
      throw new Error('Failed to remove organization domain');
    }
    return response.json();
  }

  /**
   * List organization members (admin)
   */
  async listOrganizationMembers(orgId: string): Promise<any[]> {
    const response = await fetch(getApiUrl(ORG_MEMBER_PATHS.LIST(orgId)), {
      headers: this.getAuthHeaders(),
    });
    if (!response.ok) {
      if (response.status === 403) throw new Error('Forbidden: You do not have access to this organization.');
      throw new Error('Failed to fetch organization members');
    }
    return response.json();
  }

  /**
   * Add a member to organization (admin)
   */
  async addOrganizationMember(orgId: string, userEmail: string): Promise<any> {
    const response = await fetch(getApiUrl(ORG_MEMBER_PATHS.ADD(orgId)), {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ userEmail }),
    });
    if (!response.ok) {
      if (response.status === 403) throw new Error('Forbidden: You do not have access to add members.');
      throw new Error('Failed to add organization member');
    }
    return response.json();
  }

  /**
   * Remove a member from organization (admin)
   */
  async removeOrganizationMember(orgId: string, userId: string): Promise<any> {
    const response = await fetch(getApiUrl(ORG_MEMBER_PATHS.REMOVE(orgId, userId)), {
      method: 'DELETE',
      headers: this.getAuthHeaders(),
    });
    if (!response.ok) {
      if (response.status === 403) throw new Error('Forbidden: You do not have access to remove members.');
      throw new Error('Failed to remove organization member');
    }
    return response.json();
  }

  /**
   * Upload a document (with sharingType)
   */
  async uploadDocumentWithSharing(formData: FormData): Promise<any> {
    const token = localStorage.getItem('access_token');
    if (!token) throw new Error('No authentication token found');
    const response = await fetch(getApiUrl(DOC_UPLOAD_PATH), {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });
    if (!response.ok) {
      if (response.status === 403) throw new Error('Forbidden: You do not have permission to upload documents.');
      throw new Error('Failed to upload document');
    }
    return response.json();
  }

  /**
   * Add users/orgs to document access list (SECRET sharing)
   */
  async addDocumentAccess(docId: string, emails: string[], organization_ids: string[]): Promise<any> {
    const response = await fetch(getApiUrl(DOC_ACCESS_PATHS.ADD(docId)), {
      method: 'POST',
      headers: this.getAuthHeaders(),
      body: JSON.stringify({ emails, organization_ids }),
    });
    if (!response.ok) {
      if (response.status === 403) throw new Error('Forbidden: You do not have permission to share this document.');
      throw new Error('Failed to add document access');
    }
    return response.json();
  }

  /**
   * List document access entries (SECRET sharing)
   */
  async listDocumentAccess(docId: string): Promise<any[]> {
    const response = await fetch(getApiUrl(DOC_ACCESS_PATHS.LIST(docId)), {
      headers: this.getAuthHeaders(),
    });
    if (!response.ok) {
      if (response.status === 403) throw new Error('Forbidden: You do not have permission to view access list.');
      throw new Error('Failed to fetch document access list');
    }
    return response.json();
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