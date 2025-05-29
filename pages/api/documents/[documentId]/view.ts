import { createSupabaseServerClientPagesRouter } from '../../../../lib/supabase/server';
import type { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';
import { type SupabaseClient } from '@supabase/supabase-js';

// Zod schema for query parameters to validate documentId format
const queryParamsSchema = z.object({
    documentId: z.string().uuid('Invalid Document ID format'),
});

const getIpAddress = (req: NextApiRequest): string | undefined => {
  const ff = req.headers['x-forwarded-for'];
  if (Array.isArray(ff)) {
    return ff[0]?.split(',')[0]?.trim();
  }
  if (typeof ff === 'string') {
    return ff.split(',')[0]?.trim();
  }
  // req.connection is deprecated, req.socket is preferred for Node http server.
  return req.socket?.remoteAddress;
};

async function logAccessAttempt(
  supabase: SupabaseClient,
  documentId: string,
  userId: string | undefined, // User might not be defined if auth fails early, though not in this specific flow
  ipAddress: string | undefined,
  userAgent: string | undefined,
  success: boolean,
  reason?: string
) {
  try {
    const { error } = await supabase.from('access_logs').insert({
      document_id: documentId,
      user_id: userId,
      ip_address: ipAddress,
      user_agent: userAgent,
      success: success,
      reason: reason,
      // timestamp is handled by DB default
    });
    if (error) {
      console.error('Failed to log access attempt:', error.message);
    }
  } catch (e: unknown) {
    console.error('Exception during access logging:', (e instanceof Error ? e.message : String(e)));
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  const supabase = createSupabaseServerClientPagesRouter(req, res);
  // const { data: { session } } = await supabase.auth.getSession();
  const { data: { user: requestingUser }, error: userError } = await supabase.auth.getUser();

  const ipAddress = getIpAddress(req);
  const userAgent = req.headers['user-agent'];

  // Validate documentId from query early, so we have it for logging, even if auth fails.
  const queryParseResult = queryParamsSchema.safeParse(req.query);
  let documentIdForLogging: string | undefined = undefined;
  if (queryParseResult.success) {
    documentIdForLogging = queryParseResult.data.documentId;
  } else {
    // If documentId is invalid, we might not have a specific document to log against,
    // but we can still log a generic bad request attempt.
    // For now, we'll log if documentId is parsable.
    // This specific logAccessAttempt call won't happen here since we return early.
  }

  if (userError || !requestingUser) {
    if (documentIdForLogging) {
        await logAccessAttempt(supabase, documentIdForLogging, undefined, ipAddress, userAgent, false, userError ? `AUTH_ERROR: ${userError.message}` : 'AUTH_FAILED_NO_USER');
    }
    // Log the specific error message if available
    const errorMessage = userError ? userError.message : 'Not authenticated';
    return res.status(401).json({ error: errorMessage });
  }

  // Re-validate documentId from query (or use already parsed one)
  if (!queryParseResult.success) {
    // No specific document_id, so logging against a specific doc is hard.
    // However, an audit log for a bad request might be desired at a system level.
    // For now, the PRD ties logs to document_id.
    return res.status(400).json({ error: 'Invalid document ID in URL', details: queryParseResult.error.flatten() });
  }
  const { documentId } = queryParseResult.data; // Now we are sure documentId is valid

  try {
    // 1. Fetch Document Access Record for the requesting user
    const { data: accessRecord, error: accessError } = await supabase
      .from('document_access')
      .select('id, encrypted_password, view_count, expires_at')
      .eq('document_id', documentId)
      .or(`user_id.eq.${requestingUser.id},shared_email.eq.${requestingUser.email}`)
      .single();

    if (accessError || !accessRecord) {
      const reason = accessError?.code === 'PGRST116' ? 'ACCESS_DENIED_NO_RECORD' : 'DB_ERROR_FETCH_ACCESS_RECORD';
      await logAccessAttempt(supabase, documentId, requestingUser.id, ipAddress, userAgent, false, reason);
      if (accessError?.code === 'PGRST116') {
        return res.status(403).json({ error: 'Access Denied: You do not have permission to view this document or it does not exist.' });
      }
      console.error(`Error fetching access record for doc ${documentId}, user ${requestingUser.id}:`, accessError?.message);
      return res.status(500).json({ error: 'Could not verify document access.' });
    }
    
    const userSpecificEncryptedAesPassword = accessRecord.encrypted_password; // Renamed variable for consistency

    // Per-user expiration check
    if (accessRecord.expires_at && new Date(accessRecord.expires_at) < new Date()) {
        await logAccessAttempt(supabase, documentId, requestingUser.id, ipAddress, userAgent, false, 'ACCESS_DENIED_USER_EXPIRED');
        return res.status(403).json({ error: 'Access Denied: Your access to this document has expired.' });
    }

    // 2. Fetch Document Details (encrypted_blob, html_template, and access control fields)
    const { data: document, error: docError } = await supabase
      .from('documents')
      // Select name (original filename) and type (MIME type) as well
      // Also fetch creator_id and org_id for client-side permissions checks (e.g., showing Share button)
      .select('id, name, type, encrypted_blob, html_template, expires_at, max_views, creator_id, org_id')
      .eq('id', documentId)
      .single();

    if (docError || !document) {
        const reason = docError?.code === 'PGRST116' ? 'DOCUMENT_NOT_FOUND' : 'DB_ERROR_FETCH_DOCUMENT';
        // We have user.id here, so we can log it.
        await logAccessAttempt(supabase, documentId, requestingUser.id, ipAddress, userAgent, false, reason);
        if (docError?.code === 'PGRST116') {
            return res.status(404).json({ error: 'Document not found.' });
        }
        console.error(`Error fetching document ${documentId}:`, docError?.message);
        return res.status(500).json({ error: 'Could not retrieve document details.' });
    }

    const { encrypted_blob, html_template, expires_at, max_views, name: documentName, type: documentMimeType, creator_id: creatorId, org_id: documentOrgId } = document;

    // 3. Check Access Conditions (Expiry and View Limits)
    if (expires_at && new Date(expires_at) < new Date()) {
        await logAccessAttempt(supabase, documentId, requestingUser.id, ipAddress, userAgent, false, 'ACCESS_DENIED_EXPIRED');
        return res.status(403).json({ error: 'Access Denied: This document has expired.' });
    }

    const currentViewCount = typeof accessRecord.view_count === 'number' ? accessRecord.view_count : 0;
    if (max_views !== null && currentViewCount >= max_views) {
        await logAccessAttempt(supabase, documentId, requestingUser.id, ipAddress, userAgent, false, 'ACCESS_DENIED_MAX_VIEWS');
        return res.status(403).json({ error: 'Access Denied: Maximum view limit for this document has been reached.' });
    }

    if (!encrypted_blob) {
        console.error(`Document ${documentId} is missing its encrypted_blob.`);
        await logAccessAttempt(supabase, documentId, requestingUser.id, ipAddress, userAgent, false, 'INTERNAL_ERROR_MISSING_BLOB');
        return res.status(500).json({ error: 'Document data is incomplete. Cannot display.' });
    }
    if (!userSpecificEncryptedAesPassword) { // Check the renamed variable
        console.error(`User ${requestingUser.id} is missing their encrypted_password for document ${documentId}.`);
        await logAccessAttempt(supabase, documentId, requestingUser.id, ipAddress, userAgent, false, 'INTERNAL_ERROR_MISSING_USER_KEY');
        return res.status(500).json({ error: 'User-specific document key is missing. Cannot display.' });
    }

    // 4. All checks passed. Increment view count and update last_accessed_at, then log success.
    const { error: updateError } = await supabase
      .from('document_access')
      .update({ 
        view_count: currentViewCount + 1,
        last_accessed_at: new Date().toISOString() 
      })
      .eq('id', accessRecord.id); // use the primary key of document_access for the update

    if (updateError) {
        console.error(`Failed to update view count for doc ${documentId}, user ${requestingUser.id}:`, updateError.message);
        // Log the access attempt as successful because all checks passed and user will get the data.
        // The failure to update view_count is an internal issue.
        await logAccessAttempt(supabase, documentId, requestingUser.id, ipAddress, userAgent, true, 'ACCESS_GRANTED_VIEW_COUNT_UPDATE_FAILED');
    } else {
        await logAccessAttempt(supabase, documentId, requestingUser.id, ipAddress, userAgent, true, 'ACCESS_GRANTED');
    }
    
    // 5. Return encrypted data and template info
    return res.status(200).json({
      encryptedDocumentBlob: encrypted_blob,
      userSpecificEncryptedAesPassword: userSpecificEncryptedAesPassword, // This name is used by client, keep it for now
      htmlTemplateName: html_template || 'default_v1',
      documentName: documentName,
      documentMimeType: documentMimeType,
      creatorId: creatorId, // Add creatorId to the response
      documentOrgId: documentOrgId, // Add documentOrgId to the response
    });

  } catch (error: unknown) {
    // Log unexpected errors if documentId is available
    const finalDocumentId = documentIdForLogging || (queryParseResult.success ? queryParseResult.data.documentId : 'UNKNOWN_DOCUMENT');
    await logAccessAttempt(supabase, finalDocumentId, requestingUser?.id, ipAddress, userAgent, false, `UNEXPECTED_ERROR: ${(error instanceof Error ? error.message : String(error))}`);
    
    console.error('Unexpected error in document view handler:', (error instanceof Error ? error.message : String(error)));
    if (error instanceof z.ZodError) { 
        return res.status(400).json({ error: 'Invalid input', details: error.flatten() });
    }
    return res.status(500).json({ error: 'Internal server error', details: (error instanceof Error ? error.message : String(error)) });
  }
} 