import { NextApiRequest, NextApiResponse } from 'next';
import { createSupabaseServerClientPagesRouter } from '../../../lib/supabase/server';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const supabase = createSupabaseServerClientPagesRouter(req, res);
    
    // Get the authenticated user
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
      console.error('Auth error in onboarding:', userError);
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { name, orgName } = req.body;

    if (!name || !orgName) {
      return res.status(400).json({ error: 'Name and organization name are required' });
    }

    // First, check if organization exists
    const { data: existingOrg, error: orgError } = await supabase
      .from('organisations')
      .select('id')
      .eq('name', orgName)
      .single();

    let orgId;
    
    if (orgError && orgError.code !== 'PGRST116') { // PGRST116 means no rows returned
      console.error('Error checking organization:', orgError);
      return res.status(500).json({ error: 'Error checking organization' });
    }

    // If org doesn't exist, create it
    if (!existingOrg) {
      const { data: newOrg, error: createOrgError } = await supabase
        .from('organisations')
        .insert([{ name: orgName }])
        .select('id')
        .single();

      if (createOrgError) {
        console.error('Error creating organization:', createOrgError);
        return res.status(500).json({ error: 'Failed to create organization' });
      }
      orgId = newOrg.id;
    } else {
      orgId = existingOrg.id;
    }

    // Update user profile
    const { error: updateError } = await supabase
      .from('users')
      .upsert({
        id: user.id,
        email: user.email,
        name: name,
        org_id: orgId,
        role: 'admin',
        updated_at: new Date().toISOString()
      });

    if (updateError) {
      console.error('Error updating user profile:', updateError);
      return res.status(500).json({ error: 'Failed to update user profile' });
    }

    // --- NEW LOGIC: Link document_access records to this user if shared_email matches ---
    if (user.email && user.id) {
      const { error: docAccessUpdateError } = await supabase
        .from('document_access')
        .update({ user_id: user.id })
        .eq('shared_email', user.email)
        .is('user_id', null);
      if (docAccessUpdateError) {
        console.error('Error updating document_access for onboarding user:', docAccessUpdateError);
        // Not a fatal error for onboarding, so do not return
      }
    }
    // --- END NEW LOGIC ---

    // Get the updated user profile to return
    const { data: profile, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('id', user.id)
      .single();

    if (profileError) {
      console.error('Error fetching updated profile:', profileError);
      return res.status(500).json({ error: 'Failed to fetch updated profile' });
    }

    // Get the current session to ensure cookies are set
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.error('Error getting session:', sessionError);
      return res.status(500).json({ error: 'Failed to get session' });
    }

    // Return both the profile and session
    return res.status(200).json({ 
      profile,
      session 
    });
  } catch (error) {
    console.error('Error in onboarding:', error);
    return res.status(500).json({ error: 'An unexpected error occurred' });
  }
} 