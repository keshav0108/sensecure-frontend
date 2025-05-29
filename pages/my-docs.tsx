import { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { Button } from '../src/components/ui/button';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '../src/components/ui/card';

// import {  TableRow, TableCell } from '@/components/ui/table';
import { Alert, AlertTitle, AlertDescription } from '../src/components/ui/alert';
// import { Badge } from '@/components/ui/badge';
import { Plus, FileText, AlertTriangle, FolderOpen, Settings, FileWarning } from 'lucide-react';
// import CardWrapper from 'components/Cardwrapper';
import CardWrapper from '../components/Cardwrapper';
import { useUser } from '../src/lib/context/UserContext';
import { OnboardingModal } from '../components/OnboardingModal';
import { documentHelpers, withErrorHandling } from '../src/helper/backend_helper';
import type { DocumentMetadata } from '../src/helper/backend_helper';
import React from 'react';

interface Document {
  id: string;
  name: string;
  type: string;
  status?: string;
  created_at?: string;
  expires?: string | null;
  last_access?: string | null;
}

// const SkeletonRow = () => (
//   <TableRow>
//     <TableCell className="animate-pulse bg-gray-100 h-6 rounded" colSpan={4}></TableCell>
//   </TableRow>
// );

// My Docs page: lists documents uploaded by the logged-in user.
// - Fetches from /api/my-docs
// - Shows upload button, table of docs, and share/delete actions for each doc 
const MyDocsPage = () => {
  const { showOnboarding, setShowOnboarding, refreshProfile, profile } = useUser();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showNotification, setShowNotification] = useState(true);

  const fetchMyDocuments = async () => {
    setLoading(true);
    try {
      const documents = await withErrorHandling(documentHelpers.getMyDocuments());
      setDocuments(documents);
    } catch (error) {
      console.error('Error fetching documents:', error);
      setError('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyDocuments();
  }, []);

  // Find documents expiring in the next 3 days
  const expiringDocs = documents.filter(
    (doc) => doc.expires && new Date(doc.expires) < new Date(Date.now() + 4 * 24 * 60 * 60 * 1000)
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-white font-sans">
      <Layout>
        {/* Onboarding Modal */}
        {showOnboarding && !profile && (
          <OnboardingModal
            isOpen={true}
            onComplete={() => {
              setShowOnboarding(false);
              refreshProfile();
            }}
            onClose={() => setShowOnboarding(false)}
          />
        )}
        <CardWrapper >
        <div style={{width: '100%', height: '36px', background: 'white', borderRadius: 16, justifyContent: 'space-between', alignItems: 'center', display: 'inline-flex'}}>
              <div style={{justifyContent: 'flex-start', alignItems: 'flex-start', gap: 12, display: 'flex'}}>
                  {/* <div data-icons_all="Left Arrow" style={{width: 20, height: 20, position: 'relative'}}>
                      <div style={{width: 16, height: 7.99, left: 13.99, top: 2, position: 'absolute', transform: 'rotate(90deg)', transformOrigin: 'top left', background: '#707070'}} />
                  </div> */}
                  <div style={{ width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <FileText size={20} color="#707070" />
                  </div>

                  <div style={{flexDirection: 'column', justifyContent: 'flex-start', alignItems: 'flex-start', gap: 8, display: 'inline-flex'}}>
                      <div style={{justifyContent: 'flex-start', alignItems: 'center', gap: 12, display: 'inline-flex'}}>
                          <div style={{justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#707070', fontSize: 20, fontWeight: '500', wordWrap: 'break-word'}}>My Documents</div>
                      </div>
                  </div>
              </div>
              <div data-button-type="Secondary" data-dimension="Short thin with icon and text" data-has-icon="true" style={{height: 20, paddingLeft: 20, paddingRight: 20, paddingTop: 8, paddingBottom: 8, borderRadius: 3, outline: '1px #46A04A solid', outlineOffset: '-1px', justifyContent: 'center', alignItems: 'center', gap: 8, display: 'flex'}}>
                  {/* <div data-icons_all="Add Icon Unfilled" style={{width: 20, height: 20, justifyContent: 'center', alignItems: 'center', gap: 10, display: 'flex'}}>
                      <div style={{width: 8, height: 8, position: 'relative'}}>
                          <div style={{width: 8, height: 8, left: 0, top: 0, position: 'absolute'}} />
                          <div style={{width: 6.51, height: 6.51, left: 0.75, top: 0.75, position: 'absolute', background: '#46A04A'}} />
                      </div>
                      <div style={{ borderRadius: 9999, border: '1.07px #46A04A solid'}} />
                  </div> */}
                  <button style={{color: '#46A04A', fontSize: 14 , fontWeight: '500', letterSpacing: 0.02, wordWrap: 'break-word', justifyContent:'center', alignItems:'center', background:'none', border:'none'}}><Link style={{color:'#46A04A', textDecoration:'none'}} to="/documents/upload"> Upload New</Link></button>
              </div>
          </div>
        </CardWrapper>
        <CardWrapper>
        <Card style={{border:'none'}} className="max-w-3xl w-full mx-auto shadow-2xl rounded-2xl bg-white/90 p-0 animate-fade-in">
          {/* <CardHeader className="sticky top-0 z-10 bg-white/90 rounded-t-2xl border-b border-gray-100 flex flex-col gap-1 px-8 py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="w-7 h-7 text-indigo-500" />
                <div>
                  <CardTitle className="text-2xl font-bold tracking-tight">My Documents</CardTitle>
                </div>
              </div>
              <Button asChild size="sm" variant="default" className="font-semibold gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700">
                <Link href="/documents/upload"><Plus className="w-4 h-4" /> Upload New</Link>
              </Button>
            </div>
          </CardHeader> */}
          <CardContent  className="px-0 py-0">
            {/* Expiring documents notification */}
            {showNotification && expiringDocs.length > 0 && (
              <Alert className="mb-8 flex items-center justify-between rounded-xl shadow border-l-4 border-yellow-400 bg-yellow-50">
                <div className="flex items-center gap-3">
                  <FileWarning className="w-6 h-6 text-yellow-500" />
                  <div>
                    <AlertTitle className="font-bold">Expiring Soon</AlertTitle>
                    <AlertDescription className="text-sm">
                      {expiringDocs.length} document(s) will expire in the next 3 days!
                    </AlertDescription>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setShowNotification(false)} aria-label="Dismiss notification">
                  ×
                </Button>
              </Alert>
            )}
            <div className="overflow-x-auto">
              {loading ? (
                <div  className="flex flex-col gap-4 px-6 py-8">
                  {[...Array(3)].map((_, i) => (
                    <Card style={{border:'none'}} key={i} className="animate-pulse bg-gray-100 h-24" />
                  ))}
                </div>
              ) : error ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <AlertTriangle className="w-12 h-12 text-red-400 mb-4" />
                  <Alert style={{border:'none'}} variant="destructive" className="mb-4 max-w-md mx-auto">
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                </div>
              ) : documents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <FolderOpen className="w-16 h-16 text-indigo-200 mb-4" />
                  <div className="text-lg text-gray-500 mb-2 font-semibold">No documents uploaded yet.</div>
                  <div className="text-gray-400 mb-6">Start by uploading your first document.</div>
                  <Button asChild size="sm" variant="default" className="font-semibold gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700">
                    <Link to="/documents/upload"><Plus className="w-4 h-4" /> Upload New</Link>
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-5 px-6 py-8">
                  {documents.map((doc) => (
                    <Card style={{ border: 'none', borderBottom: '0.5px solid #E5E7EB', borderRadius:'0px' }} key={doc.id} className="shadow-sm py-[8px] ">
                      {/* <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-5"> */}
                      <div className="flex items-center justify-between flex-wrap gap-4 px-6 py-5">
                        <div className="flex items-center gap-4 min-w-0 flex-1">
                          <FileText className="w-6 h-6 px-[8px] text-indigo-400 shrink-0" />
                          <div className="min-w-0">
                            <div style={{width: '100%', justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 18,  fontWeight: '500', wordWrap: 'break-word'}} className="font-semibold text-lg text-gray-900 truncate">{doc.name}</div>
                            <div className="flex items-center gap-2 mt-1">
                              {/* <Badge variant="secondary" className="text-xs px-2 py-0.5 capitalize">{doc.type}</Badge> */}
                              {doc.created_at && (
                                <span style={{justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#707070', fontSize: 12 , fontWeight: '300', letterSpacing: 0.02, wordWrap: 'break-word'}} className="text-xs text-gray-400">{new Date(doc.created_at).toLocaleDateString()}</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 justify-end">
                          {doc.type === 'application/pdf' ? (
                            <>
                              {/* <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const url = `/documents/pdf-viewer.html?documentId=${doc.id}`;
                                  window.open(url, '_blank', 'noopener');
                                }}
                                className="rounded-md font-semibold gap-1 px-3 py-1.5 flex items-center"
                              >
                                <FileText className="w-4 h-4" /> Open Secure Viewer
                              </Button> */}
                              {/* <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  const url = `/documents/pdf-viewer.html?documentId=${doc.id}`;
                                  const link = document.createElement('a');
                                  link.href = url;
                                  link.download = `secure_viewer_${doc.id}.html`;
                                  document.body.appendChild(link);
                                  link.click();
                                  document.body.removeChild(link);
                                }}
                                className="rounded-md font-semibold gap-1 px-3 py-1.5 flex items-center"
                              >
                                <FileText className="w-4 h-4" /> Download Secure Viewer
                              </Button> */}
                            </>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              className="rounded-md font-semibold gap-1 px-3 py-1.5 flex items-center"
                              disabled
                            >
                              N/A (not a PDF)
                            </Button>
                          )}
                          <Button style={{color: '#8870C9', fontSize: 14, fontWeight: '500', letterSpacing: 0.02, wordWrap: 'break-word', border:'none', textDecoration:'none'}} asChild size="sm" variant="outline" className="rounded-md  min-w-[100px]">
                            <Link to={`/documents/${doc.id}/manage`}><Settings className="w-4 h-4" /> Manage</Link>
                          </Button>
                          <Button style={{color: '#00A6BC', fontSize: 14, fontWeight: '500', letterSpacing: 0.02, wordWrap: 'break-word', border:'none', textDecoration:'none', background:'none'}} size="sm" variant="secondary" className="rounded-md  min-w-[100px] " disabled>Share</Button>
                          <Button style={{color: '#FD464E', fontSize: 14, fontWeight: '500', letterSpacing: 0.02, wordWrap: 'break-word', border:'none', textDecoration:'none', background:'none'}} size="sm" variant="destructive" className="rounded-md  min-w-[100px] " disabled>Delete</Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
        </CardWrapper>
        
      </Layout>
    </div>
  );
};

export default MyDocsPage; 