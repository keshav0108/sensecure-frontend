import { NextApiRequest, NextApiResponse } from 'next';
// import { createServerSupabaseClient } from '@supabase/auth-helpers-nextjs'; // Removed
import { createSupabaseServerClientPagesRouter } from '../../../../lib/supabase/server'; // Added project-specific helper

interface AccessLogEntry {
  timestamp: string;
  user_email: string | null;
  ip_address: string | null;
  user_agent: string | null;
  success: boolean;
  reason: string | null;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  // const supabase = createServerSupabaseClient({ req, res }); // Old way
  const supabase = createSupabaseServerClientPagesRouter(req, res); // New way, using project's helper

  // const { data: { session }, } = await supabase.auth.getSession(); // Old way
  const { data: { user }, error: userError } = await supabase.auth.getUser(); // New way

  // if (!session || !session.user) { // Old way
  if (userError || !user) { // New way
    return res.status(401).json({ error: userError?.message || 'Unauthorized: No active user' });
  }
  // const userId = session.user.id; // Old way
  const userId = user.id; // New way

  const { documentId } = req.query;
  if (!documentId || typeof documentId !== 'string') {
    return res.status(400).json({ error: 'Document ID is missing or invalid' });
  }

  try {
    // 1. Verify document ownership
    const { data: document, error: docError } = await supabase
      .from('documents')
      .select('creator_id')
      .eq('id', documentId)
      .single();

    if (docError) {
      console.error('Error fetching document for ownership check:', docError);
      if (docError.code === 'PGRST116') { // Not found
        return res.status(404).json({ error: 'Document not found' });
      }
      return res.status(500).json({ error: 'Error verifying document ownership' });
    }

    if (!document || document.creator_id !== userId) {
      return res.status(403).json({ error: 'Forbidden: You do not own this document' });
    }

    // 2. Fetch access logs with user email
    const { data: logs, error: logsError } = await supabase
      .from('access_logs')
      .select(`
        timestamp,
        user_id,
        ip_address,
        user_agent,
        success,
        reason,
        users ( email )
      `)
      .eq('document_id', documentId)
      .order('timestamp', { ascending: false })
      .limit(100); // Limiting to 100 logs for now

    if (logsError) {
      console.error('Error fetching access logs:', logsError);
      return res.status(500).json({ error: 'Failed to fetch access logs' });
    }

    const formattedLogs: AccessLogEntry[] = logs.map((log: unknown) => {
      // Type guard for log object
      if (typeof log !== 'object' || log === null) {
        return {
          timestamp: '',
          user_email: 'Unknown',
          ip_address: null,
          user_agent: null,
          success: false,
          reason: null,
        };
      }
      const l = log as {
        timestamp: string;
        user_id?: string;
        ip_address?: string | null;
        user_agent?: string | null;
        success: boolean;
        reason?: string | null;
        users?: { email?: string | null } | null;
      };
      return {
        timestamp: l.timestamp,
        user_email: l.users && l.users.email ? l.users.email : (l.user_id ? 'User ID: ' + l.user_id : 'Anonymous/System'),
        ip_address: l.ip_address ?? null,
        user_agent: l.user_agent ?? null,
        success: l.success,
        reason: l.reason ?? null,
      };
    });

    return res.status(200).json({ logs: formattedLogs });

  } catch (error: unknown) {
    console.error('Unexpected error in /api/documents/[documentId]/access-log:', error);
    return res.status(500).json({ error: error instanceof Error ? error.message : 'An unexpected error occurred' });
  }
} 