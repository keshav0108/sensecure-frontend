import { createSupabaseServerClientPagesRouter } from '../../../lib/supabase/server';
import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  const supabase = createSupabaseServerClientPagesRouter(req, res);
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    return res.status(401).json({ error: userError?.message || 'Not authenticated' });
  }

  try {
    // Fetch document_access records for the current user
    // The join syntax `documents!inner(creator_id)` ensures we only get records linked to existing documents
    // and allows us to access creator_id.
    const { data: accessRecords, error: accessError } = await supabase
      .from('document_access')
      .select('document_id, documents!inner(creator_id)')
      .eq('user_id', user.id);

    if (accessError) {
      console.error('Error fetching document access records:', accessError);
      return res.status(500).json({ error: 'Could not retrieve shared document access list.' });
    }

    if (!accessRecords || accessRecords.length === 0) {
      return res.status(200).json({ documents: [] });
    }

    // Filter out documents where the current user is the creator
    const filteredAccessRecords = accessRecords.filter(record => {
      // Ensure documents is not null and is an object before accessing creator_id
      const docData = record.documents;
      if (docData && typeof docData === 'object' && !Array.isArray(docData)) {
        return (docData as { creator_id: string }).creator_id !== user.id;
      }
      return false; // If documents is not as expected, filter it out
    });

    if (filteredAccessRecords.length === 0) {
      return res.status(200).json({ documents: [] });
    }

    const documentIds = filteredAccessRecords.map(record => record.document_id);

    // Fetch details for these documents
    // And fetch creator email for display using an alias for the joined users table.
    const { data: documentsData, error: documentsError } = await supabase
      .from('documents')
      .select(`
        id,
        name,
        type,
        created_at,
        org_id,
        creator:creator_id ( id, email ) 
      `) // Assuming creator_id in documents table refers to users table.
         // 'creator:creator_id' creates an alias 'creator' for the joined user record.
      .in('id', documentIds);

    if (documentsError) {
      console.error('Error fetching document details:', documentsError);
      return res.status(500).json({ error: 'Could not retrieve shared document details.' });
    }
    
    const processedDocuments = documentsData?.map(doc => {
        let creatorActual: { id: string; email: string } | null = null;
        const creatorData = doc.creator; // Assign to a variable for easier handling

        if (creatorData) {
            if (Array.isArray(creatorData) && creatorData.length > 0) {
                creatorActual = creatorData[0] as { id: string; email: string };
            } else if (typeof creatorData === 'object' && !Array.isArray(creatorData)) {
                // Check if it's not an empty object, common if join finds no related record
                if (Object.keys(creatorData).length > 0) {
                    creatorActual = creatorData as { id: string; email: string };
                }
            }
        }
        
        return {
            id: doc.id,
            name: doc.name,
            mime_type: doc.type,
            created_at: doc.created_at,
            org_id: doc.org_id,
            creator_email: creatorActual?.email || 'N/A',
        };
    }) || [];

    return res.status(200).json({ documents: processedDocuments });

  } catch (error: unknown) {
    console.error('Unexpected error in shared-with-me handler:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
} 