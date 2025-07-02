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
  const [accessList, setAccessList] = useState<AccessEntry[]>([]);
  const [newAccessEmail, setNewAccessEmail] = useState('');
  const [newAccessExpiresAt, setNewAccessExpiresAt] = useState('');
  const [newOrgAccessExpiresAt, setNewOrgAccessExpiresAt] = useState('');
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const handleAccessExpiryDateChange = (date: string) => {
    const isoDate = formatToISO(date);
    if (isoDate) {
      setNewAccessExpiresAt(isoDate);
    } else {
      setNewAccessExpiresAt('');
      setError('Please enter a valid expiry date');
    }
  };
  const handleOrgAccessExpiryDateChange = (date: string) => {
    const isoDate = formatToISO(date);
    if (isoDate) {
      setNewOrgAccessExpiresAt(isoDate);
    } else {
      setNewOrgAccessExpiresAt('');
      setError('Please enter a valid organization expiry date');
    }
  };

  const handleAddAccess = () => {
    if (newAccessEmail && !newAccessEmail.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }

    const isUser = !!newAccessEmail;
    const expiresAt = isUser ? newAccessExpiresAt : newOrgAccessExpiresAt;

    if (expiresAt && !isValidISODate(expiresAt)) {
      setError('Please enter a valid expiry date');
      return;
    }


  const newEntry: AccessEntry = {
    ...(isUser ? { email: newAccessEmail } : { organizationId: selectedOrg }),
    expiresAt: expiresAt ? expiresAt : null
  };

    setAccessList([...accessList, newEntry]);
    setNewAccessEmail('');
    setNewAccessExpiresAt('');
    setNewOrgAccessExpiresAt('');
    setSelectedOrg('');
    setError(null);
  };

  // Fetch organizations
  useEffect(() => {
    const fetchOrganizations = async () => {
      try {
        const response = await fetch(getFullUrl(ORGANIZATION_PATHS.MY_MEMBERSHIPS), {
          headers: getAuthHeaders(),
        });
        if (!response.ok) throw new Error('Failed to fetch organizations');
        const data = await response.json();
        setOrganizations(data);
      } catch (err) {
        console.error('Error fetching organizations:', err);
      }
    };
    fetchOrganizations();
  }, []);

    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
      const files = event.target.files;
      if (files && files.length > 0) {
        const selectedFile = files[0]; // You can loop over files if needed
        setFile(selectedFile);
        if (!documentName) {
          setDocumentName(selectedFile.name.split('.').slice(0, -1).join('.') || 'Untitled Document');
        }
        setDocumentType(selectedFile.type || '');
      } else {
        setFile(null);
      }
    };


  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Reset states
    setError(null);
    setSuccessMessage(null);

    // Validate inputs
    if (!file) {
      setError('Please select a file to upload.');
      return;
    }

    if (!documentName.trim()) {
      setError('Please enter a document name.');
      return;
    }

    if (expiresAt && !isValidISODate(expiresAt)) {
      setError('Please enter a valid expiry date for the document.');
      return;
    }

    setIsLoading(true);

    try {
      // Format access list according to API format
      const accessListPayload = accessList.map(entry => {
        if (entry.email) {
          return {
            email: entry.email,
            expires_at: isValidISODate(entry.expiresAt) ? entry.expiresAt : null
          };
        } else if (entry.organizationId) {
          return {
            organizationId: entry.organizationId,
            expires_at: null // Organizations always have null expiry
          };
        }
        return null;
      }).filter(Boolean);
      
      const formData = new FormData();
      formData.append('file', file);
      formData.append('accessList', JSON.stringify(accessListPayload));
      
      // Handle expires_at: must be either valid ISO date string or null
      if (expiresAt && isValidISODate(expiresAt)) {
        formData.append('expires_at', expiresAt);
      } else {
        formData.append('expires_at', null as any); // Send as actual null value
      }
      
      // Get auth token
      const token = localStorage.getItem('access_token');
      if (!token) {
        throw new Error('No authentication token found. Please log in again.');
      }

      const response = await fetch(getFullUrl('/v1/docs/send-download'), {
        method: 'POST',
        body: formData,
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        if (errorData?.message) {
          // Try to parse the validation error message if it exists
          try {
            const validationErrors = JSON.parse(errorData.message);
            const errorMessages = validationErrors
              .map((err: any) => {
                if (err.constraints) {
                  return Object.values(err.constraints)[0];
                }
                return null;
              })
              .filter(Boolean)
              .join(', ');
            throw new Error(errorMessages || errorData.message);
          } catch {
            throw new Error(errorData.message);
          }
        }
        throw new Error('Failed to upload document');
      }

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
      setAccessList([]);
      setNewAccessEmail('');
      setNewAccessExpiresAt('');
      setSelectedOrg('');
      if (onUploadSuccess) onUploadSuccess({ id: '', fileName: htmlFileName });
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to upload document.';
      setError(errorMessage);
      if (onUploadError) onUploadError(errorMessage);
    } finally {
      setIsLoading(false);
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
          

            {/* Grant Access to Users or Organizations*/}
          <div>
            <label style={{justifyContent: 'center',marginBottom:'10px', textAlign: 'left', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16  , fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}} htmlFor="documentFile" 
             className="block text-sm font-medium text-gray-700 mb-1">Grant Access to Users or Organizations (optional)</label>
            <div className="flex flex-col gap-2">
              {accessList.map((entry, idx) => (
                <div key={idx} className="flex flex-col gap-1">
                <div className="flex gap-2 items-center">
                  {entry.email ? (
                    <input
                      type="email"
                      value={entry.email}
                      disabled
                      className="border w-[460px] h-[36px] border-gray-300 rounded px-[12px] py-2 flex-1"
                      style={{ marginBottom: '6px', minWidth: 180, borderRadius: '4px' }}
                    />
                  ) : (
                    <input
                      type="text"
                      value={organizations.find(org => org.id === entry.organizationId)?.name || 'Unknown Organization'}
                      disabled
                      className="border w-[460px] h-[36px] border-gray-300 rounded px-[12px] py-2 flex-1"
                      style={{ marginBottom: '6px', minWidth: 180, borderRadius: '4px' }}
                    />
                  )}
                  <input
                    type="datetime-local"
                    value={
                      entry.expiresAt
                        ? new Date(entry.expiresAt).toISOString().slice(0, 16)
                        : ''
                    }
                    disabled
                    className="border w-[460px] h-[36px] border-gray-300 rounded px-[12px] flex-1"
                    style={{ marginBottom: '6px', minWidth: 180, borderRadius: '4px' }}
                  />
                </div>
                
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setAccessList(list => list.filter((_, i) => i !== idx))}
                    className="text-red-600 h-[30px] text-xs px-2 border border-red-400 rounded"
                    aria-label="Remove access"
                  >
                    Remove
                  </button>
                </div>
              </div>
              ))}
              <div className="flex gap-2 items-center">
                <div className="flex-1 w-1/2">
                  <input
                  type="email"
                  value={newAccessEmail}
                  onChange={e => setNewAccessEmail(e.target.value)}
                  placeholder="Add user by email"
                  className="border w-full h-[36px] border-gray-300 rounded px-[12px]"
                  style={{ minWidth: 180, borderRadius: '4px'}}
                  disabled={isLoading}
                />
              </div>
                 <div className="flex-1 w-1/2">
                 <DatePicker
                selected={newAccessExpiresAt ? new Date(newAccessExpiresAt) : null}
                onChange={(date) => handleAccessExpiryDateChange(date?.toISOString() || '')}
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
                  onClick={handleAddAccess}
                  className="text-green-600 h-[30px] hover:text-green-800 text-xs px-2 border border-green-400 rounded"
                  disabled={isLoading || !newAccessEmail}
                >
                  Add User
                </button>
              </div>

              {/* Select organization  */}
              {organizations.length > 0 && (
                <>
                <div className="flex gap-2 items-center mt-2">
                  <div className="flex-1 w-1/2">
                      <select
                          value={selectedOrg}
                          onChange={e => setSelectedOrg(e.target.value)}
                          className="border w-full h-[36px] border-gray-300 rounded px-[12px] flex-1"
                          style={{ minWidth: 180, borderRadius: '4px' }}
                          disabled={isLoading}
                        >
                          <option value="">Select an organization</option>
                          {organizations.map(org => (
                            <option key={org.id} value={org.id}>{org.name}</option>
                          ))}
                        </select>
                  </div>
                  <div className="flex-1 w-1/2">
                        <DatePicker
                          selected={newOrgAccessExpiresAt ? new Date(newOrgAccessExpiresAt) : null}
                          onChange={(date) => handleOrgAccessExpiryDateChange(date?.toISOString() || '')}
                          showTimeSelect
                          timeFormat="HH:mm"
                          timeIntervals={15}
                          dateFormat="yyyy-MM-dd HH:mm"
                          placeholderText="YYYY-MM-DD HH:MM"
                          className="border w-full h-[36px] border-gray-300 rounded px-[12px] flex-1"
                          wrapperClassName="datepicker-wrapper w-full"
                          disabled={isLoading}
                        />
                    {/* <input
                    type="datetime-local"
                    value={newAccessExpiresAt}
                    onChange={e => handleAccessExpiryDateChange(e.target.value)}
                    className="border w-[400px] h-[36px] border-gray-300 rounded px-[12px] flex-1"
                    style={{ marginLeft: '8px', minWidth: 180, borderRadius: '4px' }}
                    disabled={isLoading} /> */}
                  </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleAddAccess}
                      className="text-green-600 h-[30px] hover:text-green-800 text-xs px-2 border border-green-400 rounded"
                      disabled={isLoading || !selectedOrg}
                    >
                      Add Organization
                    </button>
                  </div>
                  </>
                )} 
            </div>
            <div style={{fontSize:12, color:'red', marginBottom:'12px'}} className="text-xs text-gray-500">
              You can add multiple users or organizations to grant access. Leave expiration blank for no expiry.
            </div>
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