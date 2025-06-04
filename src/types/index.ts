export interface Document {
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
  shared_email: string;
  access_level: string;
  encrypted_password: string;
  expiration_date?: string;
  expires_at?: string;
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