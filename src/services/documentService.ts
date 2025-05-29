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
} 