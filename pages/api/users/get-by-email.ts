import { createSupabaseServerClientPagesRouter } from '../../../lib/supabase/server';
import type { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';

const getByEmailSchema = z.object({
  email: z.string().email('Invalid email format.'),
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST' && req.method !== 'GET') {
    res.setHeader('Allow', ['POST', 'GET']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  const supabase = createSupabaseServerClientPagesRouter(req, res);
  const { data: { user: requestingUser }, error: requestingUserError } = await supabase.auth.getUser();

  if (requestingUserError || !requestingUser) {
    return res.status(401).json({ error: requestingUserError?.message || 'Not authenticated' });
  }

  // Prefer POST body, fallback to GET query
  let email: string | undefined;
  if (req.method === 'POST') {
    const parseResult = getByEmailSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({ error: 'Invalid request body', details: parseResult.error.flatten() });
    }
    email = parseResult.data.email;
  } else {
    const parseResult = getByEmailSchema.safeParse(req.query);
    if (!parseResult.success) {
      return res.status(400).json({ error: 'Invalid query parameters', details: parseResult.error.flatten() });
    }
    email = parseResult.data.email;
  }

  try {
    const { data: targetUser, error: targetUserError } = await supabase
      .from('users')
      .select('id, email')
      .eq('email', email)
      .single();

    if (targetUserError) {
      if (targetUserError.code === 'PGRST116') {
        return res.status(404).json({ error: `User with email ${email} not found.` });
      }
      console.error(`Error fetching user by email ${email}:`, targetUserError);
      return res.status(500).json({ error: 'Could not retrieve user details.', details: targetUserError.message });
    }

    if (!targetUser) {
      return res.status(404).json({ error: `User with email ${email} not found.` });
    }

    return res.status(200).json({ userId: targetUser.id, email: targetUser.email });

  } catch (error: unknown) {
    console.error('Unexpected error in get-by-email handler:', error);
    if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid input', details: error.flatten() });
    }
    return res.status(500).json({ error: 'Internal server error', details: (error instanceof Error ? error.message : String(error)) });
  }
} 