import { createSupabaseServerClientPagesRouter } from '../../../../lib/supabase/server';
import type { NextApiRequest, NextApiResponse } from 'next';

// Disable Next.js default body parser
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '50mb'
    },
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // CORS headers for all requests
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    console.error(`[store-blob] Invalid method:`, req.method, { url: req.url, headers: req.headers });
    res.setHeader('Allow', ['POST', 'OPTIONS']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  const { documentId } = req.query;
  const { encryptedBlob } = req.body || {};
  if (!documentId || !encryptedBlob) {
    console.error(`[store-blob] Missing documentId or encryptedBlob`, { documentId, encryptedBlob, body: req.body });
    return res.status(400).json({ error: 'Missing documentId or encryptedBlob' });
  }

  try {
    const supabase = createSupabaseServerClientPagesRouter(req, res);
    // Check if document exists
    const { data: doc, error: docError } = await supabase
      .from('documents')
      .select('id')
      .eq('id', documentId)
      .single();
    if (docError || !doc) {
      console.error(`[store-blob] Document not found`, { documentId, docError, doc });
      return res.status(404).json({ error: 'Document not found', details: docError?.message, supabaseError: docError });
    }

    // Update encrypted_blob
    const { error: updateError } = await supabase
      .from('documents')
      .update({ encrypted_blob: encryptedBlob })
      .eq('id', documentId);
    if (updateError) {
      console.error(`[store-blob] Failed to store blob`, { documentId, updateError, encryptedBlobLength: encryptedBlob?.length });
      return res.status(500).json({ error: 'Failed to store blob', details: updateError.message, supabaseError: updateError });
    }

    return res.status(200).json({ message: 'Blob stored successfully' });
  } catch (err) {
    console.error(`[store-blob] Unexpected error`, {
      documentId,
      encryptedBlobLength: encryptedBlob?.length,
      error: err instanceof Error ? err.message : err,
      stack: err instanceof Error ? err.stack : undefined,
      body: req.body,
    });
    return res.status(500).json({ error: 'Internal server error', details: err instanceof Error ? err.message : String(err) });
  }
} 