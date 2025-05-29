import { supabase } from '../../../src/lib/supabaseClient';
import { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query;

  const { data, error } = await supabase
    .from('encrypted_images')
    .select('html_file')
    .eq('id', id)
    .single();

  if (error || !data) return res.status(404).send('Not found');
  res.setHeader('Content-Type', 'text/html');
  res.send(data.html_file);
}
