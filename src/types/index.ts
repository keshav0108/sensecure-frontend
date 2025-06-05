export interface Document {
  expires_at: string;
  id: string;
  name: string;
  type: string;
  size: number;
  created_at: string;
  updated_at: string;
  owner_id: string;
  encrypted_data?: string;
  shared_with?: string[];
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
  user_id: string;
  user_email: string;
  document_id: string;
  access_level: string;
  expires_at?: string;
  shared_access_id: string;
  shared_at?: string;
  shared_by_user_id: string;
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