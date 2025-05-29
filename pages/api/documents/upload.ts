import { createSupabaseServerClientPagesRouter } from '../../../lib/supabase/server';
import type { NextApiRequest, NextApiResponse } from 'next';
import formidable, { File } from 'formidable';
import fs from 'fs/promises';
import { z } from 'zod';
import { generateAesKey, encryptWithAesGcm, packEncryptedData } from '../../../lib/serverCryptoUtils';
// import crypto from 'crypto'; // Import Node.js crypto for RSA public key encryption

// --- Placeholder for actual conversion utilities ---
// You'll need to implement these based on chosen libraries/tools
// e.g., using libreoffice-convert for office documents, pdf-lib for images, etc.

async function convertToPdf(fileBuffer: Buffer, originalMimeType: string): Promise<Buffer> {
  console.log(`Attempting to convert ${originalMimeType} to PDF...`);
  // Example:
  // if (originalMimeType.startsWith('image/')) {
  //   return convertImageToPdf(fileBuffer); // Implement this using pdf-lib or ImageMagick
  // } else if (['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(originalMimeType)) {
  //   return convertOfficeToPdf(fileBuffer, 'docx'); // Implement this using LibreOffice
  // } // Add more else if blocks for other types (excel, powerpoint, text)
  
  // For now, if no specific converter is matched, we'll throw an error.
  // In a real implementation, you would call the appropriate conversion function.
  throw new Error(`Conversion for MIME type ${originalMimeType} to PDF is not yet implemented.`);
}
// --- End Placeholder ---

// Disable Next.js body parsing for this route, as formidable handles it
export const config = {
  api: {
    bodyParser: false,
  },
};

// Define a type for Formidable errors
interface FormidableError extends Error {
  httpCode?: number;
  // Formidable might have other properties, but these are the ones we're interested in.
}

const uploadFormSchema = z.object({
  documentName: z.string().min(1, 'Document name is required').max(255),
  documentType: z.string().min(1, 'Document type is required').max(50), // e.g., PDF, DOCX, TXT
  expiresAt: z.string().datetime({ message: 'Invalid expiration datetime format' }).optional(),
  originalClientMimeType: z.string().optional(),
});

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  const supabase = createSupabaseServerClientPagesRouter(req, res);
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return res.status(401).json({ error: authError?.message || 'Not authenticated' });
  }

  // Fetch user's org_id
  const { data: userData, error: userError } = await supabase
    .from('users')
    .select('org_id')
    .eq('id', user.id)
    .single();

  if (userError || !userData || !userData.org_id) {
    console.error('Error fetching user org_id:', userError);
    console.error('Session user:', user);
    if (!userData) {
      // User record missing in users table
      return res.status(500).json({
        error: 'Could not retrieve user organization details. User record missing in users table.',
        userId: user.id,
        userEmail: user.email,
        userError: userError,
      });
    }
    if (!userData.org_id) {
      // User exists but org_id is missing
      return res.status(500).json({
        error: 'Could not retrieve user organization details. User org_id missing.',
        userId: user.id,
        userEmail: user.email,
        userData: userData,
        userError: userError,
      });
    }
    return res.status(500).json({ error: 'Could not retrieve user organization details.' });
  }
  const org_id = userData.org_id;

  try {
    const form = formidable({
      maxFileSize: 50 * 1024 * 1024, // 50MB limit, adjust as needed
      keepExtensions: true,
    });

    const [fields, files] = await form.parse(req);
    
    const parsedFields = uploadFormSchema.safeParse({
      documentName: Array.isArray(fields.documentName) ? fields.documentName[0] : fields.documentName,
      documentType: Array.isArray(fields.documentType) ? fields.documentType[0] : fields.documentType,
      expiresAt: Array.isArray(fields.expiresAt) ? fields.expiresAt[0] : fields.expiresAt,
      originalClientMimeType: Array.isArray(fields.originalClientMimeType)
        ? fields.originalClientMimeType[0] as string
        : fields.originalClientMimeType as string | undefined,
    });

    if (!parsedFields.success) {
      return res.status(400).json({ error: 'Invalid fields', details: parsedFields.error.flatten() });
    }
    const { documentName, documentType, expiresAt, originalClientMimeType } = parsedFields.data;

    const uploadedFile = files.documentFile;
    if (!uploadedFile || (Array.isArray(uploadedFile) && uploadedFile.length === 0)) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }
    const fileToProcess: File = Array.isArray(uploadedFile) ? uploadedFile[0] : uploadedFile;

    // Read file content
    const fileContent = await fs.readFile(fileToProcess.filepath);
    let processedFileContent: Buffer = fileContent;
    let finalMimeType: string = fileToProcess.mimetype || documentType; // Use formidable's detected type first

    // --- Phase 3.1: Retrieve client-provided original MIME type ---
    const clientProvidedOriginalMimeType = originalClientMimeType;
    const formidableDetectedMimeType = fileToProcess.mimetype || documentType;
    const effectiveOriginalMimeTypeForDB: string = clientProvidedOriginalMimeType || formidableDetectedMimeType;

    // --- Phase 3.1: Only convert if file is not already PDF ---
    const currentFileMimeType = fileToProcess.mimetype || '';
    if (currentFileMimeType !== 'application/pdf') {
      try {
        console.log(`Server: Original file type: ${currentFileMimeType}. Needs conversion to PDF.`);
        processedFileContent = await convertToPdf(fileContent, currentFileMimeType);
        finalMimeType = 'application/pdf';
        console.log('Server: File successfully converted to PDF.');
      } catch (conversionError: unknown) {
        console.error('File conversion to PDF failed:', conversionError);
        await fs.unlink(fileToProcess.filepath).catch(err => console.warn("Failed to delete temp file after conversion error:", err));
        return res.status(500).json({ error: 'Failed to convert file to PDF.', details: (conversionError instanceof Error ? conversionError.message : String(conversionError)) });
      }
    } else {
      finalMimeType = 'application/pdf';
      processedFileContent = fileContent;
    }

    // 1. Generate AES key
    const rawDocumentAesKeyBase64 = await generateAesKey(); // Renamed for clarity

    // 2. Encrypt file content (which is now always PDF)
    const { iv, authTag, ciphertext } = await encryptWithAesGcm(processedFileContent, rawDocumentAesKeyBase64);
    const packedEncryptedBlob = packEncryptedData(iv, authTag, ciphertext);

    // 3. Store in Supabase 'documents' table (do NOT store encrypted_blob)
    const { data: documentData, error: insertError } = await supabase
      .from('documents')
      .insert({
        org_id: org_id,
        creator_id: user.id,
        name: documentName,
        type: finalMimeType, // This will be 'application/pdf' if conversion happened or was originally PDF
        original_mimetype: effectiveOriginalMimeTypeForDB, // Store the effective original MIME type
        raw_document_aes_key_base64: rawDocumentAesKeyBase64, 
        html_template: 'default_v1', // Placeholder for now
        expires_at: expiresAt ?? null, // Store expiration if provided
      })
      .select('id') // Only need the ID for document_access
      .single();

    if (insertError || !documentData) {
      console.error('Supabase error inserting document:', insertError);
      return res.status(500).json({ error: 'Could not store document', details: insertError?.message });
    }

    // 4. Add creator to document_access table (no encryption, just store a placeholder or the raw key if needed)
    const { error: accessInsertError } = await supabase
      .from('document_access')
      .insert({
        document_id: documentData.id,
        user_id: user.id,
        encrypted_password: 'SERVER_DECRYPT_ACCESS', // Placeholder, since browser keys are not used
        view_count: 0,
        expires_at: expiresAt,
      });

    if (accessInsertError) {
      console.error('Supabase error inserting document_access for creator:', accessInsertError);
      await fs.unlink(fileToProcess.filepath).catch(err => console.warn("Failed to delete temp file:", err));
      return res.status(500).json({ error: 'Could not finalize document access for creator.', details: accessInsertError.message });
    }

    // 4b. Add additional users from accessList (if provided)
    const accessListRaw = fields.accessList;
    if (accessListRaw) {
      let accessList: { email: string; expiresAt: string }[] = [];
      try {
        accessList = typeof accessListRaw === 'string' ? JSON.parse(accessListRaw) : [];
      } catch (e) {
        console.error('Failed to parse accessList:', e);
        accessList = [];
      }
      for (const entry of accessList) {
        if (!entry.email) continue;
        try {
          // Call the assign API for each user
          const assignRes = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/documents/${documentData.id}/assign`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', cookie: req.headers.cookie || '' },
            body: JSON.stringify({ emailToAssign: entry.email, expiresAt: entry.expiresAt ? new Date(entry.expiresAt).toISOString() : undefined }),
          });
          if (!assignRes.ok) {
            const err = await assignRes.text();
            console.error(`Failed to assign access for ${entry.email}:`, err);
          }
        } catch (err) {
          console.error(`Error calling assign API for ${entry.email}:`, err);
        }
      }
    }

    // Clean up the uploaded file from the temporary directory
    await fs.unlink(fileToProcess.filepath).catch(err => console.warn("Failed to delete temp file:", err));

    // Always return the loader HTML for download, embedding the blob
    const loaderHtml = `<!DOCTYPE html>\n<html>\n<head>\n  <meta charset=\"UTF-8\" />\n  <title>Document Loader</title>\n  <script>\n    const docId = '${documentData.id}';\n    const encryptedBlob = '${packedEncryptedBlob.replace(/'/g, "\\'")}';\n    const baseUrl = '${process.env.NEXT_PUBLIC_BASE_URL}';\n    fetch(baseUrl + '/api/documents/' + docId + '/store-blob', {\n      method: 'POST',\n      headers: { 'Content-Type': 'application/json' },\n      body: JSON.stringify({ encryptedBlob })\n    }).then(() => {\n      window.location.href = baseUrl + '/documents/pdf-viewer.html?documentId=' + docId;\n    });\n  
    // <\/script>\n</head>\n<body>\n  <p>Loading document...</p>\n</body>\n</html>`;
    res.setHeader('Content-Type', 'text/html');
    res.setHeader('Content-Disposition', `attachment; filename=secure_loader_${documentData.id}.html`);
    return res.status(200).send(loaderHtml);

  } catch (error: unknown) {
    console.error('Error in document upload handler:', error);
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid input', details: error.flatten() });
    }
    // Check if formidable error (e.g. file too large)
    if (error && typeof error === 'object' && 'httpCode' in error && 'message' in error) {
        const formidableError = error as FormidableError;
        return res.status(formidableError.httpCode || 500).json({ error: formidableError.message });
    }
    return res.status(500).json({ error: 'Internal server error', details: (error instanceof Error ? error.message : String(error)) });
  }
} 