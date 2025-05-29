import cron from 'node-cron';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_SERVICE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('Supabase service URL and service role key must be set in environment variables.');
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function cleanupExpiredDocuments() {
  const now = new Date().toISOString();
  // Find expired documents with non-null blobs
  const { data: expiredDocs, error: queryError } = await supabase
    .from('documents')
    .select('id')
    .lt('expires_at', now)
    .not('encrypted_blob', 'is', null);

  if (queryError) {
    console.error('Error querying expired documents:', queryError.message);
    return;
  }

  if (!expiredDocs || expiredDocs.length === 0) {
    console.log('No expired documents with blobs to clean up.');
    return;
  }

  const expiredIds = expiredDocs.map(doc => doc.id);
  const { error: updateError } = await supabase
    .from('documents')
    .update({
      encrypted_blob: null,
      raw_document_aes_key_base64: null,
      html_template: null,
    })
    .in('id', expiredIds);

  if (updateError) {
    console.error('Error clearing blobs for expired documents:', updateError.message);
  } else {
    console.log(`Cleared blobs for ${expiredIds.length} expired document(s).`);
  }
}

// Schedule: every day at midnight
cron.schedule('0 0 * * *', () => {
  console.log('Running expired document blob cleanup job...');
  cleanupExpiredDocuments();
});

// For manual run (node cron/cleanupExpiredDocuments.ts)
if (require.main === module) {
  cleanupExpiredDocuments();
} 