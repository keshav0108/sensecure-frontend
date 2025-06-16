'use client';

import React, { useState, ChangeEvent, FormEvent } from 'react';
import { PDFDocument, StandardFonts, PageSizes } from 'pdf-lib';
import CardWrapper from './CardWrapper';
// import { documentHelpers } from '../helper/backend_helper';
// import { conversionHelpers } from '../helper/backend_helper';
import { getFullUrl } from '../utils/api-paths';
import { getAuthHeaders } from '../helper/backend_helper';

interface DocumentUploaderProps {
  onUploadSuccess?: (data: { id: string; [key: string]: unknown }) => void;
  onUploadError?: (error: string) => void;
  downloadHtmlAfterUpload?: boolean;
}

// --- Conversion Functions ---
async function convertImageToPdfClientSide(imageFile: File): Promise<Blob> {
  return new Promise(async (resolve, reject) => {
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const arrayBuffer = reader.result as ArrayBuffer;
          const pdfDoc = await PDFDocument.create();
          let embeddedImage;
          if (imageFile.type === 'image/png') {
            embeddedImage = await pdfDoc.embedPng(arrayBuffer);
          } else if (imageFile.type === 'image/jpeg') {
            embeddedImage = await pdfDoc.embedJpg(arrayBuffer);
          } else {
            return reject(new Error('Unsupported image type for PDF conversion.'));
          }
          const { width, height } = embeddedImage;
          const page = pdfDoc.addPage([width, height]);
          page.drawImage(embeddedImage, { x: 0, y: 0, width, height });
          const pdfBytes = await pdfDoc.save();
          resolve(new Blob([pdfBytes], { type: 'application/pdf' }));
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(imageFile);
    } catch (err) {
      reject(err);
    }
  });
}

async function convertTextToPdfClientSide(textFile: File): Promise<Blob> {
  return new Promise(async (resolve, reject) => {
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const text = reader.result as string;
          const pdfDoc = await PDFDocument.create();
          const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
          const page = pdfDoc.addPage(PageSizes.A4);
          const { width, height } = page.getSize();
          const fontSize = 12;
          const margin = 40;
          const lineHeight = fontSize * 1.2;
          let y = height - margin;
          const lines = text.split('\n');
          for (let line of lines) {
            // Basic line wrapping
            while (font.widthOfTextAtSize(line, fontSize) > width - 2 * margin) {
              let fitLength = line.length;
              while (font.widthOfTextAtSize(line.slice(0, fitLength), fontSize) > width - 2 * margin) {
                fitLength--;
              }
              const toDraw = line.slice(0, fitLength);
              page.drawText(toDraw, { x: margin, y, size: fontSize, font });
              line = line.slice(fitLength);
              y -= lineHeight;
              if (y < margin) {
                y = height - margin;
                pdfDoc.addPage(PageSizes.A4);
              }
            }
            page.drawText(line, { x: margin, y, size: fontSize, font });
            y -= lineHeight;
            if (y < margin) {
              y = height - margin;
              pdfDoc.addPage(PageSizes.A4);
            }
          }
          const pdfBytes = await pdfDoc.save();
          resolve(new Blob([pdfBytes], { type: 'application/pdf' }));
        } catch (err) {
          reject(err);
        }
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsText(textFile);
    } catch (err) {
      reject(err);
    }
  });
}

const DocumentUploader: React.FC<DocumentUploaderProps> = ({ onUploadSuccess, onUploadError }) => {
  const [documentName, setDocumentName] = useState<string>('');
  const [documentType, setDocumentType] = useState<string>('PDF'); // Default or could be inferred
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [accessList, setAccessList] = useState<{ email: string; expiresAt: string | null }[]>([]);
  const [newAccessEmail, setNewAccessEmail] = useState('');
  const [newAccessExpiresAt, setNewAccessExpiresAt] = useState('');

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files[0]) {
      setFile(event.target.files[0]);
      if (!documentName) {
        setDocumentName(event.target.files[0].name.split('.').slice(0, -1).join('.') || 'Untitled Document');
      }
      // Set documentType from file.type (e.g., 'image/png', 'text/plain', 'application/pdf')
      setDocumentType(event.target.files[0].type || '');
    } else {
      setFile(null);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!file) {
      setError('Please select a file to upload.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);
    try {
      // Upload and expect HTML response
      const accessListPayload = accessList.map(a => ({
        email: a.email,
        expires_at: a.expiresAt || null
      }));
      const formData = new FormData();
      formData.append('file', file);
      formData.append('accessList', JSON.stringify(accessListPayload));
      formData.append('expires_at', expiresAt || '');
      const response = await fetch(getFullUrl('/v1/docs/send-download'), {
        method: 'POST',
        body: formData,
        headers: getAuthHeaders(),
      });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to upload document: ${errorText}`);
      }
      // Read HTML as text
      const html = await response.text();
      // Build filename: replace extension with .html
      const originalName = file.name;
      const base = originalName.includes('.') ? originalName.replace(/\.[^/.]+$/, '') : originalName;
      const htmlFileName = `${base}.html`;
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = htmlFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setSuccessMessage('Document uploaded and HTML loader downloaded!');
      setFile(null);
      setAccessList([]);
      setNewAccessEmail('');
      setNewAccessExpiresAt('');
      if (onUploadSuccess) onUploadSuccess({ id: '', fileName: htmlFileName });
    } catch (err: any) {
      setError(err.message || 'Failed to upload document.');
      if (onUploadError) onUploadError(err.message || 'Failed to upload document.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <CardWrapper>
        {/* <h2 className="text-2xl font-bold mb-6 text-gray-800">Upload New Document</h2> */}
        
        {error && <div className="mb-4 p-3 text-red-700 bg-red-100 border border-red-400 rounded-md">Error: {error}</div>}
        {successMessage && <div className="mb-4 p-3 text-green-700 bg-green-100 border border-green-400 rounded-md">{successMessage}</div>}

        <form onSubmit={handleSubmit} >
          <div className='w-full'>
            <label style={{ marginBottom:'12px',justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16, fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}} htmlFor="documentName" className="block text-sm font-medium text-gray-700 mb-1">
              Document Name
            </label>
            <input
              style={{marginBottom:'12px',width:'930px', height: '100%', paddingLeft: 12, paddingRight: 12, paddingTop: 8, paddingBottom: 8, borderRadius: 4, outlineOffset: '-1px', justifyContent: 'flex-start', alignItems: 'center', gap: 10, display: 'inline-flex'}}
              type="text"
              id="documentName"
              value={documentName}
              onChange={(e) => setDocumentName(e.target.value)}
              placeholder="Enter document name"
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              required
              disabled={isLoading}
            />
          </div>

          <th className='w-full '>
            <tr>
             {/* <td>
              <label style={{justifyContent: 'center',marginBottom:'12px', textAlign: 'left', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16  , fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}} >Add user by Email</label>
                <input
                  type="text"
                  id="documentType"
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  placeholder="E-mail"
                  className="border w-[430px] h-[36px] border-gray-300 rounded px-[12px] flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-200" 
                  style={{marginBottom:'12px', minWidth: 180,borderRadius: '4px'  }}
                  required
                  disabled={isLoading}
                    />
                </td>            */}
                <td>
                <label style={{justifyContent: 'center',marginBottom:'12px', textAlign: 'left', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16  , fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}} >Expiration (optional)</label>
                <input
                  type="datetime-local"
                  id="expiresAt"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  className="border w-[460px] h-[36px] border-gray-300 rounded px-[12px] flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-200" 
                  disabled={isLoading}
                  style={{marginBottom:'12px', minWidth: 180,borderRadius: '4px'  }}
                 />
              </td>
              <td>
                <label style={{justifyContent: 'center',marginBottom:'13.5px', textAlign: 'left', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16  , fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}} htmlFor="documentType" className="block text-sm font-medium text-gray-700 mb-1">
              Document Type (e.g., PDF, DOCX, JPG)
            </label>
            <input
              type="text"
              id="documentType"
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
              placeholder="Enter document type"
              className="border w-[460px] h-[36px] border-gray-300 rounded px-[12px] flex-2 focus:outline-none focus:ring-2 focus:ring-indigo-200" 
              style={{ minWidth: 200,borderRadius: '4px'  }}
              required
              disabled={isLoading}
            />
              </td>
            </tr>
          </th>

          {/* <div>
            <label style={{justifyContent: 'center',marginBottom:'12px', textAlign: 'left', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16  , fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}} htmlFor="documentType" className="block text-sm font-medium text-gray-700 mb-1">
              Document Type (e.g., PDF, DOCX, JPG)
            </label>
            <input
              type="text"
              id="documentType"
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
              placeholder="Enter document type"
              className="border w-[430px] h-[36px] border-gray-300 rounded px-[12px] flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-200" 
              style={{marginBottom:'12px', width:'930px', height: '100%', paddingLeft: 12, paddingRight: 12, paddingTop: 8, paddingBottom: 8, borderRadius: 4, outlineOffset: '-1px', justifyContent: 'flex-start', alignItems: 'center', gap: 10, display: 'inline-flex'}}
              required
              disabled={isLoading}
            />
          </div> */}

          {/* <div>
            <label style={{justifyContent: 'center',marginBottom:'12px', textAlign: 'left', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16  , fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}} htmlFor="expiresAt" className="block text-sm font-medium text-gray-700 mb-1">
              Document Expiration (Optional) 
            </label>
            <input
              type="datetime-local"
              id="expiresAt"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="border w-[430px] h-[36px] border-gray-300 rounded px-[12px] flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-200" 
              style={{marginBottom:'12px', width:'930px', height: '100%', paddingLeft: 12, paddingRight: 12, paddingTop: 8, paddingBottom: 8, borderRadius: 4, outlineOffset: '-1px', justifyContent: 'flex-start', alignItems: 'center', gap: 10, display: 'inline-flex'}}
              disabled={isLoading}
            />
          </div> */}
          
          <div>
            <label style={{justifyContent: 'center',marginBottom:'11px', textAlign: 'left', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16  , fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}} htmlFor="documentFile" 
             className="block text-sm font-medium text-gray-700 mb-1">Grant Access to Users (optional)</label>
            <div className="flex flex-col gap-2">
              {accessList.map((entry, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <input
                    type="email"
                    value={entry.email}
                    disabled
                    className="border w-[460px] h-[36px] border-gray-300 rounded px-[12px] py-2 flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    style={{marginBottom:'12px', minWidth: 180,borderRadius: '4px'  }}
                  />
                  <input
                    type="datetime-local"
                    value={entry.expiresAt || ''}
                    disabled
                    className="border w-[460px] h-[36px] border-gray-300 rounded px-[12px] flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-200" 
                    style={{marginBottom:'12px', minWidth: 180,borderRadius: '4px'  }}
                  />
                  <button
                    type="button"
                    onClick={() => setAccessList(list => list.filter((_, i) => i !== idx))}
                    className="text-red-500 hover:text-red-700 text-xs px-2 py-1"
                    aria-label="Remove user"
                  >Remove</button>
                </div>
              ))}
              <div className="flex gap-2 items-center mt-2">
                <input
                  type="email"
                  value={newAccessEmail}
                  onChange={e => setNewAccessEmail(e.target.value)}
                  placeholder="user@example.com"
                  className="border w-[440px] h-[36px] border-gray-300 rounded px-[12px] flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-200" 
                    style={{marginBottom:'12px', minWidth: 180,borderRadius: '4px'  }}
                  disabled={isLoading}
                />
                <input
                  type="datetime-local"
                  value={newAccessExpiresAt}
                  onChange={e => setNewAccessExpiresAt(e.target.value)}
                  className="border w-[440px] h-[36px] border-gray-300 rounded px-[12px] flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-200" 
                  style={{marginBottom:'12px', marginLeft:'8px', minWidth: 180,borderRadius: '4px'  }}
                  disabled={isLoading}
                />
                <button
                  style={{marginLeft:'3px', height:'25px'}}
                  type="button"
                  onClick={() => {
                    if (!newAccessEmail) return;
                    setAccessList([...accessList, { email: newAccessEmail, expiresAt: newAccessExpiresAt || null }]);
                    setNewAccessEmail('');
                    setNewAccessExpiresAt('');
                  }}
                  className="text-green-600 hover:text-green-800 text-xs px-2 border border-green-400 rounded"
                  disabled={isLoading || !newAccessEmail}
                >Add</button>
              </div>
              <div style={{fontSize:12, color:'red', marginBottom:'12px'}} className="text-xs text-gray-500 ">You can add multiple users to grant access at upload time. Leave expiration blank for no expiry.</div>
            </div>
          </div>

          
            {/* <div>
              <label style={{justifyContent: 'center',marginBottom:'12px', textAlign: 'left', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16  , fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}} htmlFor="documentFile" className="block text-sm font-medium text-gray-700 mb-1">
                Select Document File
              </label>
              <input
                type="file"
                id="documentFile"
                onChange={handleFileChange}
                className="border w-[430px] h-[36px] border-gray-300 rounded px-[12px] flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-200" 
                style={{marginBottom:'12px',width:'930px', height: '100%', paddingLeft: 12, paddingRight: 12, paddingTop: 8, paddingBottom: 8, borderRadius: 4, outlineOffset: '-1px', justifyContent: 'flex-start', alignItems: 'center', gap: 10, display: 'inline-flex'}}
                required
                disabled={isLoading}
              />
              {file && <p className="text-xs text-gray-500 mt-1">Selected: {file.name} ({Math.round(file.size / 1024)} KB)</p>}
            </div> */}

            <div>
              <label
                htmlFor="documentFile"
                style={{
                  justifyContent: 'center',
                  marginBottom: '12px',
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  color: '#404B69',
                  fontSize: 16,
                  fontWeight: '400',
                  letterSpacing: 0.02,
                  wordWrap: 'break-word'
                }}
                className="block text-sm font-medium text-gray-700 mb-1"
              >
                Select Document File
              </label>

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    handleFileChange({ target: { files: e.dataTransfer.files } } as ChangeEvent<HTMLInputElement>);
                  }
                }}
                onClick={() => document.getElementById('documentFile')?.click()}
                style={{
                  border: '2px dashed #A0AEC0',
                  borderRadius: '6px',
                  padding: '24px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  color: '#4A5568',
                  backgroundColor: '#F7FAFC',
                  marginBottom: '12px',
                  width: '930px',
                  height:'250px'
                }}
              >
                {file ? (
                  <p style={{ marginTop:'50px', fontSize:'20px', textAlign:'center', alignContent:'center', alignItems:'center'}}><strong>Selected:</strong> {file.name} ({Math.round(file.size / 1024)} KB)</p>
                ) : (
                   <>
                  <img
                    src="/Group 22997.svg" // 👈 Replace with your actual path in public/
                    alt="Upload Icon"
                    style={{ width: '80px', height: '80px', margin:'auto' }}
                  />
                  <p style={{marginTop:'25px'}}>
                    Drag and drop a file here, or{' '}
                    <span
                      style={{
                        textDecoration: 'none',
                        borderStyle: 'dashed',
                        padding: '4px 8px',
                        borderColor: '#8870C9',
                        borderWidth: '2px',
                        borderRadius: '4px',
                        color: '#8870C9',
                        fontWeight: '500',
                      }}
                    >
                      Add file
                    </span>
                  </p>
                </>
                )}
              </div>

              {/* Hidden actual input */}
              <input
                type="file"
                id="documentFile"
                style={{ display: 'none' }}
                onChange={handleFileChange}
                disabled={isLoading}
              />
            </div>

          {/* Submit button */}
          <div style={{width:'300px', margin:'auto'}} className="flex rounded-4 justify-center mt-4">
                    <button
              type="submit"
              disabled={isLoading || !file}
              className="h-[36px] rounded-[5px] px-[12px] flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-200 border-0"
              style={{
                margin: 'Auto',
                color: 'white',
                backgroundColor: file ? '#8870C9' : '#B7B7B7',
                cursor: file ? 'pointer' : 'not-allowed',
                transition: 'background-color 0.3s ease',
              }}
            >
              {isLoading ? 'Uploading & Encrypting...' : 'Upload and Encrypt Document'}
            </button>
          {/* <button
           style={{border:'none', color:'white',backgroundColor:'#B7B7B7', marginTop:'12px'}}
            type="submit"
            disabled={isLoading || !file}
            className=" border-0  h-[36px] rounded-[5px] px-[12px] flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-200" 
          >
            
            {isLoading ? 'Uploading & Encrypting...' : 'Upload and Encrypt Document'}
          </button> */}
          </div>
        </form>
        </CardWrapper>
      </div>
    );
};

export default DocumentUploader; 