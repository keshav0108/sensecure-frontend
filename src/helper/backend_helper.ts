import { AUTH_PATHS, USER_PATHS, DOCUMENT_PATHS, CONVERSION_PATHS, ADMIN_PATHS, getFullUrl } from '../utils/api-paths';

// Types for request/response data
export interface OtpRequest {
  email: string;
}

export interface OtpVerifyRequest {
  email: string;
  otp: string;
}

export interface SupabaseSession {
  access_token: string;
  refresh_token: string;
}

export interface OtpVerifyResponse {
  token: string;
  session: SupabaseSession;
}

export interface UserResponse {
  id: string;
  email: string;
  name: string | null;
  organization_id: string | null;
}

export interface DocumentMetadata {
  id: string;
  name: string;
  size: number;
  type: string;
  created_at: string;
  owner_id: string;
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


// Authentication helpers
export const authHelpers = {
  requestOtp: async (email: string): Promise<{ success: boolean }> => {
    console.log('Requesting OTP for email:', email); // Debug log
    console.log('Using endpoint:', AUTH_PATHS.REQUEST_OTP); // Debug log
    
    const response = await fetch(getFullUrl(AUTH_PATHS.REQUEST_OTP), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to send OTP');
    }

    const data = await response.json();
    return { success: true, ...data };
  },

  verifyOtp: async (email: string, otp: string): Promise<{ accessToken: string; user: any }> => {
    console.log('Verifying OTP for email:', email); // Debug log
    console.log('Using endpoint:', AUTH_PATHS.VERIFY_OTP); // Debug log
    
    const response = await fetch(getFullUrl(AUTH_PATHS.VERIFY_OTP), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, otp }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to verify OTP');
    }

    const data = await response.json();
    if (!data.accessToken || !data.user) {
      throw new Error('Invalid response from server');
    }

    return {
      accessToken: data.accessToken,
      user: data.user
    };
  },
};

// User helpers
export const userHelpers = {
  getUserByEmail: async (email: string): Promise<UserResponse | null> => {
    const response = await fetch(`${USER_PATHS.GET_BY_EMAIL}?email=${encodeURIComponent(email)}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    return response.json();
  },

  onboardUser: async (userData: { name: string; organization_id?: string }): Promise<UserResponse> => {
    const response = await fetch(USER_PATHS.ONBOARD, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData),
    });
    return response.json();
  },
};

// Document helpers
export const documentHelpers = {
  listDocuments: async (): Promise<DocumentMetadata[]> => {
    const response = await fetch(DOCUMENT_PATHS.LIST, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    const data = await response.json();
    return data.documents || [];
  },

  getMyDocuments: async (): Promise<DocumentMetadata[]> => {
    const response = await fetch(DOCUMENT_PATHS.MY_DOCS, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    const data = await response.json();
    return data.documents || [];
  },

  fetchDocuments: async (): Promise<DocumentMetadata[]> => {
    const response = await fetch(DOCUMENT_PATHS.MY_DOCS, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    const data = await response.json();
    return data.documents || [];
  },

  getSharedDocuments: async (): Promise<DocumentMetadata[]> => {
    const response = await fetch(DOCUMENT_PATHS.SHARED_WITH_ME, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    const data = await response.json();
    return data.documents || [];
  },

  uploadDocument: async (file: File, encryptionKey: string): Promise<DocumentMetadata> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('encryptionKey', encryptionKey);

    const response = await fetch(DOCUMENT_PATHS.UPLOAD, {
      method: 'POST',
      body: formData,
    });
    return response.json();
  },

  viewDocument: async (documentId: string): Promise<Blob> => {
    const response = await fetch(DOCUMENT_PATHS.VIEW(documentId), {
      method: 'GET',
    });
    return response.blob();
  },

  getAccessLog: async (documentId: string): Promise<DocumentAccessLog[]> => {
    const response = await fetch(DOCUMENT_PATHS.ACCESS_LOG(documentId), {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    return response.json();
  },

  getAccessList: async (documentId: string): Promise<DocumentAccessEntry[]> => {
    const response = await fetch(DOCUMENT_PATHS.ACCESS_LIST(documentId), {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    const data = await response.json();
    return data.accessList || [];
  },

  assignAccess: async (documentId: string, userId: string, accessLevel: string, expirationDate?: string): Promise<void> => {
    await fetch(DOCUMENT_PATHS.ASSIGN(documentId), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, accessLevel, expirationDate }),
    });
  },

  unassignAccess: async (documentId: string, userId: string): Promise<void> => {
    await fetch(DOCUMENT_PATHS.UNASSIGN(documentId), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
  },

  storeEncryptedBlob: async (documentId: string, encryptedBlob: Blob): Promise<void> => {
    const response = await fetch(DOCUMENT_PATHS.STORE_BLOB(documentId), {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: encryptedBlob,
    });
    if (!response.ok) throw new Error('Failed to store encrypted blob');
  },

  downloadWatermarked: async (documentId: string): Promise<Blob> => {
    const response = await fetch(DOCUMENT_PATHS.DOWNLOAD_WATERMARKED(documentId), {
      method: 'GET',
    });
    return response.blob();
  },

  setExpiration: async (documentId: string, expirationDate: string): Promise<void> => {
    await fetch(DOCUMENT_PATHS.SET_EXPIRATION(documentId), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ expirationDate }),
    });
  },

  decryptDocument: async (encryptedData: Blob, key: string): Promise<Blob> => {
    const formData = new FormData();
    formData.append('encryptedData', encryptedData);
    formData.append('key', key);

    const response = await fetch(DOCUMENT_PATHS.DECRYPT, {
      method: 'POST',
      body: formData,
    });
    return response.blob();
  },
};

// File conversion helpers
export const conversionHelpers = {
  convertToPdf: async (file: File): Promise<Blob> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(CONVERSION_PATHS.CONVERT_TO_PDF, {
      method: 'POST',
      body: formData,
    });
    return response.blob();
  },

  getHtml: async (id: string): Promise<string> => {
    const response = await fetch(CONVERSION_PATHS.HTML(id), {
      method: 'GET',
      headers: { 'Content-Type': 'text/html' },
    });
    return response.text();
  },
};

// Admin helpers
export const adminHelpers = {
  getLogs: async (): Promise<any[]> => {
    const response = await fetch(ADMIN_PATHS.LOGS, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    return response.json();
  },
};

// Error handling wrapper
export const withErrorHandling = async <T>(promise: Promise<T>): Promise<T> => {
  try {
    return await promise;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
};

// Usage example:
// const document = await withErrorHandling(documentHelpers.viewDocument('123')); 