// API: Revoke access from a user for a document
// - DELETE: removes document_access record for user/document 

import { createSupabaseServerClientPagesRouter } from '../../../../lib/supabase/server';
import type { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';

const bodySchema = z.object({
  userIdToRemove: z.string().uuid('Invalid User ID format').optional(),
  emailToRemove: z.string().email('Invalid email format').optional(),
}).refine(data => data.userIdToRemove || data.emailToRemove, {
  message: "Either userIdToRemove or emailToRemove must be provided"
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  const supabase = createSupabaseServerClientPagesRouter(req, res);
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    return res.status(401).json({ error: userError?.message || 'Not authenticated' });
  }

  const { documentId } = req.query;
  if (!documentId || typeof documentId !== 'string') {
    return res.status(400).json({ error: 'Invalid document ID' });
  }

  const parseResult = bodySchema.safeParse(req.body);
  if (!parseResult.success) {
    return res.status(400).json({ error: 'Invalid request body', details: parseResult.error.flatten() });
  }
  const { userIdToRemove, emailToRemove } = parseResult.data;

  // Check if user is owner or admin
  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select('creator_id, org_id')
    .eq('id', documentId)
    .single();
  if (docError || !doc) {
    return res.status(404).json({ error: 'Document not found' });
  }
  const { creator_id, org_id } = doc;
  const { data: userData, error: userDataError } = await supabase
    .from('users')
    .select('role, org_id')
    .eq('id', user.id)
    .single();
  if (userDataError || !userData) {
    return res.status(403).json({ error: 'User not found' });
  }
  if (user.id !== creator_id && !(userData.role === 'admin' && userData.org_id === org_id)) {
    return res.status(403).json({ error: 'Forbidden: Only the document owner or admin can remove access.' });
  }

  // Prevent removing self if owner
  if (userIdToRemove === creator_id) {
    return res.status(400).json({ error: 'Cannot remove the document owner from access list.' });
  }

  // Delete access based on either user_id or email
  const { error: deleteError } = await supabase
    .from('document_access')
    .delete()
    .eq('document_id', documentId)
    .or(userIdToRemove ? `user_id.eq.${userIdToRemove}` : `shared_email.eq.${emailToRemove}`);

  if (deleteError) {
    return res.status(500).json({ error: 'Failed to remove access', details: deleteError.message });
  }
  return res.status(200).json({ message: 'Access removed successfully.' });
} 