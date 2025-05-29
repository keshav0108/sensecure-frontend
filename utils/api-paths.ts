/**
 * API path constants for ShareSafe application
 * All API endpoints are organized by feature/domain
 */

// Authentication related endpoints
export const AUTH_PATHS = {
  REQUEST_OTP: '/api/auth/request-otp',
  VERIFY_OTP: '/api/auth/verify-otp',
} as const;

// User related endpoints
export const USER_PATHS = {
  GET_BY_EMAIL: '/api/users/get-by-email',
  ONBOARD: '/api/users/onboard',
} as const;

// Document related endpoints
export const DOCUMENT_PATHS = {
  LIST: '/api/documents',
  UPLOAD: '/api/documents/upload',
  MY_DOCS: '/api/my-docs',
  SHARED_WITH_ME: '/api/documents/shared-with-me',
  DECRYPT: '/api/documents/decrypt',
  ENCRYPT: '/api/encrypt',
  
  // Dynamic paths that require document ID
  VIEW: (documentId: string) => `/api/documents/${documentId}/view`,
  ACCESS_LOG: (documentId: string) => `/api/documents/${documentId}/access-log`,
  ACCESS_LIST: (documentId: string) => `/api/documents/${documentId}/access-list`,
  ASSIGN: (documentId: string) => `/api/documents/${documentId}/assign`,
  UNASSIGN: (documentId: string) => `/api/documents/${documentId}/unassign`,
  STORE_BLOB: (documentId: string) => `/api/documents/${documentId}/store-blob`,
  DOWNLOAD_WATERMARKED: (documentId: string) => `/api/documents/${documentId}/download-watermarked-decrypted`,
  SET_EXPIRATION: (documentId: string) => `/api/documents/${documentId}/expiration`,
} as const;

// File conversion related endpoints
export const CONVERSION_PATHS = {
  CONVERT_TO_PDF: '/api/convert-to-pdf',
  HTML: (id: string) => `/api/html/${id}`,
} as const;

// Admin related endpoints
export const ADMIN_PATHS = {
  LOGS: '/api/admin/logs',
} as const;

// Helper function to get base URL
export const getBaseUrl = () => process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

// Helper function to get full URL for any API endpoint
export const getFullUrl = (path: string) => `${getBaseUrl()}${path}`;

/**
 * Example usage:
 * 
 * import { API_PATHS, getDocumentUrls } from 'utils/api-paths';
 * 
 * // For general endpoints
 * fetch(API_PATHS.DOCUMENTS.LIST)
 * 
 * // For document-specific endpoints
 * const documentId = '123';
 * const urls = getDocumentUrls(documentId);
 * fetch(urls.accessLog)
 */ 