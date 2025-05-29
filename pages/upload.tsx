import dynamic from 'next/dynamic';

const PdfUploader = dynamic(() => import('../components/PdfUploader'), { ssr: false });

export default function UploadPage() {
  return <PdfUploader />;
} 