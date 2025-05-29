import { createSupabaseServerClientPagesRouter } from '../../../lib/supabase/server';
import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  const { email, token } = req.body;
  if (!email || !token) {
    return res.status(400).json({ error: 'Email and token are required' });
  }

  try {
    const supabase = createSupabaseServerClientPagesRouter(req, res);
    
    // Verify the OTP token
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'email'
    });

    if (error) {
      console.error('OTP verification error:', error);
      return res.status(400).json({ error: error.message });
    }

    // If successful, data will contain the user session
    return res.status(200).json({ 
      session: data.session,
      user: data.user
    });
  } catch (e) {
    console.error('Unexpected error during OTP verification:', e);
    return res.status(500).json({ error: 'An unexpected error occurred' });
  }
} 