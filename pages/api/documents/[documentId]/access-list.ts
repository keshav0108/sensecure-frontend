import { createSupabaseServerClientPagesRouter } from '../../../../lib/supabase/server';
import type { NextApiRequest, NextApiResponse } from 'next';

interface DatabaseUser {
  email: string;
  id: string;
}

interface DocumentAccessRow {
  user_id: string | null;
  shared_email: string | null;
  encrypted_password: string;
  expires_at: string | null;
  users: DatabaseUser | null;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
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
    return res.status(403).json({ error: 'Forbidden: Only the document owner or admin can view the access list.' });
  }

  // Fetch access list
  const { data: accessData, error: accessError } = await supabase
    .from('document_access')
    .select(`
      user_id,
      shared_email,
      encrypted_password,
      expires_at,
      users (
        email,
        id
      )
    `)
    .eq('document_id', documentId)
    .returns<DocumentAccessRow[]>();

  if (accessError) {
    console.error('Error fetching access list:', accessError);
    return res.status(500).json({ error: 'Failed to fetch access list' });
  }

  // Transform the data
  const accessList = accessData?.map((row) => ({
    user_id: row.user_id,
    user_email: row.users?.email || null,
    shared_email: row.shared_email,
    encrypted_password: row.encrypted_password,
    expires_at: row.expires_at,
  })) || [];

  return res.status(200).json({ accessList });
} 