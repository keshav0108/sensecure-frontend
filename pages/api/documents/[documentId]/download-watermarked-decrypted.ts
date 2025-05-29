import { createSupabaseServerClientPagesRouter } from '../../../../lib/supabase/server';
import type { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';
import crypto from 'crypto';
import { PDFDocument, rgb, StandardFonts, degrees } from 'pdf-lib';

const queryParamsSchema = z.object({
    documentId: z.string().uuid('Invalid Document ID format'),
});

// Helper function for server-side AES-GCM decryption
// Input: encryptedDataString (format: base64(IV).base64(authTag).base64(ciphertext))
//        rawKeyBase64 (base64 encoded raw AES key)
// Output: Buffer (decrypted plaintext)
const decryptAesGcmServerSide = (encryptedDataString: string, rawKeyBase64: string): Buffer => {
    try {
        const key = Buffer.from(rawKeyBase64, 'base64');
        const parts = encryptedDataString.split('.');
        if (parts.length !== 3) {
            throw new Error('Invalid encrypted data format. Expected IV.AuthTag.Ciphertext');
        }

        const iv = Buffer.from(parts[0], 'base64');
        const authTag = Buffer.from(parts[1], 'base64');
        const ciphertext = Buffer.from(parts[2], 'base64');

        if (iv.length !== 12) { // AES-GCM standard IV length is 12 bytes (96 bits)
             // Or handle 16 if that was your choice, but 12 is common & recommended for GCM
            throw new Error(`Invalid IV length: ${iv.length}. Expected 12 bytes.`);
        }
        if (authTag.length !== 16) { // AES-GCM standard authTag length is 16 bytes (128 bits)
            throw new Error(`Invalid authTag length: ${authTag.length}. Expected 16 bytes.`);
        }

        const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
        decipher.setAuthTag(authTag);

        let decrypted = decipher.update(ciphertext);
        const finalChunk = decipher.final(); // Should be empty if all data passed in update
        decrypted = Buffer.concat([decrypted, finalChunk]);
        return decrypted;
    } catch (error) {
        console.error('Server-side AES-GCM decryption failed:', error);
        // Re-throw a more specific error or a generic one to be caught by the handler
        throw new Error('Failed to decrypt document content on server.');
    }
};

// Helper function for PDF watermarking
async function watermarkPdf(pdfBuffer: Buffer, watermarkText: string): Promise<Buffer> {
    try {
        const pdfDoc = await PDFDocument.load(pdfBuffer);
        const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const pages = pdfDoc.getPages();

        for (const page of pages) {
            const { width, height } = page.getSize();
            // Simple watermark properties - adjust as needed
            const fontSize = Math.min(width, height) / 20; // Dynamic font size
            const textWidth = helveticaFont.widthOfTextAtSize(watermarkText, fontSize);
            
            page.drawText(watermarkText, {
                x: (width - textWidth) / 2, // Centered horizontally
                y: height / 2, // Centered vertically
                size: fontSize,
                font: helveticaFont,
                color: rgb(0.5, 0.5, 0.5), // Grey color
                opacity: 0.2, // Low opacity
                rotate: degrees(45), // Diagonal watermark
            });
        }
        const pdfBytes = await pdfDoc.save();
        return Buffer.from(pdfBytes);
    } catch (error) {
        console.error('PDF watermarking process failed:', error);
        throw new Error('Failed to apply watermark to the document.');
    }
}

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

  const queryParseResult = queryParamsSchema.safeParse(req.query);
  if (!queryParseResult.success) {
    return res.status(400).json({ error: 'Invalid document ID in URL', details: queryParseResult.error.flatten() });
  }
  const { documentId } = queryParseResult.data;

  try {
    // 1. Verify user has access
    const { data: accessRecord, error: accessError } = await supabase
      .from('document_access')
      .select('document_id, expires_at')
      .eq('document_id', documentId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (accessError) {
      console.error(`DB error checking access for doc ${documentId}, user ${user.id}:`, accessError);
      return res.status(500).json({ error: 'Server error verifying document access.' });
    }
    if (!accessRecord) {
      return res.status(403).json({ error: 'Access Denied: You do not have permission for this document.' });
    }
    // Per-user expiration check
    if (accessRecord.expires_at && new Date(accessRecord.expires_at) < new Date()) {
      return res.status(403).json({ error: 'Access Denied: Your access to this document has expired.' });
    }

    // 2. Fetch document data (encrypted blob and raw AES key)
    const { data: document, error: docError } = await supabase
      .from('documents')
      .select('name, type, encrypted_blob, raw_document_aes_key_base64, expires_at')
      .eq('id', documentId)
      .single();

    if (docError || !document) {
      return res.status(404).json({ error: 'Document not found.' });
    }
    if (!document.encrypted_blob || !document.raw_document_aes_key_base64) {
      return res.status(500).json({ error: 'Document data is incomplete on server.' });
    }
    // Per-document expiration check
    if (document.expires_at && new Date(document.expires_at) < new Date()) {
      return res.status(403).json({ error: 'Access Denied: This document has expired.' });
    }

    // 3. Server-side Decryption
    let decryptedPdfBuffer: Buffer;
    try {
      decryptedPdfBuffer = decryptAesGcmServerSide(document.encrypted_blob, document.raw_document_aes_key_base64);
    } catch (decryptionError: unknown) {
      console.error('Decryption process failed for document:', documentId, decryptionError);
      return res.status(500).json({ error: 'Failed to decrypt document.', details: decryptionError instanceof Error ? decryptionError.message : String(decryptionError) });
    }

    // 4. Watermarking
    let watermarkedPdfBuffer: Buffer;
    try {
      // Use user.id or user.email for watermark text, ensure it's not too long or sanitize.
      // For this example, using user.id.
      const watermarkText = `User ID: ${user.id}`;
      watermarkedPdfBuffer = await watermarkPdf(decryptedPdfBuffer, watermarkText);
    } catch (watermarkError: unknown) {
      console.error('Watermarking process failed for document:', documentId, watermarkError);
      // Decide if you want to send the non-watermarked (but decrypted) PDF or an error.
      // Sending an error is safer if watermarking is critical.
      return res.status(500).json({ error: 'Failed to watermark document.', details: watermarkError instanceof Error ? watermarkError.message : String(watermarkError) });
    }

    // 5. Prepare and Send Response
    const originalName = document.name || 'document';
    const safeOriginalName = originalName.replace(/[^a-zA-Z0-9_.-]/g, '_');
    const filename = `${safeOriginalName}_watermarked_${user.id.substring(0,8)}.pdf`;
    
    // Ensure the document type from DB is PDF, or handle other types if necessary
    // For now, assuming it will always be PDF for this watermarking flow.
    const contentType = 'application/pdf'; 

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Length', watermarkedPdfBuffer.length.toString());

    return res.status(200).send(watermarkedPdfBuffer);

  } catch (error: unknown) {
    console.error(`Unexpected error in download-watermarked-decrypted for doc ${documentId}:`, error);
    return res.status(500).json({ error: 'Internal server error', details: (error instanceof Error ? error.message : String(error)) });
  }
} 