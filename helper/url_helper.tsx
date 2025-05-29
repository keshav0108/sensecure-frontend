import { AUTH_PATHS, DOCUMENT_PATHS, getFullUrl } from '../src/utils/api-paths';

/**
 * Example usage of API endpoints
 */
const exampleUsage = async (documentId: string) => {
  // For static paths
  await fetch(AUTH_PATHS.REQUEST_OTP, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    }
  });

  // For dynamic paths
  await fetch(DOCUMENT_PATHS.ACCESS_LOG(documentId), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json'
    }
  });

  // For full URLs
  const fullUrl = getFullUrl(DOCUMENT_PATHS.UPLOAD);
  return fullUrl;
};

export default exampleUsage;
