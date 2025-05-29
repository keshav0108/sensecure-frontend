import { createSupabaseServerClientPagesRouter } from '../../../../lib/supabase/server';
import type { NextApiRequest, NextApiResponse } from 'next';
import { z } from 'zod';
import crypto from 'crypto';
import { PDFDocument, rgb, StandardFonts} from 'pdf-lib';
import type { SupabaseClient } from '@supabase/supabase-js';

// Placeholder for authentication utility (to be implemented)
// import { getUserFromRequest } from '../../../lib/auth';

const queryParamsSchema = z.object({
    documentId: z.string().uuid('Invalid Document ID format'),
});

// Helper function for server-side AES-GCM decryption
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

        if (iv.length !== 12) {
            throw new Error(`Invalid IV length: ${iv.length}. Expected 12 bytes.`);
        }
        if (authTag.length !== 16) {
            throw new Error(`Invalid authTag length: ${authTag.length}. Expected 16 bytes.`);
        }

        const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
        decipher.setAuthTag(authTag);

        let decrypted = decipher.update(ciphertext);
        const finalChunk = decipher.final();
        decrypted = Buffer.concat([decrypted, finalChunk]);
        return decrypted;
    } catch (error) {
        console.error('Server-side AES-GCM decryption failed:', error);
        throw new Error('Failed to decrypt document content on server.');
    }
};

// Helper function for PDF watermarking
async function watermarkPdf(pdfBuffer: Buffer, watermarkText: string): Promise<Buffer> {
    try {
        const pdfDoc = await PDFDocument.load(pdfBuffer);
        const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
        const pages = pdfDoc.getPages();
        const lines = watermarkText.split('\n');
        for (const page of pages) {
            const { width, height } = page.getSize();
            const fontSize = Math.min(width, height) / 32;
            const margin = fontSize * 1.5;
            let y = margin + (lines.length - 1) * fontSize * 1.2; // Start from bottom, stack up
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];
                const textWidth = helveticaFont.widthOfTextAtSize(line, fontSize);
                page.drawText(line, {
                    x: width - textWidth - margin, // Right align
                    y: y,
                    size: fontSize,
                    font: helveticaFont,
                    color: rgb(1, 0, 0), // Red
                    opacity: 0.5, // More visible, adjust as needed
                    // No rotation
                });
                y -= fontSize * 1.2;
            }
        }
        const pdfBytes = await pdfDoc.save();
        return Buffer.from(pdfBytes);
    } catch (error) {
        console.error('PDF watermarking process failed:', error);
        throw new Error('Failed to apply watermark to the document.');
    }
}

// Helper to log access attempts
async function logAccess({
  supabase,
  documentId,
  userId,
  req,
  success,
  reason,
}: {
  supabase: SupabaseClient,
  documentId: string | null,
  userId: string | null,
  req: NextApiRequest,
  success: boolean,
  reason: string,
}) {
  try {
    await supabase.from('access_logs').insert({
      document_id: documentId,
      user_id: userId,
      ip_address: req.headers['x-forwarded-for'] || req.socket.remoteAddress || null,
      user_agent: req.headers['user-agent'] || null,
      success,
      reason,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Failed to log access in access_logs:', err);
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  // Accept Bearer token from Authorization header for Supabase user context
  let supabase;
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    // Patch: pass accessToken to the SSR client
    const { createServerClient } = await import('@supabase/ssr');
    supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) { return req.cookies[name]; },
          set() {},
          remove() {},
        },
        global: {
          headers: { Authorization: authHeader },
        },
      }
    );
  } else {
    supabase = createSupabaseServerClientPagesRouter(req, res);
  }
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    await logAccess({
      supabase,
      documentId: req.query.documentId as string || null,
      userId: null,
      req,
      success: false,
      reason: 'not authenticated',
    });
    return res.status(401).json({ error: userError?.message || 'Not authenticated' });
  }

  const queryParseResult = queryParamsSchema.safeParse(req.query);
  if (!queryParseResult.success) {
    await logAccess({
      supabase,
      documentId: req.query.documentId as string || null,
      userId: user?.id || null,
      req,
      success: false,
      reason: 'invalid document id',
    });
    return res.status(400).json({ error: 'Invalid document ID in URL', details: queryParseResult.error.flatten() });
  }
  const { documentId } = queryParseResult.data;

  // Check if user has access to the document
  const { data: accessRecord, error: accessError } = await supabase
    .from('document_access')
    .select('document_id, expires_at')
    .eq('document_id', documentId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (accessError) {
    await logAccess({
      supabase,
      documentId,
      userId: user.id,
      req,
      success: false,
      reason: 'db error verifying access',
    });
    return res.status(500).json({ error: 'Server error verifying document access.' });
  }
  if (!accessRecord) {
    await logAccess({
      supabase,
      documentId,
      userId: user.id,
      req,
      success: false,
      reason: 'not authorized',
    });
    return res.status(403).json({ error: 'Access Denied: You do not have permission for this document.' });
  }
  // Per-user expiration check
  if (accessRecord.expires_at && new Date(accessRecord.expires_at) < new Date()) {
    await logAccess({
      supabase,
      documentId,
      userId: user.id,
      req,
      success: false,
      reason: 'access expired',
    });
    return res.status(403).json({ error: 'Access Denied: Your access to this document has expired.' });
  }

  // Fetch document data (encrypted blob and raw AES key)
  const { data: document, error: docError } = await supabase
    .from('documents')
    .select('name, type, encrypted_blob, raw_document_aes_key_base64, expires_at, org_id')
    .eq('id', documentId)
    .single();

  if (docError || !document) {
    await logAccess({
      supabase,
      documentId,
      userId: user.id,
      req,
      success: false,
      reason: 'document not found',
    });
    return res.status(404).json({ error: 'Document not found.' });
  }
  if (!document.encrypted_blob || !document.raw_document_aes_key_base64) {
    await logAccess({
      supabase,
      documentId,
      userId: user.id,
      req,
      success: false,
      reason: 'incomplete document data',
    });
    return res.status(500).json({ error: 'Document data is incomplete on server.' });
  }
  // Per-document expiration check
  if (document.expires_at && new Date(document.expires_at) < new Date()) {
    await logAccess({
      supabase,
      documentId,
      userId: user.id,
      req,
      success: false,
      reason: 'document expired',
    });
    return res.status(403).json({ error: 'Access Denied: This document has expired.' });
  }

  // Fetch organization name if org_id is present
  let orgName = '';
  if (document.org_id) {
    const { data: org } = await supabase
      .from('organisations')
      .select('name')
      .eq('id', document.org_id)
      .maybeSingle();
    if (org && org.name) orgName = org.name;
  }
  // Get user name (if available) or fallback to email username
  const userName = user.user_metadata?.fullName || user.user_metadata?.name || user.email?.split('@')[0] || user.email || '';
  // Get IP address
  const ip = req.headers['x-forwarded-for']?.toString().split(',')[0] || req.socket.remoteAddress || '';
  // Get date/time
  const accessTime = new Date().toLocaleString('en-US', { timeZone: 'UTC', hour12: false });
  // Build multi-line watermark
  const watermarkText = [
    'Confidential',
    `User: ${userName} <${user.email}>`,
    orgName ? `Org: ${orgName}` : '',
    `Document: ${document.name || documentId} (ID: ${documentId})`,
    `Accessed: ${accessTime} UTC`,
    ip ? `IP: ${ip}` : '',
  ].filter(Boolean).join('\n');

  // Decrypt the PDF server-side
  let decryptedPdfBuffer: Buffer;
  try {
    decryptedPdfBuffer = decryptAesGcmServerSide(document.encrypted_blob, document.raw_document_aes_key_base64);
  } catch (decryptionError: unknown) {
    await logAccess({
      supabase,
      documentId,
      userId: user.id,
      req,
      success: false,
      reason: 'decryption error',
    });
    return res.status(500).json({ error: 'Failed to decrypt document.', details: decryptionError instanceof Error ? decryptionError.message : String(decryptionError) });
  }

  // Apply a watermark (user id)
  let watermarkedPdfBuffer: Buffer;
  try {
    watermarkedPdfBuffer = await watermarkPdf(decryptedPdfBuffer, watermarkText);
  } catch (watermarkError: unknown) {
    await logAccess({
      supabase,
      documentId,
      userId: user.id,
      req,
      success: false,
      reason: 'watermarking error',
    });
    return res.status(500).json({ error: 'Failed to watermark document.', details: watermarkError instanceof Error ? watermarkError.message : String(watermarkError) });
  }

  // Send the watermarked PDF as a binary response
  const originalName = document.name || 'document';
  const safeOriginalName = originalName.replace(/[^a-zA-Z0-9_.-]/g, '_');
  const filename = `${safeOriginalName}_watermarked_${user.id.substring(0,8)}.pdf`;
  const contentType = 'application/pdf';

  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Length', watermarkedPdfBuffer.length.toString());

  // Log the access in access_logs (do not block response if logging fails)
  (async () => {
    try {
      await logAccess({
        supabase,
        documentId,
        userId: user.id,
        req,
        success: true,
        reason: 'view-watermarked-pdf',
      });
    } catch (err: unknown) {
      console.error('Failed to log access in access_logs:', err);
    }
  })();

  return res.status(200).send(watermarkedPdfBuffer);
} 