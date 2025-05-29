import cron from 'node-cron';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_SERVICE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('Supabase service URL and service role key must be set in environment variables.');
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Cleanup function stub
async function cleanupExpiredAccess() {
  const now = new Date().toISOString();
  const { error, data } = await supabase
    .from('document_access')
    .delete()
    .lt('expires_at', now)
    .neq('expires_at', null)
    .select('*');

  if (error) {
    console.error('Error deleting expired access records:', error.message);
  } else {
    console.log(`Deleted ${data?.length ?? 0} expired access record(s) from document_access.`);
  }
}

// Schedule: every minute
cron.schedule('* * * * *', () => {
  console.log('Running expired access cleanup job...');
  cleanupExpiredAccess();
});

// For manual run (node cron/cleanupExpiredAccess.ts)
if (require.main === module) {
  cleanupExpiredAccess();
} 