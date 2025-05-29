import React, { Suspense, lazy } from 'react';

// Lazy load the PdfUploader component
const PdfUploader = lazy(() => import('../components/PdfUploader'));

export default function UploadPage() {
  return (
    <Suspense fallback={<div>Loading PDF uploader...</div>}>
      <PdfUploader />
    </Suspense>
  );
}