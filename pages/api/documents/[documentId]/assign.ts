import { createSupabaseServerClientPagesRouter } from '../../../../lib/supabase/server';
import type { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';

const assignAccessBodySchema = z.object({
  emailToAssign: z.string().email('Invalid email format'),
  expiresAt: z.string().datetime({ message: 'Invalid expiration datetime format' }).optional(),
});

// Zod schema for query parameters if you want to validate documentId format
const queryParamsSchema = z.object({
    documentId: z.string().uuid('Invalid Document ID format'),
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  const supabase = createSupabaseServerClientPagesRouter(req, res);
  const { data: { user: adminUser }, error: userError } = await supabase.auth.getUser();

  if (userError || !adminUser) {
    return res.status(401).json({ error: userError?.message || 'Not authenticated' });
  }

  // Validate documentId from query
  const queryParseResult = queryParamsSchema.safeParse(req.query);
  if (!queryParseResult.success) {
    return res.status(400).json({ error: 'Invalid document ID in URL', details: queryParseResult.error.flatten() });
  }
  const { documentId } = queryParseResult.data;

  // Validate request body
  const bodyParseResult = assignAccessBodySchema.safeParse(req.body);
  if (!bodyParseResult.success) {
    return res.status(400).json({ error: 'Invalid request body', details: bodyParseResult.error.flatten() });
  }
  const { emailToAssign, expiresAt } = bodyParseResult.data;

  if (adminUser.email === emailToAssign) {
    return res.status(400).json({ error: 'Cannot assign document access to yourself using this endpoint.' });
  }

  try {
    // 1. Fetch Admin's details (org_id, role)
    const { data: adminData, error: adminError } = await supabase
      .from('users')
      .select('org_id, role')
      .eq('id', adminUser.id)
      .single();

    if (adminError || !adminData) {
      console.error('Error fetching admin user data:', adminError);
      return res.status(500).json({ error: 'Could not retrieve admin user details.' });
    }

    const adminOrgId = adminData.org_id;

    // 2. Fetch Document details
    const { data: document, error: docError } = await supabase
      .from('documents')
      .select('id, org_id, raw_document_aes_key_base64, creator_id')
      .eq('id', documentId)
      .single();

    if (docError) {
      console.error(`Error fetching document ${documentId}:`, docError);
      return res.status(500).json({ error: 'Could not retrieve document details.' });
    }
    if (!document) {
      return res.status(404).json({ error: `Document with ID ${documentId} not found.` });
    }

    // Authorization: Check if document belongs to the admin's organization
    if (document.org_id !== adminOrgId) {
      return res.status(403).json({ error: 'Forbidden: Document does not belong to your organization.' });
    }

    // Refined Authorization: User must be document creator OR an admin to assign access
    if (document.creator_id !== adminUser.id && adminData.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: You do not have permission to assign access to this document.' });
    }

    if (!document.raw_document_aes_key_base64) {
      return res.status(500).json({ error: 'Document is missing its AES password. Cannot assign access.'});
    }

    // 3. Check if the email belongs to an existing user
    const { data: existingUser } = await supabase
      .from('users')
      .select('id, org_id')
      .eq('email', emailToAssign)
      .maybeSingle();

    // 4. Check for existing access
    const accessQuery = supabase
      .from('document_access')
      .select('id')
      .eq('document_id', documentId);

    const { data: existingAccess, error: checkAccessError } = await (
      existingUser?.id
        ? accessQuery.or(`user_id.eq.${existingUser.id},shared_email.eq.${emailToAssign}`)
        : accessQuery.eq('shared_email', emailToAssign)
    );

    if (checkAccessError) {
      console.error('Error checking existing document access:', checkAccessError);
      return res.status(500).json({ error: 'Failed to verify existing access.' });
    }

    if (existingAccess && existingAccess.length > 0) {
      return res.status(409).json({ error: 'Access for this document has already been assigned to this email.' });
    }

    // 5. Insert new access record
    const accessData = existingUser 
      ? {
          document_id: documentId,
          user_id: existingUser.id,
          encrypted_password: "SERVER_DECRYPT_ACCESS",
          expires_at: expiresAt ?? null,
        }
      : {
          document_id: documentId,
          shared_email: emailToAssign,
          encrypted_password: "SERVER_DECRYPT_ACCESS",
          expires_at: expiresAt ?? null,
        };

    const { error: insertAccessError } = await supabase
      .from('document_access')
      .insert(accessData);

    if (insertAccessError) {
      console.error('Error inserting into document_access:', insertAccessError);
      return res.status(500).json({ error: 'Could not assign document access.', details: insertAccessError.message });
    }

    return res.status(201).json({ 
      message: 'Document access assigned successfully.',
      userType: existingUser ? 'registered' : 'unregistered'
    });

  } catch (error: unknown) {
    console.error('Unexpected error in assign access handler:', error);
    if (error instanceof z.ZodError) { 
      return res.status(400).json({ error: 'Invalid input', details: error.flatten() });
    }
    return res.status(500).json({ error: 'Internal server error', details: (error instanceof Error ? error.message : String(error)) });
  }
} 