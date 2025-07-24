export interface Document {
  id: string;
  name: string;
  type: string;
  size?: number;
  created_at: string;
  updated_at: string;
  owner_id: string;
  expires_at?: string;
  encrypted_data?: string;
  shared_with?: string[];
  // New fields for updated workflow
  sharingType: 'PUBLIC' | 'INTERNAL' | 'SECRET';
  accessList?: DocumentAccessEntry[]; // For SECRET sharing
  originalMimetype?: string;
  htmlTemplate?: string | null;
  maxViews?: number | null;
  currentViews?: number;
  s3Link?: string | null;
}

export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface ShareDetails {
  document_id: string;
  shared_with: string;
  permissions: 'read' | 'write';
  expires_at?: string;
}

export interface EncryptedData {
  iv: string;
  data: string;
}

export interface DocumentAccessEntry {
  sharedAccessId: string;
  documentId: string;
  userId?: string;
  email?: string;
  organizationId?: string;
  accessLevel: 'view' | 'edit';
  expiresAt?: string | null;
  sharedAt?: string;
  sharedByUserId: string;
}

export interface DocumentAccessLog {
  id: string;
  document_id: string;
  user_id: string;
  user_email: string;
  ip_address: string;
  user_agent: string;
  action: string;
  timestamp: string;
  success: boolean;
  reason?: string;
}

export interface DocumentAccessRequest {
  id: string;
  documentId: string;
  requesterId: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedAt: string;
  document: Document;
  requester: {
    id: string;
    email: string;
    name: string;
  };
}

export interface CreateAccessRequestPayload {
  documentId: string;
}

export interface ProcessAccessRequestPayload {
  requestId: string;
  approve: boolean;
} 