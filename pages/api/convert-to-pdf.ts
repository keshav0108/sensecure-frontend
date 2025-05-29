import type { NextApiRequest, NextApiResponse } from 'next';
import formidable, { File as FormidableFile } from 'formidable';
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { tmpdir } from 'os';

// Config to disable Next.js body parsing, as formidable will handle it
export const config = {
  api: {
    bodyParser: false,
  },
};

// Define a type for the expected fields if any (none for now, but good practice)
// interface ConvertFields {
//   // exampleField?: string;
// }

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end('Method Not Allowed');
  }

  const form = formidable({
    maxFileSize: 50 * 1024 * 1024, // 50MB limit
    keepExtensions: true,
    uploadDir: tmpdir(), // Use OS temporary directory for uploads
  });

  let tempInputPath: string | undefined = undefined;
  let tempOutputPath: string | undefined = undefined;

  try {
    const [, files] = await form.parse(req);
    const uploadedFile = files.officeFile;

    if (!uploadedFile || (Array.isArray(uploadedFile) && uploadedFile.length === 0)) {
      return res.status(400).json({ error: 'No file uploaded for conversion.' });
    }

    const fileToConvert: FormidableFile = Array.isArray(uploadedFile) ? uploadedFile[0] : uploadedFile;
    tempInputPath = fileToConvert.filepath;

    const originalFileName = fileToConvert.originalFilename || 'document';
    const outputPdfName = `${path.parse(originalFileName).name}_${Date.now()}.pdf`;
    tempOutputPath = path.join(tmpdir(), outputPdfName);

    await new Promise<void>((resolve, reject) => {
      // Command: unoconv -f pdf -o <output_path> <input_path>
      // Ensure unoconv is installed and in the system PATH on your EC2 instance.
      execFile('unoconv', ['-f', 'pdf', '-o', tempOutputPath!, tempInputPath!], (error, stdout, stderr) => {
        if (error) {
          console.error('unoconv error:', error);
          console.error('unoconv stderr:', stderr);
          // Attempt to provide more specific feedback if possible
          let userMessage = 'File conversion failed on the server.';
          if (stderr && stderr.toLowerCase().includes('error: source file could not be loaded')) {
            userMessage = 'The uploaded file format may not be supported or the file is corrupt.';
          } else if (stderr && stderr.toLowerCase().includes('uno connect')) {
            userMessage = 'Office conversion service (LibreOffice) may not be running or configured correctly on the server.';
          }
          return reject(new Error(userMessage));
        }
        // unoconv might output to stdout on success, or nothing. stderr for errors.
        // console.log('unoconv stdout:', stdout);
        if (stderr) {
          // Sometimes unoconv outputs warnings to stderr even on success
          console.warn('unoconv stderr (warnings/info):', stderr);
        }
        resolve();
      });
    });

    if (!fs.existsSync(tempOutputPath)) {
        console.error('Converted PDF file not found at path:', tempOutputPath);
        throw new Error('Conversion resulted in no output file.');
    }

    const pdfBuffer = fs.readFileSync(tempOutputPath);
    const pdfFileName = path.basename(tempOutputPath); // Use the generated unique name

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${pdfFileName}"`);
    res.send(pdfBuffer);

  } catch (error: unknown) {
    console.error('Error during file conversion processing:', error);
    let errorMessage = 'Server error during file conversion.';
    if (error instanceof Error && error.message.includes('maxFileSize exceeded')) {
        errorMessage = 'File too large.';
        return res.status(413).json({ error: errorMessage });
    }
    // Use error.message if it's a custom error from the unoconv promise
    if (error instanceof Error && error.message !== 'Server error during file conversion.') {
        errorMessage = error.message;
        return res.status(500).json({ error: errorMessage, details: error.message });
    }
    return res.status(500).json({ error: errorMessage });
  } finally {
    // Clean up temporary files
    // TEMPORARILY COMMENTED OUT FOR DEBUGGING:
    /*
    if (tempInputPath && fs.existsSync(tempInputPath)) {
      try {
        fs.unlinkSync(tempInputPath);
        console.log('Successfully deleted temp input file:', tempInputPath);
      } catch (cleanupError) {
        console.error('Error deleting temporary input file:', tempInputPath, cleanupError);
      }
    }
    */
    if (tempOutputPath && fs.existsSync(tempOutputPath)) {
      try {
        fs.unlinkSync(tempOutputPath);
        console.log('Successfully deleted temp output file:', tempOutputPath);
      } catch (cleanupError) {
        console.error('Error deleting temporary output file:', tempOutputPath, cleanupError);
      }
    }
  }
} 