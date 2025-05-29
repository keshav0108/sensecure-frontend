import { createSupabaseServerClientPagesRouter } from '../../../lib/supabase/server';
import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  try {
    const supabase = createSupabaseServerClientPagesRouter(req, res);
    
    // Send OTP email
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true
      }
    });

    if (error) {
      console.error('OTP request error:', error);
      return res.status(400).json({ error: error.message });
    }

    return res.status(200).json({ 
      message: 'Login code sent successfully. Please check your email.',
      type: 'otp'
    });
  } catch (e) {
    console.error('Unexpected error during OTP request:', e);
    return res.status(500).json({ error: 'An unexpected error occurred' });
  }
} 