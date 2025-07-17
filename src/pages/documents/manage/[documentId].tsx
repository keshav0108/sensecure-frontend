import { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import Layout from '../../../components/Layout';
import { useUser } from '../../../lib/context/UserContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { Loader2, ShieldAlert,ChevronLeft, AlertCircle} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '../../../components/ui/alert';
import CardWrapper from '../../../components/CardWrapper';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { withErrorHandling, documentHelpers, getAuthHeaders } from '../../../helper/backend_helper';
import type { DocumentAccessEntry } from '../../../types';
import { getFullUrl, ORGANIZATION_PATHS } from '../../../utils/api-paths';
import { Helmet } from 'react-helmet';

interface Organization {
  id: string;
  name: string;
}

interface DocumentManagementDetails {
  id: string;
  name: string;
}

const DocumentManagePage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { documentId } = useParams();
  const { user, isLoading: userLoading } = useUser();

  const [docDetails, setDocDetails] = useState<DocumentManagementDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(true);
  const [, setDetailsError] = useState<string | null>(null);

  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState<string | null>(null);

  const [accessLogs, setAccessLogs] = useState<any[]>([]);
  const [accessList, setAccessList] = useState<DocumentAccessEntry[]>([]);
  const [addEmail, setAddEmail] = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState<string | null>(null);
  const [removeLoading, setRemoveLoading] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const addInputRef = useRef<HTMLInputElement>(null);
  const [addExpiresAt, setAddExpiresAt] = useState<string>('');
  const [expiration, setExpiration] = useState<string | null>(null);
  const [expirationInput, setExpirationInput] = useState<string>('');
  const [expirationLoading, setExpirationLoading] = useState(false);
  const [expirationError, setExpirationError] = useState<string | null>(null);
  const [expirationSuccess, setExpirationSuccess] = useState<string | null>(null);

  // New state for organizations
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [selectedOrgs, setSelectedOrgs] = useState<string[]>([]);
  const [orgsLoading, setOrgsLoading] = useState(false);
  const [orgsError, setOrgsError] = useState<string | null>(null);

  useEffect(() => {
    if (!userLoading && !user) {
      navigate('/login', { state: { from: location } });
    }
  }, [user, userLoading, navigate, location]);

  useEffect(() => {
    const fetchData = async () => {
      if (!documentId || !user) return;
  
      try {
        setDetailsLoading(true);
        setDetailsError(null);
  
        if (documentId === 'forbidden-doc') {
          setDetailsError('You do not have permission to manage this document or it does not exist.');
          setDocDetails(null);
        } else {
          setDocDetails({ id: documentId, name: `Document ${documentId}` });
        }
  
        // Access Logs (new API)
        setLogsLoading(true);
        const logs = await withErrorHandling(documentHelpers.getAccessLogsV2(documentId));
        setAccessLogs(logs || []);
      } catch (err: any) {
        console.error("Error fetching access logs:", err);
        setLogsError(err.message);
      } finally {
        setDetailsLoading(false);
        setLogsLoading(false);
      }
  
      // Access List and Document Details (combined API call)
      try {
        const { accessList, document } = await withErrorHandling(documentHelpers.getAccessList(documentId || ''));
        setAccessList(accessList || []);
        
        // Set document expiration from the same API response
        if (document) {
          setExpiration(document.expiresAt || null);
          setExpirationInput(document.expiresAt ? String(document.expiresAt).slice(0, 16) : '');
        }
      } catch (err: any) {
        console.error("Error fetching access list:", err);
      }

      // Remove the separate expiration fetch since we get it from the access list API
      // try {
      //   setExpirationLoading(true);
      //   const doc = await withErrorHandling(documentHelpers.getDocumentDetails(documentId));
      //   setExpiration(doc.expires_at || null);
      //   setExpirationInput(doc.expires_at ? String(doc.expires_at).slice(0, 16) : '');
      // } catch {
      //   setExpirationError('Could not fetch expiration info.');
      // } finally {
      //   setExpirationLoading(false);
      // }
    };
  
    fetchData();
  }, [documentId, user]);

  // Fetch organizations
  useEffect(() => {
    const fetchOrganizations = async () => {
      try {
        setOrgsLoading(true);
        const response = await fetch(getFullUrl(ORGANIZATION_PATHS.MY_MEMBERSHIPS), {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch organizations');
        }

        const data = await response.json();
        setOrganizations(data);
      } catch (err) {
        setOrgsError(err instanceof Error ? err.message : 'Failed to fetch organizations');
      } finally {
        setOrgsLoading(false);
      }
    };

    fetchOrganizations();
  }, []);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    setAddError(null);
    setAddSuccess(null);
  
    try {
      if (!documentId) {
        throw new Error('Document ID is missing.');
      }

      // Prepare the request body
      const requestBody = {
        emails: addEmail ? [addEmail] : [],
        organization_ids: selectedOrgs,
        expires_at: addExpiresAt ? new Date(addExpiresAt).toISOString() : null
      };
  
      const response = await fetch(
        getFullUrl(`/v1/docs/${documentId}/share`),
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to share document');
      }
  
      setAddSuccess('Document shared successfully.');
      setAddEmail('');
      setSelectedOrgs([]);
      setAddExpiresAt('');
      addInputRef.current?.focus();
  
      // Refresh access list
      const { accessList } = await withErrorHandling(documentHelpers.getAccessList(documentId));
      setAccessList(accessList || []);
    } catch (err: any) {
      setAddError(err.message || 'Failed to share document.');
    } finally {
      setAddLoading(false);
    }
  };
    
  const handleRemoveUser = async (shared_access_id: string) => {
    if (!documentId) {
      setRemoveError('Document ID is missing');
      return;
    }
  
    setRemoveLoading(shared_access_id);
    setRemoveError(null);
  
    try {
      const response = await fetch(
        getFullUrl(`/v1/docs/${documentId}/access/${shared_access_id}`),
        {
          method: 'DELETE',
          headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to remove access');
      }
  
      // Refresh access list after successful removal
      const { accessList } = await withErrorHandling(documentHelpers.getAccessList(documentId as string));
      setAccessList(accessList || []);
    } catch (err: any) {
      setRemoveError(err.message || 'Failed to remove access.');
    } finally {
      setRemoveLoading(null);
    }
  };
  
  const handleUpdateExpiration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!documentId) {
      setExpirationError('Document ID is missing.');
      return;
    }
    setExpirationLoading(true);
    setExpirationError(null);
    setExpirationSuccess(null);
    try {
      await withErrorHandling(
        documentHelpers.updateDocumentExpiration(
          documentId,
          expirationInput ? new Date(expirationInput).toISOString() : ''
        )
      );
      setExpirationSuccess('Expiration updated successfully.');
      setExpiration(expirationInput ? new Date(expirationInput).toISOString() : null);
    } catch (err: any) {
      setExpirationError(err.message || 'Failed to update expiration.');
    } finally {
      setExpirationLoading(false);
    }
  };
  
  if (userLoading || detailsLoading) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto px-4 py-8 text-center flex flex-col items-center">
          <Loader2 className="w-12 h-12 animate-spin text-indigo-500 mb-4" />
          <p className="text-xl text-gray-600">Loading management console...</p>
        </div>
      </Layout>
    );
  }

  const isAddDisabled = addLoading || !addEmail.trim(); // already exists

  const addButtonStyle = {
    alignItems: 'right',
    border: 'none',
    borderRadius: '4px',
    marginTop: '12px',
    backgroundColor: isAddDisabled ? '#B7B7B7' : '#28a745',
  };


  return (
      
    <Layout>
      {/* <Helmet>
        <link rel="icon" href="Untitled design.svg" />
        <title>Sensecure Docs</title>
      </Helmet> */}
       <Helmet>
        <title>Sensecure Docs</title>
        <link rel="icon" href="/Untitled design.svg" />
      </Helmet>
      <div className="">
        <div className=" m-auto">
          <CardWrapper>
            <div className="w-full flex p-[16px] justify-between items-center">
                {/* Left-aligned heading */}
                <div className="flex items-center gap-2">
                  <span style={{width: 20, height: 20, position: 'relative'}}
              onClick={() => navigate(-1)}
              className="inline-flex items-center cursor-pointer"
            >
              <ChevronLeft style={{ color: '#707070' }} className="w-4 h-10" />
            </span>
                  <h1 className="text-xl font-semibold text-gray-800">Manage Documents</h1>
                </div>
                <div style={{color: '#404B69', fontSize: 16, fontWeight: '500', letterSpacing: 0.02, wordWrap: 'break-word'}}>Document ID:  <span style={{color:'red'}} className="text-xs px-1 font-bold">{docDetails?.id}</span>
              </div>
            </div>
          </CardWrapper>
          <br />

          <div className="grid grid-cols-1 gap-1">
            {/* Access List Section */}
            <CardWrapper>
              <Card className="rounded-lg border-0 w-full ">
                <CardHeader className=" rounded-t-lg py-[8px] flex flex-row items-center gap-2">
                  <div style={{justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 18, fontWeight: '500', wordWrap: 'break-word'}}>Access List</div>
                </CardHeader>
                <CardContent className="p-6">
                  <form onSubmit={handleAddUser} className="flex flex-col sm:flex-row gap-2 mb-6 items-center">
                    <th className='w-full '>
                      <tr>
                        <td>
                          <label style={{justifyContent: 'center',marginBottom:'12px', textAlign: 'left', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16, fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}}>Add user by Email</label>
                          <input
                            style={{marginRight:'32px',borderRadius: '4px'}}
                            ref={addInputRef}
                            type="email"
                            placeholder="Enter here"
                            className="border w-[430px] h-[36px] border-gray-300 rounded px-[12px] py-2 flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                            value={addEmail}
                            onChange={e => setAddEmail(e.target.value)}
                            disabled={addLoading}
                          />
                        </td>
                        <td>
                          <label style={{justifyContent: 'center',marginBottom:'12px', textAlign: 'left', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16, fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}}>Expiration (optional)</label>
                          <DatePicker
                            selected={addExpiresAt ? new Date(addExpiresAt) : null}
                            onChange={(date) => setAddExpiresAt(date?.toISOString() || '')}
                            placeholderText="DD-MM-YYYY"
                            dateFormat="dd-MM-yyyy"
                            className="border w-[430px] h-[36px] border-gray-300 rounded px-[12px] py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                            disabled={addLoading}
                          />
                        </td>
                      </tr>
                      <tr>
                        <td>
                          <label className='mt-[12px]' style={{justifyContent: 'center',marginBottom:'12px', textAlign: 'left', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16, fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}}>Share with Organizations</label>
                          <select
                            multiple
                            className="flex border w-[430px] h-[100px] border-gray-300 rounded px-[12px] py-2 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                            value={selectedOrgs}
                            onChange={(e) => setSelectedOrgs(Array.from(e.target.selectedOptions, option => option.value))}
                            disabled={addLoading || orgsLoading}
                          >
                            {organizations.map(org => (
                              <option key={org.id} value={org.id}>{org.name}</option>
                            ))}
                          </select>
                          {orgsLoading && <div className="text-sm text-gray-500 mt-1">Loading organizations...</div>}
                          {orgsError && <div className="text-sm text-red-500 mt-1">{orgsError}</div>}
                        </td>
                        <td align="right" className="align-bottom">
                          <Button 
                            type="submit" 
                            disabled={addLoading || (!addEmail && selectedOrgs.length === 0)} 
                            size="sm" 
                            style={{
                              ...addButtonStyle,
                              backgroundColor: (addLoading || (!addEmail && selectedOrgs.length === 0)) ? '#B7B7B7' : '#28a745'
                            }} 
                            className="w-[126px] h-[36px] fontWeight: '500' fontSize: 14 text-[white] px-[20px] py-[8px] br-0 sm:w-auto"
                          >
                            {addLoading ? <Loader2 /> : 'Share'}
                          </Button>
                        </td>
                      </tr>
                    </th>
                  </form>
                  {addError && <Alert variant="destructive" className="mb-2"><AlertDescription>{addError}</AlertDescription></Alert>}
                  {addSuccess && <Alert variant="default" className="mb-2"><AlertDescription>{addSuccess}</AlertDescription></Alert>}
                  <div className="overflow-hidden rounded-[4px] border-x border-b border-gray-300 ">
                    <table className="min-w-full border-collapse ">
                      <thead className="bg-[#EFEAF7] text-[#404B69] text-sm">
                        <tr className="border-b border-gray-300 ">
                          <th style={{justifyContent: 'center', color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word'}} className="px-[16px] py-[8px] text-left border-r border-gray-300 ">Email</th>
                          <th style={{justifyContent: 'center', color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word'}} className="px-[16px] py-[8px] text-left border-r border-gray-300">User ID</th>
                          <th style={{justifyContent: 'center', color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word'}} className="px-[16px] py-[8px] text-left border-r border-gray-300">Expiration</th>
                          <th style={{justifyContent: 'center', color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word'}} className="px-[16px] py-[8px] text-left">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {accessList.filter(entry => entry.userId).length === 0 ? (
                          <tr className="border-t border-gray-300">
                            <td colSpan={4} className="text-center text-gray-400 py-4">
                              No users have access yet.
                            </td>
                          </tr>
                        ) : (
                          accessList
                            .filter(entry => entry.userId) // Use interface field name
                            .map((entry, idx) => (
                              <tr
                                key={entry.userId} // Use interface field name
                                className={`${
                                  idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                                } border-b border-gray-300 text-[#707070]`}
                              >
                                <td style={{justifyContent: 'center', color: '#707070', fontSize: 14, fontWeight: '500', wordWrap: 'break-word'}} className="px-[16px] py-[8px] border-r border-gray-300 font-medium">
                                  {entry.email || 'Unknown'} {/* Use interface field name */}
                                </td>
                                <td style={{justifyContent: 'center', color: '#707070', fontSize: 14, fontWeight: '500', wordWrap: 'break-word'}} className="px-[16px] py-[8px] border-r border-gray-300 text-xs font-mono">
                                  {entry.userId} {/* Use interface field name */}
                                </td>
                                <td style={{justifyContent: 'center', color: '#707070', fontSize: 14, fontWeight: '500', wordWrap: 'break-word'}} className="px-[16px] py-[8px] border-r border-gray-300 text-xs font-mono ">
                                  {entry.expiresAt ? ( // Use interface field name
                                    new Date(entry.expiresAt).toLocaleString()
                                  ) : (
                                    <span className="text-gray-400">No expiration</span>
                                  )}
                                </td>
                                <td className="px-[16px] py-2">
                                  <button
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      color: '#FD464E',
                                      cursor: removeLoading === entry.sharedAccessId ? 'default' : 'pointer', // Use interface field name
                                      fontSize: '14px',
                                    }}
                                    disabled={removeLoading === entry.sharedAccessId} // Use interface field name
                                    onClick={() => handleRemoveUser(entry.sharedAccessId as string)} // Use interface field name
                                    title="Remove user access"
                                  >
                                    {removeLoading === entry.sharedAccessId ? ( // Use interface field name
                                      <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                      'Remove'
                                    )}
                                  </button>
                                </td>
                              </tr>
                            ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  {removeError && <Alert variant="destructive" className="mt-2"><AlertDescription>{removeError}</AlertDescription></Alert>}
                </CardContent>
              </Card>
            </CardWrapper>

            <br />

            {/* Expiration Settings Section */}
            <CardWrapper>
              <Card className=" rounded-lg border-0 w-full border-gray-200">
                <CardHeader className="bg-yellow-50 rounded-t-lg flex flex-row items-center gap-2">
                  <div style={{justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 18, fontWeight: '500', wordWrap: 'break-word'}} className='py-[8px]'>Expiration Settings</div>
                </CardHeader>
                <CardContent className=" p-0 py-[8px] w-full">
                  {/* <div style={{ width:'930px', padding:'10px', background: '#F3FCFD', borderRadius: 5, outline: '0.50px #54A9FF solid', outlineOffset: '-0.50px', alignItems: 'center', display: 'inline-flex'}} >
                    <div className='px-[8px]' data-icons_all="Alert Filled" style={{width: 20, height: 20, position: 'relative'}}>
                      <div style={{width: 20, height: 20, left: 0, top: 0, position: 'absolute'}}>
                        <div style={{width: 20, height: 20, left: 0, top: 0, position: 'absolute'}} />
                        <div style={{width: 15.40, height: 15.40, left: 2.50, top: 2.50, position: 'absolute', background: '#3390FF'}} />
                      </div>
                    </div>
                    <div style={{flex: '1 1 0', justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 14, fontWeight: '500', letterSpacing: 0.02, wordWrap: 'break-word'}}>If no expiration has been set, the document will not expire</div>
                  </div> */}
                  <div style={{margin: 'auto', width: '100%',padding: '8px',background: '#F3FCFD',borderRadius: 5,outline: '0.5px #54A9FF solid',display: 'inline-flex',alignItems: 'center',marginBottom:'10px'}}>
                    <AlertCircle className="text-[#3390FF] w-5 h-5 mr-2" />
                    <div style={{color: '#404B69',fontSize: 14,fontWeight: 500,letterSpacing: 0.02,wordWrap: 'break-word',display: 'flex',flexDirection: 'column',}}>
                      If no expiration has been set, the document will not expire
                    </div>
                  </div>
                  <form onSubmit={handleUpdateExpiration} className="flex py-[8px] flex-col sm:flex-row gap-2 items-left justify-center">
                    <label style={{justifyContent: 'center', display: 'flex', marginBottom:'12px', flexDirection: 'column', color: '#404B69', fontSize: 16, fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}}>Date </label>
                    <input
                      type="datetime-local"
                      value={expirationInput}
                      onChange={e => setExpirationInput(e.target.value)}                    
                      className="border w-[430px] h-[36px] border-gray-300 rounded px-[12px] py-[8px] flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                      disabled={expirationLoading}
                      style={{ minWidth: 220, borderRadius: '4px',outline: '1px #8870C9 solid'}}
                    />  
                    <td align="right"><Button style={{alignItems:'right', border:'none', backgroundColor:'#46A04A', borderRadius:'4px'}} className="w-full h-[36px] fontWeight: '500' fontSize: 14 text-[white] px-[16px] py-[8px] sm:w-auto" type="submit" disabled={expirationLoading} size="sm">{expirationLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Update Expiration'}</Button></td>
                  </form>
                  <div className="mt-2 text-sm text-gray-700 text-center" aria-live="polite">
                    Current Expiration: {" "}
                    <span className="font-mono">
                      {expiration
                        ? new Date(expiration).toLocaleString()
                        : <span className="text-gray-400 italic">No expiration set</span>
                      }
                    </span>
                  </div>
                  {expirationError && <Alert variant="destructive" className="mt-2"><AlertDescription>{expirationError}</AlertDescription></Alert>}
                  {expirationSuccess && <Alert variant="default" className="mt-2"><AlertDescription>{expirationSuccess}</AlertDescription></Alert>}
                </CardContent>
              </Card>
            </CardWrapper>

            <br />

            {/* IP Restrictions Section */}
            <CardWrapper>
              <Card className="rounded-lg border-0 w-full border-gray-200">
                <CardHeader className="bg-gray-50 rounded-t-lg flex flex-row items-center gap-2">                
                  <CardTitle style={{justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 18, fontWeight: '500', wordWrap: 'break-word'}} className="text-xl py-[12px]">IP Restrictions</CardTitle>                
                </CardHeader>
                <CardContent className="p-6">
                  <div style={{justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16, fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}}>Enter Countries name</div>
                  <div className="text-gray-400 text-center py-6">Feature coming soon.</div>
                </CardContent>
              </Card>
            </CardWrapper>

            <br />

            {/* Access Logs Section */}
            <CardWrapper>
              <Card className="rounded-lg border-0 w-full border-gray-200">
                <CardHeader className="bg-gray-50 rounded-t-lg flex flex-row items-center gap-2">
                  <CardTitle style={{justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 18, fontWeight: '500', wordWrap: 'break-word'}} className="text-xl py-[12px]">Access Logs</CardTitle>
                </CardHeader>
                <CardContent className="pt-[12px]">
                  <div className="overflow-x-auto rounded-lg max-h-80">
                    {logsLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-8 h-8 animate-spin text-indigo-500 mr-2" />
                        <p className="text-gray-500">Loading access logs...</p>
                      </div>
                    ) : logsError ? (
                      <Alert variant="destructive">
                        <ShieldAlert className="h-4 w-4" />
                        <AlertTitle>Error Loading Logs</AlertTitle>
                        <AlertDescription>{logsError}</AlertDescription>
                      </Alert>
                    ) : accessLogs.length === 0 ? (
                      <div className="text-center text-gray-400 py-6">No access logs found for this document.</div>
                    ) : (
                      <table className="min-w-full border border-gray-300 border-collapse">
                        <thead className="bg-[#EFEAF7] text-[#404B69] text-sm">
                          <tr className="border-b border-gray-300">
                            <th className="px-[16px] py-[8px] text-left border-r border-gray-300" style={{ color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word' }}>Timestamp</th>
                            <th className="px-[16px] py-[8px] text-left border-r border-gray-300" style={{ color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word' }}>User Email</th>
                            <th className="px-[16px] py-[8px] text-left border-r border-gray-300" style={{ color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word' }}>Status</th>
                            <th className="px-[16px] py-[8px] text-left" style={{ color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word' }}>Log ID</th>
                          </tr>
                        </thead>
                        <tbody>
                          {accessLogs.map((log, index) => (
                            <tr
                              key={log.id}
                              className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} border-b border-gray-300 text-[#707070]`}
                            >
                              <td className="px-[16px] py-[8px] border-r border-gray-300 text-xs font-mono">
                                {log.createdAt ? new Date(log.createdAt).toLocaleString() : '-'}
                              </td>
                              <td className="px-[16px] py-[8px] border-r border-gray-300 text-xs font-mono">
                                {log.email || '-'}
                              </td>
                              <td className="px-[16px] py-[8px] border-r border-gray-300 text-xs font-mono">
                                <span
                                  className={
                                    log.status === 'accessed'
                                      ? 'text-green-600 font-semibold'
                                      : log.status === 'denied'
                                      ? 'text-red-600 font-semibold'
                                      : 'text-gray-600'
                                  }
                                >
                                  {log.status || '-'}
                                </span>
                              </td>
                              <td className="px-[16px] py-[8px] text-xs font-mono">
                                {log.id}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </CardContent>
              </Card>
            </CardWrapper>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default DocumentManagePage; 