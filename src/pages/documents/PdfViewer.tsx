import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
// import 'pdfjs-dist/web/pdf_viewer.css';
import { authHelpers, withErrorHandling } from '../../helper/backend_helper';
import { DOCUMENT_PATHS, getFullUrl } from '../../utils/api-paths';
import { RequestAccessDialog } from '../../components/ui/RequestAccessDialog';

// Set workerSrc for pdfjs (use the version you have installed)
GlobalWorkerOptions.workerSrc = '//cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
const PdfViewer: React.FC = () => {
  const { documentId } = useParams<{ documentId: string }>();
  // const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pdfContainerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pdf, setPdf] = useState<any>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [showRequestAccess, setShowRequestAccess] = useState(false);

  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!localStorage.getItem('access_token'));
  const [email, setEmail] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [otpRequestTime, setOtpRequestTime] = useState<number | null>(null);

  // Get user info for watermark
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  })();

  const hasFetchedPdf = useRef(false);

  // Security: block right-click, print, save, PrintScreen
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      if (canvasRef.current && canvasRef.current.contains(e.target as Node)) {
        e.preventDefault();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === 'p' || e.key === 's')) {
        e.preventDefault();
        alert('Printing and saving are disabled for this document.');
      }
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        alert('Screenshots are discouraged for this document.');
      }
    };
    document.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Fetch and load PDF
  useEffect(() => {
    const fetchAndLoadPdf = async () => {
      if (!documentId) {
        setError('No documentId specified in URL.');
        setLoading(false);
        return;
      }
      const accessToken = localStorage.getItem('access_token');
      if (!accessToken) {
        setIsAuthenticated(false);
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const url = getFullUrl(DOCUMENT_PATHS.VIEW_WATERMARKED(documentId));
        const response = await fetch(url, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (response.status === 401) {
          // Token expired or invalid, force re-login
          localStorage.removeItem('access_token');
          localStorage.removeItem('user');
          setIsAuthenticated(false);
          setLoading(false);
          return;
        }
        if (response.status === 403) {
          setShowRequestAccess(true);
          setError('You do not have access to this document.');
          setLoading(false);
          return;
        }
        if (!response.ok) {
          setError('Failed to fetch PDF: ' + (await response.text()));
          setLoading(false);
          return;
        }
        const pdfArrayBuffer = await response.arrayBuffer();
        // Defensive: log first few bytes (avoid iteration error)
        const uint8 = new Uint8Array(pdfArrayBuffer);
        const firstBytes = Array.from(uint8.slice(0, 8));
        console.log('PDF ArrayBuffer first bytes:', firstBytes);
        // Defensive: check for %PDF header
        const asString = String.fromCharCode.apply(null, Array.from(uint8.slice(0, 4)));
        if (asString !== '%PDF') {
          setError('The file fetched is not a valid PDF.');
          setLoading(false);
          return;
        }
        try {
          const loadedPdf = await getDocument({ data: pdfArrayBuffer }).promise;
          setPdf(loadedPdf);
          setNumPages(loadedPdf.numPages);
          setPageNum(1);
          setLoading(false);
        } catch (pdfjsErr) {
          console.error('PDF.js failed to load PDF:', pdfjsErr);
          setError('PDF.js failed to load PDF. See console for details.');
          setLoading(false);
        }
      } catch (err) {
        console.error('Failed to fetch or process PDF:', err);
        setError('Failed to load PDF. See console for details.');
        setLoading(false);
      }
    };
    if (isAuthenticated && !hasFetchedPdf.current) {
      fetchAndLoadPdf();
      hasFetchedPdf.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId, isAuthenticated]);

  // Hide PDF container during print
  useEffect(() => {
    const handleBeforePrint = () => {
      if (pdfContainerRef.current) {
        pdfContainerRef.current.style.display = 'none';
      }
    };
    const handleAfterPrint = () => {
      if (pdfContainerRef.current) {
        pdfContainerRef.current.style.display = '';
      }
    };
    window.addEventListener('beforeprint', handleBeforePrint);
    window.addEventListener('afterprint', handleAfterPrint);
    return () => {
      window.removeEventListener('beforeprint', handleBeforePrint);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, []);

  const renderTaskRef = useRef<any>(null);
  // Render current page
  useEffect(() => {
    const renderPage = async () => {
      if (!pdf || !canvasRef.current) return;
      setLoading(true);
      try {
        if (pageNum < 1 || pageNum > numPages) {
          setError('Page number out of bounds.');
          setLoading(false);
          return;
        }
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale: 1.5, rotation: page.rotate });
        const canvas = canvasRef.current;
        if (!canvas) {
          setError('Canvas not available for rendering.');
          setLoading(false);
          return;
        }
        const context = canvas.getContext('2d');
        if (!context) {
          setError('Could not get 2D context from canvas.');
          setLoading(false);
          return;
        }
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        const renderContext = {
          canvasContext: context,
          viewport,
        };
        // Cancel previous render task if any
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
        }
        const renderTask = page.render(renderContext);
        renderTaskRef.current = renderTask;
        await renderTask.promise;
        setLoading(false);
      } catch (renderErr) {
        if (renderErr && (renderErr as any).name === 'RenderingCancelledException') {
          // Ignore cancelled renders
          return;
        }
        console.error('Failed to render PDF page:', renderErr);
        setError('Failed to render PDF page. See console for details.');
        setLoading(false);
      }
    };
    if (pdf && canvasRef.current) renderPage();
    // Cleanup: cancel render if effect re-runs
    return () => {
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }
    };
  }, [pdf, pageNum, numPages]);

  // OTP resend logic
  const canResendOTP = !otpRequestTime || (Date.now() - otpRequestTime) > 60000;

  // Handlers for login/otp
  const handleRequestOTP = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFormLoading(true);
    try {
      const result = await withErrorHandling(authHelpers.requestOtp(email));
      if (result.success) {
        setOtpSent(true);
        setOtpRequestTime(Date.now());
        setError(null);
      } else {
        throw new Error('Failed to send OTP');
      }
    } catch (e) {
      setError((e instanceof Error ? e.message : String(e)) || 'Unexpected error');
    } finally {
      setFormLoading(false);
    }
  };

  const handleVerifyOTP = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFormLoading(true);
    try {
      const result = await withErrorHandling(authHelpers.verifyOtp(email, otpToken));
      if (result.accessToken && result.user) {
        localStorage.setItem('access_token', result.accessToken);
        localStorage.setItem('user', JSON.stringify(result.user));
        setIsAuthenticated(true);
        setOtpSent(false);
        setOtpToken('');
        setEmail('');
        setError(null);
      } else {
        throw new Error('Login failed, invalid response');
      }
    } catch (e) {
      setError((e instanceof Error ? e.message : String(e)) || 'Unexpected error');
    } finally {
      setFormLoading(false);
    }
  };

  const handleRequestSent = () => {
    setError('Access request sent successfully. Waiting for document owner to approve your access request.');
  };

  // Overlay for screenshot deterrence
  const overlayStyle: React.CSSProperties = {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  };

  // Render login/otp UI if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
          <img src="/Sensecure_Horizontal Logo_SVG.svg" alt="Sensecure Logo" className="mx-auto h-16 mb-4" />
          {error && <p className="bg-red-100 text-red-700 p-3 rounded mb-4">{error}</p>}
          {!otpSent ? (
            <form onSubmit={handleRequestOTP}>
              <h1 className="text-2xl font-bold mb-6 text-center text-indigo-600">Login</h1>
              <label htmlFor="email" className="block text-lg font-medium text-gray-700 mb-2 text-center">
                Enter your Email
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="example@example.com"
                className="w-full px-4 py-2 border rounded-lg bg-gray-100 mb-4 focus:outline-none"
              />
              <button
                type="submit"
                disabled={formLoading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50"
              >
                {formLoading ? 'Sending...' : 'Send Login Code'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOTP}>
              <label htmlFor="otp" className="block text-lg font-medium text-gray-700 mb-2 text-center mt-4">
                Enter Login Code
              </label>
              <input
                type="text"
                id="otp"
                value={otpToken}
                onChange={(e) => setOtpToken(e.target.value)}
                required
                maxLength={6}
                placeholder="6-digit code"
                className="w-full px-4 py-2 border rounded-lg bg-gray-100 mb-4 focus:outline-none"
              />
              <p className="text-sm text-gray-500 mb-4 text-center">
                Check your email for the login code. {!canResendOTP && 'You can request a new code in 1 minute.'}
              </p>
              <button
                type="submit"
                disabled={formLoading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2 px-4 rounded disabled:opacity-50 mb-2"
              >
                {formLoading ? 'Verifying...' : 'Verify Code'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setOtpToken('');
                  setError(null);
                }}
                className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-2 px-4 rounded"
              >
                Use Different Email
              </button>
            </form>
          )}
          <p className="mt-6 text-center text-sm text-gray-600">
            ** A login code will be sent to your email address. **
          </p>
        </div>
      </div>
    );
  }

  // Render PDF viewer if authenticated
  return (
    <div className="container mx-auto px-4 py-8">
      {error === 'You do not have access to this document.' ? (
        <div className="flex flex-col items-center justify-center min-h-[200px]">
          <div className="bg-red-100 text-red-700 p-4 rounded mb-4 text-center">
            <strong>{error}</strong>
          </div>
          <button
            onClick={() => window.history.back()}
            className="px-4 py-2 bg-gray-600 text-white text-sm rounded-md hover:bg-gray-700"
            aria-label="Go back"
          >
            Back
          </button>
        </div>
      ) : (
        <div ref={pdfContainerRef} className="bg-white p-8 rounded-lg shadow-md w-full max-w-2xl relative hide-on-print">
          {/* Logo at the top */}
          <div className="flex justify-center items-center mb-6">
            <img
              src="/Sensecure_Horizontal Logo_SVG.svg"
              alt="Sensecure Logo"
              className="h-16 w-auto"
            />
          </div>
          <h2 className="text-2xl font-bold mb-4 text-center text-indigo-600">Secure PDF Document</h2>
          <div style={{ position: 'relative', width: '100%' }}>
            <canvas ref={canvasRef} id="pdf-canvas" className="w-full border rounded" />
            <div id="pdf-overlay" style={overlayStyle}></div>
            {loading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-white bg-opacity-80 z-10">
                <span className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></span>
                <span className="text-indigo-600">Loading PDF...</span>
              </div>
            )}
            {error && (
              <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-80 z-10">
                <div className="bg-red-100 text-red-700 p-3 rounded text-center">{error}</div>
              </div>
            )}
          </div>
          {/* Navigation and watermark info only if PDF is loaded and no error */}
          {!loading && !error && pdf && (
            <>
              <div className="flex items-center justify-center gap-4 mt-4">
                <button
                  onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                  disabled={pageNum <= 1}
                  className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 disabled:opacity-50"
                  aria-label="Previous page"
                >
                  &lt; Prev
                </button>
                <span className="text-gray-700">
                  Page {pageNum} of {numPages}
                </span>
                <button
                  onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
                  disabled={pageNum >= numPages}
                  className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300 disabled:opacity-50"
                  aria-label="Next page"
                >
                  Next &gt;
                </button>
              </div>
              <div className="mt-4 text-gray-500 text-sm text-center" id="watermark-info">
                {user && (user.email || user.id)
                  ? `This document is watermarked for: ${user.email || user.id}`
                  : 'This document is watermarked for your account.'}
              </div>
            </>
          )}
        </div>
      )}
      <RequestAccessDialog
        isOpen={showRequestAccess}
        onClose={() => setShowRequestAccess(false)}
        documentId={documentId || ''}
        documentName={''}
        onRequestSent={handleRequestSent}
      />
    </div>
  );
};

export default PdfViewer; 