import React, { useEffect, useState, ChangeEvent, FormEvent } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { Card, CardHeader, CardTitle, CardContent } from '../src/components/ui/card';
import { Button } from '../src/components/ui/button';
import { Alert, AlertDescription } from '../src/components/ui/alert';
// import { Badge } from '@/components/ui/badge';
import { UploadCloud, FileText, Loader2 } from 'lucide-react';

const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={
          `block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition disabled:bg-gray-100 disabled:cursor-not-allowed ${className || ''}`
        }
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

const PdfUploader: React.FC = () => {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [password, setPassword] = useState<string>('');
  const [username, setUsername] = useState<string>('');
  const [allowedUsers, setAllowedUsers] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [messages, setMessages] = useState<string[]>([]);
  const [uploadedId, setUploadedId] = useState<string | null>(null);

  // Set up the worker using a Blob in useEffect
  useEffect(() => {
    if (typeof window !== 'undefined') {
      fetch('/pdf.worker.min.js')
        .then(res => res.text())
        .then(workerSrc => {
          const blob = new Blob([workerSrc], { type: 'application/javascript' });
          const workerUrl = URL.createObjectURL(blob);
          pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
        });
    }
  }, []);

  // Automatically download the HTML file after upload
  useEffect(() => {
    const downloadHtml = async (id: string) => {
      const res = await fetch(`/api/html/${id}`);
      const html = await res.text();
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `encrypted_image_${id}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };
    if (uploadedId) {
      downloadHtml(uploadedId);
      setUploadedId(null); // Reset so it doesn't trigger again
    }
  }, [uploadedId]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      setPdfFile(file);
      setMessages(['PDF selected. Ready to process.']);
    } else {
      setPdfFile(null);
      setMessages(['Please select a valid PDF file.']);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!pdfFile || !password || !username) {
      setMessages(['Please select a PDF, enter a password, and specify a username.']);
      return;
    }

    setIsProcessing(true);
    setMessages([`Processing '${pdfFile.name}'...`]);

    try {
      const fileReader = new FileReader();
      fileReader.onload = async function() {
        if (!this.result) {
          setMessages(['Failed to read PDF file.']);
          setIsProcessing(false);
          return;
        }

        const typedArray = new Uint8Array(this.result as ArrayBuffer);
        const loadingTask = pdfjsLib.getDocument({ data: typedArray });
        const pdf = await loadingTask.promise;
        
        setMessages(prev => [...prev, `PDF loaded. Number of pages: ${pdf.numPages}`]);

        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          setMessages(prev => [...prev, `Processing page ${pageNum}...`]);
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale: 1.5 });

          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          if (!context) {
            setMessages(prev => [...prev, `Failed to get canvas context for page ${pageNum}.`]);
            continue;
          }
          canvas.height = viewport.height;
          canvas.width = viewport.width;

          await page.render({ canvasContext: context, viewport: viewport }).promise;
          
          const imageDataUrl = canvas.toDataURL('image/png');
          const base64ImageData = imageDataUrl.split(',')[1];

          const payload = {
            name: `${pdfFile.name}_page_${pageNum}.png`,
            username: username,
            password: password,
            fileData: base64ImageData,
            type: 'image/png',
            allowedUsers: allowedUsers.split(',').map(u => u.trim()).filter(u => u),
          };

          setMessages(prev => [...prev, `Uploading page ${pageNum}...`]);
          const response = await fetch('/api/encrypt', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });

          const result = await response.json();
          if (response.ok) {
            setMessages(prev => [...prev, `Page ${pageNum} uploaded successfully. ID: ${result.id}`]);
            setUploadedId(result.id); // Trigger download
          } else {
            setMessages(prev => [...prev, `Error uploading page ${pageNum}: ${result.error || 'Unknown error'}`]);
          }
        }
        setMessages(prev => [...prev, 'All pages processed.']);
      };

      fileReader.onerror = function() {
        setMessages(['Error reading file.']);
        setIsProcessing(false);
      };
      
      fileReader.readAsArrayBuffer(pdfFile);

    } catch (error) {
      console.error('Error processing PDF:', error);
      setMessages(prev => [...prev, `Error processing PDF: ${error instanceof Error ? error.message : String(error)}`]);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white font-sans flex items-center justify-center py-10">
      <Card className="max-w-xl w-full mx-auto shadow-2xl rounded-2xl border border-gray-200 bg-white/90 p-0 animate-fade-in">
        <CardHeader className="sticky top-0 z-10 bg-white/90 rounded-t-2xl border-b border-gray-100 flex flex-col gap-1 px-8 py-6">
          <div className="flex items-center gap-3">
            <UploadCloud className="w-7 h-7 text-indigo-500" />
            <div>
              <CardTitle className="text-2xl font-bold tracking-tight">Upload & Encrypt PDF</CardTitle>
              <div className="text-gray-500 text-base font-normal mt-1">Upload and encrypt your PDF. Each page becomes an encrypted image.</div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-8 py-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div>
                <label htmlFor="pdfFile" className="block text-sm font-medium text-gray-700 mb-1">Select PDF</label>
                <Input
                  type="file"
                  id="pdfFile"
                  accept=".pdf"
                  onChange={handleFileChange}
                  disabled={isProcessing}
                  className="file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-700 file:font-semibold file:cursor-pointer"
                />
              </div>
              <div>
                <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                <Input
                  type="text"
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isProcessing}
                  required
                  placeholder="Enter your username"
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">Encryption Password</label>
                <Input
                  type="password"
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isProcessing}
                  required
                  placeholder="Enter a strong password"
                />
              </div>
              <div>
                <label htmlFor="allowedUsers" className="block text-sm font-medium text-gray-700 mb-1">Allowed Users (comma-separated)</label>
                <Input
                  type="text"
                  id="allowedUsers"
                  value={allowedUsers}
                  onChange={(e) => setAllowedUsers(e.target.value)}
                  disabled={isProcessing}
                  placeholder="user1,user2,user3"
                />
              </div>
            </div>
            <Button type="submit" disabled={isProcessing || !pdfFile} className="w-full flex items-center justify-center gap-2 font-semibold bg-indigo-600 hover:bg-indigo-700">
              {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />} {isProcessing ? 'Processing...' : 'Upload and Encrypt'}
            </Button>
          </form>
          <div className="mt-8 space-y-2">
            {messages.map((msg, idx) => (
              <Alert key={idx} className="flex items-center gap-2 text-sm">
                <FileText className="w-4 h-4 text-indigo-400" />
                <AlertDescription>{msg}</AlertDescription>
              </Alert>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PdfUploader; 