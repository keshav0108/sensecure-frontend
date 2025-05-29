import { createSupabaseServerClientPagesRouter } from '../../../../lib/supabase/server';
import type { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';

const bodySchema = z.object({
  expiresAt: z.string().datetime({ message: 'Invalid expiration datetime format' }).nullable(),
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'PATCH') {
    res.setHeader('Allow', ['PATCH']);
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
  const { expiresAt } = parseResult.data;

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
    return res.status(403).json({ error: 'Forbidden: Only the document owner or admin can update expiration.' });
  }

  // Update expiration
  const { error: updateError } = await supabase
    .from('documents')
    .update({ expires_at: expiresAt })
    .eq('id', documentId);
  if (updateError) {
    return res.status(500).json({ error: 'Failed to update expiration', details: updateError.message });
  }
  return res.status(200).json({ message: 'Expiration updated successfully.' });
} 