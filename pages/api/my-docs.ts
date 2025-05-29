// API: Returns documents where owner_id = current user
// - GET: returns list of docs uploaded by the user 

import { NextApiRequest, NextApiResponse } from 'next';
import { createSupabaseServerClientPagesRouter } from '../../lib/supabase/server';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  const supabase = createSupabaseServerClientPagesRouter(req, res);
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const { data: documents, error } = await supabase
    .from('documents')
    .select('id, name, type, created_at, expires_at')
    .eq('creator_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  return res.status(200).json({ documents });
} 