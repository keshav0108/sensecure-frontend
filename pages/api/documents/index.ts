import type { NextApiRequest, NextApiResponse } from 'next';
import { createSupabaseServerClientPagesRouter } from '../../../lib/supabase/server';

// Define types for the joined row and mapped document
interface DocumentRow {
  id: string;
  name: string;
  type: string;
  expires_at?: string | null;
}

interface AccessRow {
  document_id: string;
  encrypted_password: string;
  view_count: number;
  last_accessed_at: string | null;
  documents: DocumentRow | null;
}

interface MappedDocument {
  id: string;
  name: string;
  type: string;
  status: 'encrypted' | 'expired';
  expires: string | null | undefined;
  lastAccess: string | null;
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

  // Join document_access and documents for this user
  const { data, error } = await supabase
    .from('document_access')
    .select(`
      document_id,
      encrypted_password,
      view_count,
      last_accessed_at,
      documents:documents(id, name, type, expires_at)
    `)
    .eq('user_id', user.id)
    .order('last_accessed_at', { ascending: false });

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  // Map to frontend format
  const now = new Date();
  const docs = (data || []).map((row: unknown): MappedDocument | null => {
    if (typeof row !== 'object' || row === null) return null;
    const r = row as AccessRow & { documents?: DocumentRow | DocumentRow[] | null };
    let doc = r.documents;
    if (Array.isArray(doc)) {
      doc = doc[0];
    }
    if (!doc || !doc.id) return null;
    let status: 'encrypted' | 'expired' = 'encrypted';
    if (doc.expires_at && new Date(doc.expires_at) < now) status = 'expired';
    return {
      id: doc.id,
      name: doc.name,
      type: doc.type,
      status,
      expires: doc.expires_at,
      lastAccess: r.last_accessed_at,
    };
  }).filter((d): d is MappedDocument => !!d);

  return res.status(200).json({ documents: docs });
} 