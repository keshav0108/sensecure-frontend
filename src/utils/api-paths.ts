/**
 * API path constants for ShareSafe application
 * All API endpoints are organized by feature/domain
 */

// Authentication related endpoints
export const AUTH_PATHS = {
  REQUEST_OTP: '/auth/otp/request',
  VERIFY_OTP: '/auth/otp/verify',
} as const;

// User related endpoints
export const USER_PATHS = {
  GET_BY_EMAIL: '/api/users/get-by-email',
  ONBOARD: '/api/users/onboard',
} as const;

// Document related endpoints
export const DOCUMENT_PATHS = {
  LIST: '/v1/docs',
  LIST_DELETED: '/v1/docs/deleted',
  UPLOAD: '/api/documents/upload',
  MY_DOCS: '/api/my-docs',
  SHARED_WITH_ME: '/api/documents/shared-with-me',
  DECRYPT: '/api/documents/decrypt',
  ENCRYPT: '/api/encrypt',
  
  // Dynamic paths that require document ID
  VIEW: (documentId: string) => `/v1/docs/${documentId}`,
  DELETE: (documentId: string) => `/v1/docs/${documentId}`,
  ACCESS_LOG: (documentId: string) => `/v1/docs/${documentId}/access-log`,
  ACCESS_LIST: (documentId: string) => `/v1/docs/${documentId}/access-list`,
  ASSIGN: (documentId: string) => `/v1/docs/${documentId}/assign`,
  UNASSIGN: (documentId: string) => `/v1/docs/${documentId}/unassign`,
  STORE_BLOB: (documentId: string) => `/v1/docs/${documentId}/store-blob`,
  DOWNLOAD_WATERMARKED: (documentId: string) => `/v1/docs/${documentId}/download-watermarked-decrypted`,
  SET_EXPIRATION: (documentId: string) => `/v1/docs/${documentId}/expiration`,
  VIEW_WATERMARKED: (documentId: string) => `/v1/docs/${documentId}/view-watermarked-pdf`,
  SHARE_LINK: (documentId: string) => `/v1/docs/${documentId}/share-link`,
} as const;

// Document Access Request related endpoints
export const ACCESS_REQUEST_PATHS = {
  CREATE: '/document-access-requests/request',
  LIST_PENDING: '/document-access-requests/pending',
  PROCESS: '/document-access-requests/process',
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

// Organization related endpoints
export const ORGANIZATION_PATHS = {
  MY_ORGANIZATION: '/organizations/admin/my-organization',
  ADD_USER: '/organizations/users',
  DELETE_USER: (orgId: string, userId: string) => `/organizations/${orgId}/users/${userId}`,
  MY_MEMBERSHIPS: '/organizations/my-memberships',
} as const;

// --- New/Updated API paths for New Workflow ---

// Organization Domain Management
export const ORG_DOMAIN_PATHS = {
  LIST: (orgId: string) => `/organizations/${orgId}/domains`,
  ADD: (orgId: string) => `/organizations/${orgId}/domains`, // POST
  REMOVE: (orgId: string) => `/organizations/${orgId}/domains`, // DELETE
} as const;

// Organization Member Management (Admin)
export const ORG_MEMBER_PATHS = {
  LIST: (orgId: string) => `/admin/organizations/${orgId}/members`,
  ADD: (orgId: string) => `/admin/organizations/${orgId}/members`, // POST
  REMOVE: (orgId: string, userId: string) => `/admin/organizations/${orgId}/members/${userId}`, // DELETE
} as const;

// Document Upload (with sharingType)
export const DOC_UPLOAD_PATH = '/v1/docs';

// Secret Sharing (Access List)
export const DOC_ACCESS_PATHS = {
  ADD: (docId: string) => `/v1/docs/${docId}/access`, // POST
  LIST: (docId: string) => `/v1/docs/${docId}/access`, // GET
} as const;

// Helper function to get base URL
export const getBaseUrl = () =>  'https://sensecure.ai/api';
// export const getBaseUrl = () =>  'http://localhost:3001';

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