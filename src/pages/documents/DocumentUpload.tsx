import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import DocumentUploader from '../../components/DocumentUploader';
import CardWrapper from '../../components/CardWrapper';
import { ChevronLeft, AlertCircle } from 'lucide-react';
import { useUser } from '../../lib/context/UserContext';
import { Helmet } from 'react-helmet';

interface UploadResponse {
  id: string;
  fileName: string;
}

const DocumentUpload = () => {
  const navigate = useNavigate();
  const { user, isLoading } = useUser();

  useEffect(() => {
    if (!isLoading && !user) {
      navigate('/login');
    }
  }, [user, isLoading, navigate]);

  if (isLoading || !user) {
    return <p className="text-center p-4">Loading or redirecting...</p>;
  }

  const handleDocumentUploaded = (data: UploadResponse) => {
    console.log('Document uploaded on page:', data);
    alert('Document uploaded successfully! ID: ' + data.id);
  };

  return (
    <Layout>
    <Helmet>
      <link rel="icon" href="/Untitled design.svg" />
        <title>Sensecure Docs</title>
      </Helmet>
      <CardWrapper>
        <div className="w-full py-[8px] flex justify-between items-center">
          <div className="flex items-center gap-2">
            <span
              onClick={() => navigate(-1)}
              className="inline-flex items-center cursor-pointer"
            >
              <ChevronLeft className='text-indigo-500'/>
            </span>
            <h1 className="text-xl font-semibold text-gray-800">Upload New Documents</h1>
          </div>
        </div>
      </CardWrapper>

      <br />

      <CardWrapper>
        <div>
          <header>
            <div
              style={{
                margin: '5px auto',
                maxWidth: '960px',
                padding: '8px 16px',
                background: '#F3FCFD',
                borderRadius: 5,
                outline: '0.5px #54A9FF solid',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
              }}
            >
              <AlertCircle className="text-[#3390FF] w-5 h-5 mt-1" />
              <div
                style={{
                  color: '#404B69',
                  fontSize: 14,
                  fontWeight: 500,
                  letterSpacing: 0.02,
                  wordWrap: 'break-word',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                Securely upload documents that will be encrypted and stored. You can assign access to other users after upload.
                <span
                  style={{
                    marginTop: 4,
                    fontSize: 12,
                    fontStyle: 'italic',
                    fontWeight: 400,
                  }}
                >
                  Note: Access to this page should be restricted to administrators
                </span>
              </div>
            </div>
          </header>

          <DocumentUploader
            onUploadSuccess={handleDocumentUploaded}
            downloadHtmlAfterUpload={true}
          />
        </div>
      </CardWrapper>
    </Layout>
  );
};

export default DocumentUpload;
