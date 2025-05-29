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