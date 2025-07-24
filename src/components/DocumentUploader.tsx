'use client';

import React, { useState, ChangeEvent, FormEvent, useEffect, useRef } from 'react';
// import { PDFDocument, StandardFonts, PageSizes } from 'pdf-lib';
import CardWrapper from './CardWrapper';
// import { documentHelpers } from '../helper/backend_helper';
// import { conversionHelpers } from '../helper/backend_helper';
import { getFullUrl, ORGANIZATION_PATHS } from '../utils/api-paths';
import { getAuthHeaders } from '../helper/backend_helper';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { AlertCircleIcon, CheckCircle } from 'lucide-react';
import { DocumentService } from '../services/documentService';

interface Organization {
  id: string;
  name: string;
}

interface AccessEntry {
  email?: string;
  organizationId?: string;
  expiresAt: string | null;
}

interface UploadResponse {
  id: string;
  fileName: string;
  [key: string]: unknown;
}

interface DocumentUploaderProps {
  onUploadSuccess?: (data: UploadResponse) => void;
  onUploadError?: (error: string) => void;
  downloadHtmlAfterUpload?: boolean;
}

// --- Conversion Functions ---
// async function convertImageToPdfClientSide(imageFile: File): Promise<Blob> {
//   return new Promise(async (resolve, reject) => {
//     try {
//       const reader = new FileReader();
//       reader.onload = async () => {
//         try {
//           const arrayBuffer = reader.result as ArrayBuffer;
//           const pdfDoc = await PDFDocument.create();
//           let embeddedImage;
//           if (imageFile.type === 'image/png') {
//             embeddedImage = await pdfDoc.embedPng(arrayBuffer);
//           } else if (imageFile.type === 'image/jpeg') {
//             embeddedImage = await pdfDoc.embedJpg(arrayBuffer);
//           } else {
//             return reject(new Error('Unsupported image type for PDF conversion.'));
//           }
//           const { width, height } = embeddedImage;
//           const page = pdfDoc.addPage([width, height]);
//           page.drawImage(embeddedImage, { x: 0, y: 0, width, height });
//           const pdfBytes = await pdfDoc.save();
//           resolve(new Blob([pdfBytes], { type: 'application/pdf' }));
//         } catch (err) {
//           reject(err);
//         }
//       };
//       reader.onerror = () => reject(reader.error);
//       reader.readAsArrayBuffer(imageFile);
//     } catch (err) {
//       reject(err);
//     }
//   });
// }

// async function convertTextToPdfClientSide(textFile: File): Promise<Blob> {
//   return new Promise(async (resolve, reject) => {
//     try {
//       const reader = new FileReader();
//       reader.onload = async () => {
//         try {
//           const text = reader.result as string;
//           const pdfDoc = await PDFDocument.create();
//           const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
//           const page = pdfDoc.addPage(PageSizes.A4);
//           const { width, height } = page.getSize();
//           const fontSize = 12;
//           const margin = 40;
//           const lineHeight = fontSize * 1.2;
//           let y = height - margin;
//           const lines = text.split('\n');
//           for (let line of lines) {
//             // Basic line wrapping
//             while (font.widthOfTextAtSize(line, fontSize) > width - 2 * margin) {
//               let fitLength = line.length;
//               while (font.widthOfTextAtSize(line.slice(0, fitLength), fontSize) > width - 2 * margin) {
//                 fitLength--;
//               }
//               const toDraw = line.slice(0, fitLength);
//               page.drawText(toDraw, { x: margin, y, size: fontSize, font });
//               line = line.slice(fitLength);
//               y -= lineHeight;
//               if (y < margin) {
//                 y = height - margin;
//                 pdfDoc.addPage(PageSizes.A4);
//               }
//             }
//             page.drawText(line, { x: margin, y, size: fontSize, font });
//             y -= lineHeight;
//             if (y < margin) {
//               y = height - margin;
//               pdfDoc.addPage(PageSizes.A4);
//             }
//           }
//           const pdfBytes = await pdfDoc.save();
//           resolve(new Blob([pdfBytes], { type: 'application/pdf' }));
//         } catch (err) {
//           reject(err);
//         }
//       };
//       reader.onerror = () => reject(reader.error);
//       reader.readAsText(textFile);
//     } catch (err) {
//       reject(err);
//     }
//   });
// }

const DocumentUploader: React.FC<DocumentUploaderProps> = ({ 
  onUploadSuccess, 
  onUploadError,
  // downloadHtmlAfterUpload = true                                                      
}) => {
  const [documentName, setDocumentName] = useState<string>('');
  const [documentType, setDocumentType] = useState<string>('PDF');
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [sharingType, setSharingType] = useState<'PUBLIC' | 'INTERNAL' | 'SECRET'>('INTERNAL');
  const [secretAccessEmails, setSecretAccessEmails] = useState<string[]>([]);
  const [newSecretEmail, setNewSecretEmail] = useState('');
  const [cloudStorage, setCloudStorage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const documentService = new DocumentService();
  const [fieldErrors, setFieldErrors] = useState<{ [key: string]: string }>({});

    // Auto-hide error message
  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  // Auto-hide success message
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => setSuccessMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);


  // Helper function to validate ISO date string
  const isValidISODate = (dateString: string | null) => {
    if (!dateString) return false;
    try {
      const date = new Date(dateString);
      // Ensure it's a valid date and in correct ISO format
      return date instanceof Date && 
        !isNaN(date.getTime()) && 
        dateString === date.toISOString();
    } catch {
      return false;
    }
  };

  // Helper to format date to ISO string
  const formatToISO = (dateString: string): string | null => {
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return null;
      // Return full ISO string
      return date.toISOString();
    } catch {
      return null;
    }
  };

  const handleExpiryDateChange = (date: string) => {
    const isoDate = formatToISO(date);
    if (isoDate) {
      setExpiresAt(isoDate);
    } else {
      setExpiresAt('');
      setError('Please enter a valid date');
    }
  };

  const handleAddSecretEmail = () => {
    const email = newSecretEmail.trim();
    if (email && !secretAccessEmails.includes(email)) {
      setSecretAccessEmails([...secretAccessEmails, email]);
      setNewSecretEmail('');
    }
  };
  // Remove email from secret access list
  const handleRemoveSecretEmail = (email: string) => {
    setSecretAccessEmails(secretAccessEmails.filter(e => e !== email));
  };

  // Map UI sharingType to API value
  const sharingTypeApiMap = {
    PUBLIC: 'secure_public',
    INTERNAL: 'secure_internal',
    SECRET: 'secret',
  };

  const validateForm = () => {
    const errors: { [key: string]: string } = {};
    if (!documentName.trim()) errors.documentName = 'Document name is required.';
    if (!file) errors.file = 'File is required.';
    // Only require accessList for secret
    if (sharingType === 'SECRET' && secretAccessEmails.length === 0) {
      errors.secretAccess = 'At least one email is required for secret sharing.';
    }
    return errors;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);
    setFieldErrors({});
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setIsLoading(false);
      return;
    }
    if (!file) {
      setError('File is required.');
      setIsLoading(false);
      return;
    }
    try {
      const formData = new FormData();
      formData.append('file', file);
      // Always send sharingType as required by API
      const apiSharingType = sharingTypeApiMap[sharingType];
      if (!apiSharingType) {
        throw new Error('Invalid sharing type selected.');
      }
      formData.append('sharingType', apiSharingType);
      // Only send accessList for secret
      if (apiSharingType === 'secret') {
        // Build accessList from secretAccessEmails
        const accessListPayload = secretAccessEmails.map(email => ({ email }));
        if (accessListPayload.length === 0) {
          throw new Error('At least one email is required for secret sharing.');
        }
        formData.append('accessList', JSON.stringify(accessListPayload));
      }
      // Only send expires_at if set and valid
      if (expiresAt && isValidISODate(expiresAt)) {
        formData.append('expires_at', expiresAt);
      }
      // --- CloudStorage field ---
      formData.append('CloudStorage', cloudStorage ? 'true' : 'false');
      // Get auth token
      const token = localStorage.getItem('access_token');
      if (!token) throw new Error('No authentication token found');
      // Upload document
      const response = await fetch(getFullUrl('/v1/docs/send-download'), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: formData,
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to upload document');
      }
      // Download HTML file from response
      const html = await response.text();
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
      if (fileInputRef.current) fileInputRef.current.value = '';
      setSecretAccessEmails([]);
      setNewSecretEmail('');
      if (onUploadSuccess) onUploadSuccess({ id: '', fileName: htmlFileName });
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to upload document.';
      setError(errorMessage);
      if (onUploadError) onUploadError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Ensure handleFileChange is defined:
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      const selectedFile = files[0];
      setFile(selectedFile);
      if (!documentName) {
        setDocumentName(selectedFile.name.split('.').slice(0, -1).join('.') || 'Untitled Document');
      }
      setDocumentType(selectedFile.type || '');
    } else {
      setFile(null);
    }
  };

  return (
      <CardWrapper>
        <form className='w-[960px]' onSubmit={handleSubmit} >
              {error ? (
                <div className="bg-red-100 border border-red-400 text-red-700 mt-0 mb-4 px-4 py-2 rounded text-sm flex items-start gap-2">
                  <AlertCircleIcon className="text-red-500 w-5 h-5 mt-[2px]" />
                  <span>{error}</span>
                </div>
              ) : successMessage ? (
                <div className="bg-green-100 border border-green-400 text-green-700 mt-0 mb-4 px-4 py-2 rounded text-sm flex items-start gap-2">
                  <CheckCircle className="text-green-500 w-5 h-5 mt-[2px]" />
                  <span>{successMessage}</span>
                </div>
              ) : null}


          <div className='w-full'>
            <label style={{ marginBottom:'10px',justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16, fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}} htmlFor="documentName" className="block text-sm font-medium text-gray-700">
              Document Name
            </label>
            <input
              style={{marginBottom:'12px', height: '100%', paddingLeft: 12, paddingRight: 12, paddingTop: 8, paddingBottom: 8, borderRadius: 4, outlineOffset: '-1px', justifyContent: 'flex-start', alignItems: 'center', gap: 10, display: 'inline-flex'}}
              type="text"
              id="documentName" 
              value={documentName}
              onChange={(e) => setDocumentName(e.target.value)}
              placeholder="Enter document name"
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
              required
              disabled={isLoading}
            />
            {fieldErrors.documentName && (
              <div className="text-red-600 text-xs mt-1">{fieldErrors.documentName}</div>
            )}
          </div>

            {/* Expiration */}
          <div className="flex gap-4 mb-4">
            <div className="flex-1 w-1/2">
              <label style={{ justifyContent: 'center', marginBottom:'10px', textAlign: 'left', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16, fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}}>
                Expiration (optional)
              </label>
              <DatePicker
                selected={expiresAt ? new Date(expiresAt) : null}
                onChange={(date) => handleExpiryDateChange(date?.toISOString() || '')}
                showTimeSelect
                timeFormat="HH:mm"
                timeIntervals={15}
                dateFormat="yyyy-MM-dd HH:mm"
                placeholderText="YYYY-MM-DD HH:MM"
                className="border w-full h-[36px] border-gray-300 rounded px-[12px] flex-1"
                wrapperClassName="datepicker-wrapper w-full"
                disabled={isLoading}
              />
            </div>

            <div className="flex-1 w-1/2">
              <label style={{
                justifyContent: 'center',
                marginBottom:'10px', 
                textAlign: 'left', 
                display: 'flex', 
                flexDirection: 'column', 
                color: '#404B69', 
                fontSize: 16, 
                fontWeight: '400', 
                letterSpacing: 0.02, 
                wordWrap: 'break-word'
              }}>
                Document Type
              </label>
              <input
                type="text"
                id="documentType"
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                placeholder="e.g., PDF, DOCX, JPG"
                className="border w-full h-[36px] border-gray-300 rounded px-[12px]"
                style={{borderRadius: '4px'}}
                required
                disabled={isLoading}
              />
                {/* <input
                type="datetime-local"
                id="expiresAt"
                value={expiresAt}
                onChange={(e) => handleExpiryDateChange(e.target.value)}
                className="border w-full h-[36px] border-gray-300 rounded px-[12px]"
                style={{borderRadius: '4px'}}
                disabled={isLoading}
              /> */}
            </div>
          </div>
          

            {/* Grant Access to Users or Organizations
          <div>
            <label style={{justifyContent: 'center',marginBottom:'10px', textAlign: 'left', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16  , fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}} htmlFor="documentFile" 
             className="block text-sm font-medium text-gray-700 mb-1">Grant Access to Users or Organizations (optional)</label>
            <div className="flex flex-col gap-2">
              {secretAccessEmails.map((email, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <input
                    type="email"
                    value={email}
                    disabled
                    className="border w-[460px] h-[36px] border-gray-300 rounded px-[12px] py-2 flex-1"
                    style={{ marginBottom: '6px', minWidth: 180, borderRadius: '4px' }}
                  />
                  <button
                    type="button"
                    onClick={() => setSecretAccessEmails(list => list.filter((_, i) => i !== idx))}
                    className="text-red-600 h-[30px] text-xs px-2 border border-red-400 rounded"
                    aria-label="Remove access"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <div className="flex gap-2 items-center">
                <div className="flex-1 w-1/2">
                  <input
                  type="email"
                  value={newSecretEmail}
                  onChange={e => setNewSecretEmail(e.target.value)}
                  placeholder="Add user by email"
                  className="border w-full h-[36px] border-gray-300 rounded px-[12px]"
                  style={{ minWidth: 180, borderRadius: '4px'}}
                  disabled={isLoading}
                />
              </div>
                 <div className="flex-1 w-1/2">
                 <DatePicker
                selected={newSecretEmail ? null : null} // No expiration for new secret emails
                onChange={() => {}} // No change handler for new secret emails
                showTimeSelect
                timeFormat="HH:mm"
                timeIntervals={15}
                dateFormat="yyyy-MM-dd HH:mm"
                placeholderText="YYYY-MM-DD HH:MM"
                className="border w-full h-[36px] border-gray-300 rounded px-[12px] flex-1"
                wrapperClassName="datepicker-wrapper w-full"
                disabled={isLoading}
              />
              </div>          
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddSecretEmail}
                  className="text-green-600 h-[30px] hover:text-green-800 text-xs px-2 border border-green-400 rounded"
                  disabled={isLoading || !newSecretEmail.trim()}
                >
                  Add User
                </button>
              </div>
            </div>
            <div style={{fontSize:12, color:'red', marginBottom:'12px'}} className="text-xs text-gray-500">
              You can add multiple users to grant access. Leave expiration blank for no expiry.
            </div>
          </div> */}
                
          {/* Sharing Type Selector */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Sharing Type</label>
            <div className="flex gap-4" role="radiogroup" aria-label="Select sharing type">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="sharingType"
                  value="PUBLIC"
                  checked={sharingType === 'PUBLIC'}
                  onChange={() => setSharingType('PUBLIC')}
                  className="accent-indigo-600"
                  aria-checked={sharingType === 'PUBLIC'}
                  aria-label="Public (any authenticated user)"
                />
                <span>Public</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="sharingType"
                  value="INTERNAL"
                  checked={sharingType === 'INTERNAL'}
                  onChange={() => setSharingType('INTERNAL')}
                  className="accent-indigo-600"
                  aria-checked={sharingType === 'INTERNAL'}
                  aria-label="Internal (org domain only)"
                />
                <span>Internal</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="sharingType"
                  value="SECRET"
                  checked={sharingType === 'SECRET'}
                  onChange={() => setSharingType('SECRET')}
                  className="accent-indigo-600"
                  aria-checked={sharingType === 'SECRET'}
                  aria-label="Secret (explicit access list)"
                />
                <span>Secret</span>
              </label>
            </div>
          </div>

          {/* Secret Access List Input (only if SECRET) */}
          {sharingType === 'SECRET' && (
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">Access List (Emails)</label>
              <div className="flex gap-2 mb-2">
                <input
                  type="email"
                  value={newSecretEmail}
                  onChange={e => setNewSecretEmail(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); handleAddSecretEmail(); }}}
                  className="w-full md:w-64 p-2 border border-gray-300 rounded-md"
                  placeholder="Enter email and press Enter"
                  aria-label="Add email to access list"
                />
                <button
                  type="button"
                  onClick={handleAddSecretEmail}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-md"
                  aria-label="Add email"
                  disabled={!newSecretEmail.trim()}
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {secretAccessEmails.map(email => (
                  <span key={email} className="flex items-center bg-gray-200 rounded-full px-3 py-1 text-sm">
                    {email}
                    <button
                      type="button"
                      onClick={() => handleRemoveSecretEmail(email)}
                      className="ml-2 text-gray-500 hover:text-red-600 focus:outline-none"
                      aria-label={`Remove ${email}`}
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
              {fieldErrors.secretAccess && (
                <div className="text-red-600 text-xs mt-1">{fieldErrors.secretAccess}</div>
              )}
            </div>
          )}

          {/* Cloud Storage Checkbox */}
          <div className="mb-4 flex items-center gap-2">
            <input
              type="checkbox"
              id="cloudStorage"
              checked={cloudStorage}
              onChange={e => setCloudStorage(e.target.checked)}
              className="accent-indigo-600 w-5 h-5"
              aria-label="Cloud Storage"
              disabled={isLoading}
            />
            <label htmlFor="cloudStorage" className="text-sm font-medium text-gray-700 select-none cursor-pointer">
              Cloud Storage
            </label>
          </div>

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
                height:'250px',
                margin:'auto'
              }}
            >
              {file ? (
                <p style={{ marginTop:'50px', fontSize:'20px', textAlign:'center', alignContent:'center', alignItems:'center'}}>
                  <strong>Selected:</strong> {file.name} ({Math.round(file.size / 1024)} KB)
                </p>
              ) : (
                <>
                  <img
                    src="/Group 22997.svg"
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

            <input
              type="file"
              id="documentFile"
              style={{ display: 'none' }}
              onChange={handleFileChange}
              ref={fileInputRef} 
              multiple 
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || !file}
            className="w-[300px] h-[36px] rounded-[5px] px-[12px] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-indigo-200 border-0"
            style={{
              margin: '20px auto',
              color: 'white',
              backgroundColor: file ? '#8870C9' : '#B7B7B7',
              cursor: file ? 'pointer' : 'not-allowed',
              transition: 'background-color 0.3s ease',
            }}
          >
            {isLoading ? 'Uploading & Encrypting...' : 'Upload and Encrypt Document'}
          </button>
        </form>
      </CardWrapper>
    
  );
};

export default DocumentUploader; 