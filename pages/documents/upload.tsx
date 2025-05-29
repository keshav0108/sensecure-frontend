import React from 'react';
import { NextPage } from 'next';
import Head from 'next/head';
import Layout from '../../components/Layout';
import DocumentUploader from '../../components/DocumentUploader';
import { useRouter } from 'next/router';
import { useUser } from '../../components/useUser';
import CardWrapper from 'components/Cardwrapper';
import { ChevronLeft } from 'lucide-react';

const UploadDocumentPage: NextPage = () => {
  const router = useRouter();
  const { user, loading } = useUser();

  React.useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
      return;
    }
    // If you want to restrict to admin, add a check here. (Removed admin-only restriction)
  }, [user, loading, router]);

  if (loading || !user) {
    return <p className="text-center p-4">Loading or redirecting...</p>;
  }

  const handleDocumentUploaded = (data: { id: string; [key: string]: unknown }) => {
    console.log('Document uploaded on page:', data);
    alert('Document uploaded successfully! ID: ' + data.id);
  };

  return (
    <Layout>
      <Head>
        <title>Upload New Document</title>
        <meta name="description" content="Upload new documents securely to the system." />
      </Head>
      <CardWrapper>
                <span style={{width: 20, height: 20, position: 'relative'}} onClick={() => router.back()} className="inline-flex items-center gap-1 px-2 py-[2px] rounded text-xs ">
                  <ChevronLeft style={{color: '#707070'}} className="w-4 h-10 " />
                </span>
                <div style={{flexDirection: 'column', justifyContent: 'flex-start', alignItems: 'flex-start', gap: 8, display: 'inline-flex', marginLeft:'8px'}}>
                <div style={{justifyContent: 'flex-start', alignItems: 'center', gap: 12, display: 'inline-flex'}}>
                    <div style={{justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#707070', fontSize: 20, fontWeight: '500', wordWrap: 'break-word'}}>Upload New Documents </div>
                </div>
                  </div>
      </CardWrapper>
      {/* <header className="mb-8"> */}
        {/* <h1 className="text-3xl font-bold text-gray-800">Upload New Document</h1> */}
        {/* <p className="text-gray-600">
          Securely upload documents that will be encrypted and stored.
          You can assign access to other users after upload.
        </p>
      </header>
      
      <DocumentUploader onUploadSuccess={handleDocumentUploaded} downloadHtmlAfterUpload={true} /> */}
      <CardWrapper>
        <div className="flex flex-col gap-6">
          <header>
          <div style={{ marginBottom:'12px', width:'930px', padding:'10px', background: '#F3FCFD', borderRadius: 5, outline: '0.50px #54A9FF solid', outlineOffset: '-0.50px', alignItems: 'center', display: 'inline-flex'}} >
              <div className='px-[8px]' data-icons_all="Alert Filled" style={{width: 20, height: 20, position: 'relative'}}>
                  <div style={{width: 20, height: 20, left: 0, top: 0, position: 'absolute'}}>
                      <div style={{width: 20, height: 20, left: 0, top: 0, position: 'absolute'}} />
                      <div style={{width: 15.40, height: 15.40, left: 2.50, top: 2.50, position: 'absolute', background: '#3390FF'}} />
                  </div>
              </div>
              <div style={{flex: '1 1 0', justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 14, fontWeight: '500', letterSpacing: 0.02, wordWrap: 'break-word'}} >Securely upload documents that will be encrypted and stored. You can assign access to other users after upload.
                <span style={{flex: '1 1 0', justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 12, fontStyle: 'italic', fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}}>Note: Access to this page should be restricted to administrators</span>
              </div>
          </div>
            {/* <p className="text-gray-600 w-full">
              Securely upload documents that will be encrypted and stored.
              You can assign access to other users after upload.
            </p> */}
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

export default UploadDocumentPage; 