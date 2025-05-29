import { createSupabaseServerClientPagesRouter } from '../../../lib/supabase/server';
import type { NextApiRequest, NextApiResponse } from 'next';
import { unpackEncryptedData, decryptWithAesGcm } from '../../../lib/serverCryptoUtils';

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  const { documentId, encryptedBlob } = req.body || {};
  if (!documentId || !encryptedBlob) {
    return res.status(400).json({ error: 'Missing documentId or encryptedBlob' });
  }

  const supabase = createSupabaseServerClientPagesRouter(req, res);
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return res.status(401).json({ error: authError?.message || 'Not authenticated' });
  }

  // Check access: must be in document_access for this doc
  const { data: access, error: accessError } = await supabase
    .from('document_access')
    .select('id')
    .eq('document_id', documentId)
    .eq('user_id', user.id)
    .maybeSingle();
  if (accessError || !access) {
    return res.status(403).json({ error: 'Access denied' });
  }

  // Fetch document and key
  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select('raw_document_aes_key_base64')
    .eq('id', documentId)
    .single();
  if (docError || !doc) {
    return res.status(404).json({ error: 'Document not found' });
  }
  const key = doc.raw_document_aes_key_base64;

  try {
    const { iv, authTag, ciphertext } = unpackEncryptedData(encryptedBlob);
    const decrypted = await decryptWithAesGcm(ciphertext, key, iv, authTag);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename=decrypted_${documentId}.pdf`);
    res.status(200).send(Buffer.from(decrypted));
    // After sending the response, delete the blob asynchronously
    (async () => {
      try {
        await supabase
          .from('documents')
          .update({ encrypted_blob: null })
          .eq('id', documentId);
      } catch (err: unknown) {
        console.error('Failed to delete encrypted_blob after view:', err);
      }
    })();
    return;
  } catch (err) {
    console.error('Decryption failed:', err);
    return res.status(500).json({ error: 'Failed to decrypt document' });
  }
} 