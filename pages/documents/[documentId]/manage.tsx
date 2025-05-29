import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent } from '../../../src/components/ui/card';
import { Button } from '../../../src/components/ui/button';
import { CheckCircle2, XCircle, Loader2, ShieldAlert, ChevronLeft } from 'lucide-react';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '../../../src/components/ui/table';
import { Alert, AlertDescription, AlertTitle } from '../../../src/components/ui/alert';
import { Badge } from '../../../src/components/ui/badge';
import CardWrapper from '../../../src/components/Cardwrapper';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { documentHelpers, withErrorHandling } from '../../../src/helper/backend_helper';
import Layout from '../../../src/components/Layout';
import { useUser } from '../../../src/lib/context/UserContext';

interface DocumentManagementDetails {
  id: string;
  name: string;
}

interface AccessLogEntry {
  timestamp: string;
  user_email: string | null;
  ip_address: string | null;
  user_agent: string | null;
  success: boolean;
  reason: string | null;
}

interface AccessListEntry {
  user_id: string | null;
  user_email: string | null;
  shared_email: string | null;
  encrypted_password: string;
  expires_at: string | null;
}

const DocumentManagePage = () => {
  const navigate = useNavigate();
  const { documentId } = useParams();
  const { user, isLoading: userLoading } = useUser();

  const [docDetails, setDocDetails] = useState<DocumentManagementDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(true);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const [accessLogs, setAccessLogs] = useState<AccessLogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logsError, setLogsError] = useState<string | null>(null);

  const [accessList, setAccessList] = useState<AccessListEntry[]>([]);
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

  useEffect(() => {
    if (!userLoading && !user) {
      navigate('/login');
    }
  }, [user, userLoading, navigate]);

  useEffect(() => {
    if (documentId && user) {
      setDetailsLoading(true);
      setDetailsError(null);
      setTimeout(() => {
        if (documentId === 'forbidden-doc') {
          setDetailsError('You do not have permission to manage this document or it does not exist.');
          setDocDetails(null);
        } else {
          setDocDetails({
            id: documentId,
            name: `Document ${documentId}`,
          });
        }
        setDetailsLoading(false);
      }, 500);

      setLogsLoading(true);
      setLogsError(null);
      fetchAccessLog();
      fetchAccessList();

      setExpirationLoading(true);
      setExpirationError(null);
      fetch(`/api/documents/${documentId}/view`)
        .then(async (res) => {
          if (!res.ok) throw new Error('Failed to fetch document details');
          return res.json();
        })
        .then((data) => {
          if (data && data.documentName) {
            setExpiration(data.expires_at || null);
            setExpirationInput(data.expires_at ? data.expires_at.slice(0, 16) : '');
          }
        })
        .catch(() => {
          setExpirationError('Could not fetch expiration info.');
        })
        .finally(() => setExpirationLoading(false));
    }
  }, [documentId, user]);

  const fetchAccessLog = async () => {
    if (!documentId) return;
    try {
      const logs = await withErrorHandling(documentHelpers.getAccessLog(documentId));
      setAccessLogs(logs as AccessLogEntry[]);
    } catch (error) {
      console.error('Error fetching access log:', error);
    }
  };

  const fetchAccessList = async () => {
    if (!documentId) return;
    try {
      const list = await withErrorHandling(documentHelpers.getAccessList(documentId));
      setAccessList(list as AccessListEntry[]);
    } catch (error) {
      console.error('Error fetching access list:', error);
    }
  };

  const handleAssignAccess = async (userId: string, accessLevel: string, expirationDate?: string) => {
    if (!documentId) return;
    try {
      await withErrorHandling(documentHelpers.assignAccess(documentId, userId, accessLevel, expirationDate || undefined));
      await fetchAccessList();
    } catch (error) {
      console.error('Error assigning access:', error);
    }
  };

  const handleUnassignAccess = async (userId: string) => {
    if (!documentId) return;
    try {
      await withErrorHandling(documentHelpers.unassignAccess(documentId, userId));
      await fetchAccessList();
    } catch (error) {
      console.error('Error removing access:', error);
    }
  };

  const handleSetExpiration = async (expirationDate: string) => {
    if (!documentId) return;
    try {
      await withErrorHandling(documentHelpers.setExpiration(documentId, expirationDate));
      await fetchAccessList();
    } catch (error) {
      console.error('Error setting expiration:', error);
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    setAddError(null);
    setAddSuccess(null);

    try {
      const assignRes = await fetch(`/api/documents/${documentId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          emailToAssign: addEmail, 
          expiresAt: addExpiresAt ? new Date(addExpiresAt).toISOString() : undefined 
        }),
      });

      if (!assignRes.ok) {
        const err = await assignRes.json();
        throw new Error(err.error || 'Failed to add user.');
      }

      const result = await assignRes.json();
      setAddSuccess(`User ${result.userType === 'registered' ? 'added to' : 'invited to'} access list.`);
      setAddEmail('');
      setAddExpiresAt('');
      addInputRef.current?.focus();

      const accessListRes = await fetch(`/api/documents/${documentId}/access-list`);
      if (accessListRes.ok) {
        const data = await accessListRes.json();
        setAccessList(data.accessList || []);
      }
    } catch (error) {
      setAddError(error instanceof Error ? error.message : 'Failed to add user.');
    } finally {
      setAddLoading(false);
    }
  };

  const handleRemoveUser = async (identifier: string, isEmail: boolean) => {
    setRemoveLoading(identifier);
    setRemoveError(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/unassign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isEmail 
            ? { emailToRemove: identifier }
            : { userIdToRemove: identifier }
        ),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to remove user.');
      }

      const accessListRes = await fetch(`/api/documents/${documentId}/access-list`);
      if (accessListRes.ok) {
        const data = await accessListRes.json();
        setAccessList(data.accessList || []);
      }
    } catch (error) {
      setRemoveError(error instanceof Error ? error.message : 'Failed to remove user.');
    } finally {
      setRemoveLoading(null);
    }
  };

  const handleUpdateExpiration = async (e: React.FormEvent) => {
    e.preventDefault();
    setExpirationLoading(true);
    setExpirationError(null);
    setExpirationSuccess(null);
    try {
      const res = await fetch(`/api/documents/${documentId}/expiration`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expiresAt: expirationInput ? new Date(expirationInput).toISOString() : null }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to update expiration');
      setExpirationSuccess('Expiration updated successfully.');
      setExpiration(expirationInput ? new Date(expirationInput).toISOString() : null);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setExpirationError(err.message || 'Failed to update expiration.');
      } else {
        setExpirationError('Failed to update expiration.');
      }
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

  return (
    <Layout>
      <div className="min-h-screen bg-gray-50 py-10">
        <div className="max-w-4xl mx-auto px-4">         
            <CardWrapper>
                <span style={{width: 20, height: 20, position: 'relative'}} onClick={() => navigate(-1)} className="inline-flex items-center gap-1 px-2 py-[2px] rounded text-xs ">
                  <ChevronLeft style={{color: '#707070'}} className="w-4 h-10 " />
                </span>
                <div style={{flexDirection: 'column', justifyContent: 'flex-start', alignItems: 'flex-start', gap: 8, display: 'inline-flex', marginLeft:'8px'}}>
                <div style={{justifyContent: 'flex-start', alignItems: 'center', gap: 12, display: 'inline-flex'}}>
                    <div style={{justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#707070', fontSize: 20, fontWeight: '500', wordWrap: 'break-word'}}>Manage Documents</div>
                </div>
                <div style={{color: '#404B69', fontSize: 16, fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}}>Document ID:  <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded">{docDetails?.id}</span>
                {detailsError && (
                  <Alert variant="destructive" className="mb-6">
                    <ShieldAlert className="h-4 w-4" />
                    <AlertTitle>Error Loading Document Details</AlertTitle>
                    <AlertDescription>{detailsError}</AlertDescription>
                  </Alert>
                )}</div>
                  </div>
            </CardWrapper>

          <div className="grid grid-cols-1 gap-8">
            {/* Access List Card */}
            <CardWrapper>
            <Card className="shadow-lg rounded-lg  border-0 ">
              <CardHeader className="bg-gray-50 rounded-t-lg flex flex-row items-center gap-2">
               
              <div style={{marginBottom:'12px', justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 18, fontWeight: '500', wordWrap: 'break-word'}}>Access List</div>
              </CardHeader>
              <CardContent className="p-6">
                
                <form onSubmit={handleAddUser} className="flex flex-col sm:flex-row gap-2 mb-6 items-center">
                  <th className='w-full '>
                  <tr>
                  <td>
                  <label style={{justifyContent: 'center',marginBottom:'12px', textAlign: 'left', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16  , fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}} >Add user by Email</label>
                  <input
                    style={{marginRight:'32px',borderRadius: '4px'}}
                    ref={addInputRef}
                    type="email"
                    required
                    placeholder="Enter here"
                    className="border w-[430px] h-[36px] border-gray-300 rounded px-[12px] py-2 flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    value={addEmail}
                    onChange={e => setAddEmail(e.target.value)}
                    disabled={addLoading}
                  />
                  </td>
                  <td>
                  <label style={{justifyContent: 'center',marginBottom:'12px', textAlign: 'left', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 16  , fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}} >Expiration (optional)</label>
  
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
                  <tr className='w-full'>
                    <td></td>
                    <td align="right"><Button type="submit" disabled={addLoading || !addEmail.trim()} size="sm" style={{alignItems:'right', border:'none', backgroundColor:'#7A7A7A ', borderRadius:'4px', marginTop:'12px'}}  className="w-[126px] h-[36px] fontWeight: '500' fontSize: 14 text-[white] px-[20px] py-[8px] br-0 sm:w-auto">{addLoading ? <Loader2 /> : 'Add user'}</Button></td></tr>
                  </th>
                  
                  <br />
                </form>
                {addError && <Alert variant="destructive" className="mb-2"><AlertDescription>{addError}</AlertDescription></Alert>}
                {addSuccess && <Alert variant="default" className="mb-2"><AlertDescription>{addSuccess}</AlertDescription></Alert>}
                <div className="overflow-x-auto border-gray-300 ">
                  
                  <Table className="min-w-full border-collapse">
                    <TableHeader className="bg-[#EFEAF7] text-[#404B69] text-sm">
                      <TableRow className="border-b border-gray-300">
                        <TableHead style={{justifyContent: 'center', color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word'}} className="px-[16px] py-[8px] text-left border-r border-gray-300">Email</TableHead>
                        <TableHead style={{justifyContent: 'center', color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word'}} className="px-[16px] py-[8px] text-left border-r border-gray-300">Status</TableHead>
                        <TableHead style={{justifyContent: 'center', color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word'}} className="px-[16px] py-[8px] text-left border-r border-gray-300">Expiration</TableHead>
                        <TableHead style={{justifyContent: 'center', color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word'}} className="px-[16px] py-[8px] text-left text-[14px] font-medium">Action</TableHead>
                      </TableRow>
                    </TableHeader>

                    <TableBody>
                      {accessList.length === 0 ? (
                        <TableRow className="border-t border-gray-300">
                          <TableCell colSpan={4} className="text-center text-gray-400 py-4">
                            No users have access yet.
                          </TableCell>
                        </TableRow>
                      ) : (
                        accessList.map((entry, idx) => {
                          const email = entry.user_email || entry.shared_email || 'Unknown';
                          const isRegistered = !!entry.user_id;
                          const identifier = entry.user_id || entry.shared_email || '';

                          return (
                            <TableRow
                              key={identifier}
                              className={`${
                                idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                              } border-b border-gray-300 text-[#707070]`}
                            >
                              <TableCell className="px-[16px] py-[8px] border-r border-gray-300 text-[14px] font-medium">
                                {email}
                              </TableCell>

                              <TableCell style={{background:'none'}} className="px-[16px] py-[8px] text-[14px] font-medium">
                                <Badge style={{background:'none', color:'black'}} variant={isRegistered ? 'default' : 'secondary'}>
                                  {isRegistered ? 'Registered' : 'Invited'}
                                </Badge>
                              </TableCell>

                              <TableCell className="px-[16px] py-[8px] border-r border-gray-300 text-[14px] font-medium font-mono text-xs">
                                {entry.expires_at ? (
                                  new Date(entry.expires_at).toLocaleString()
                                ) : (
                                  <span className="text-gray-400">No expiration</span>
                                )}
                              </TableCell>

                              <TableCell className="px-[16px] py-2">
                                <Button
                                  style={{
                                    background: 'none',
                                    border: 'none',
                                    color: '#FD464E',
                                    cursor:
                                      removeLoading === entry.user_id ? 'default' : 'pointer',
                                    fontSize: '14px',
                                  }}
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => handleRemoveUser(identifier, !entry.user_id)}
                                  disabled={removeLoading === identifier}
                                  className="text-[14px]"
                                >
                                  {removeLoading === identifier ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    'Remove'
                                  )}
                                </Button>
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>

                </div>
                {removeError && <Alert variant="destructive" className="mt-2"><AlertDescription>{removeError}</AlertDescription></Alert>}
              </CardContent>
            </Card>
            </CardWrapper>
            <br />

            {/* Expiration Settings Card */}
            <CardWrapper>
            <Card className="shadow-lg rounded-lg border-0 w-full border-gray-200">
              <CardHeader className="bg-yellow-50 rounded-t-lg border-b flex flex-row items-center gap-2">
               
                <div style={{justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 18, fontWeight: '500', wordWrap: 'break-word'}} className='py-[8px]'>Expiration Settings</div>
              </CardHeader>
              <CardContent className="py-[8px] w-full">
                <div style={{ width:'930px', padding:'10px', background: '#F3FCFD', borderRadius: 5, outline: '0.50px #54A9FF solid', outlineOffset: '-0.50px', alignItems: 'center', display: 'inline-flex'}} >
                    <div className='px-[8px]' data-icons_all="Alert Filled" style={{width: 20, height: 20, position: 'relative'}}>
                        <div style={{width: 20, height: 20, left: 0, top: 0, position: 'absolute'}}>
                            <div style={{width: 20, height: 20, left: 0, top: 0, position: 'absolute'}} />
                            <div style={{width: 15.40, height: 15.40, left: 2.50, top: 2.50, position: 'absolute', background: '#3390FF'}} />
                        </div>
                    </div>
                    <div style={{flex: '1 1 0', justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 14, fontWeight: '500', letterSpacing: 0.02, wordWrap: 'break-word'}} >If no expiration has been set, the document will not expire</div>
                </div>

                <form onSubmit={handleUpdateExpiration} className="flex py-[8px] flex-col sm:flex-row gap-2 items-left justify-center">
                  <div style={{justifyContent: 'center', display: 'flex', marginBottom:'12px', flexDirection: 'column', color: '#404B69', fontSize: 16, fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}}>Date </div>
                  <input
                    type="datetime-local"
                    value={expirationInput}
                    onChange={e => setExpirationInput(e.target.value)}
                    className="border w-[430px] h-[36px] border-gray-300 rounded px-[12px] py-[8px] flex-1 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    disabled={expirationLoading}
                    style={{ minWidth: 220, borderRadius: '4px',outline: '1px #8870C9 solid'}}
                  />
                  <td></td>
                  <td align="right"><Button style={{alignItems:'right', border:'none', backgroundColor:'#46A04A', borderRadius:'4px'}} className="w-[152px] h-[36px] fontWeight: '500' fontSize: 14 text-[white] px-[20px] py-[8px] sm:w-auto" type="submit" disabled={expirationLoading} size="sm" >{expirationLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Update Expiration'}</Button></td>
                  
                </form>
                {expiration && (
                  <div className="mt-2 text-sm text-gray-700 text-center">Current Expiration: <span className="font-mono">{new Date(expiration).toLocaleString()}</span></div>
                )}
                {expirationError && <Alert  style={{border:'none'}} variant="destructive" className="mt-2"><AlertDescription>{expirationError}</AlertDescription></Alert>}
                {expirationSuccess && <Alert  style={{border:'none'}} variant="default" className="mt-2"><AlertDescription>{expirationSuccess}</AlertDescription></Alert>}
              </CardContent>
            </Card>
            </CardWrapper>
            <br />
            {/* IP Restrictions Card */}
            <CardWrapper>
            <Card className="shadow-lg rounded-lg border-0 w-full border-gray-200">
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
            {/* Access Logs Card */}
            <CardWrapper>
            <Card className="shadow-lg rounded-lg border-0 w-full border-gray-200">
              <CardHeader className="bg-gray-50 rounded-t-lg flex flex-row items-center gap-2">
                <CardTitle style={{justifyContent: 'center', display: 'flex', flexDirection: 'column', color: '#404B69', fontSize: 18, fontWeight: '500', wordWrap: 'break-word'}} className="text-xl py-[12px]">Access Logs</CardTitle>
              </CardHeader>
              <CardContent className="pt-[12px]">
                <div className="overflow-x-auto rounded-lg  max-h-80">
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
                          <th className="px-[16px] py-[8px] text-left border-r border-gray-300" style={{ color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word' }} > Timestamp </th>
                          <th className="px-[16px] py-[8px] text-left border-r border-gray-300" style={{ color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word' }} > User </th>
                          <th className="px-[16px] py-[8px] text-left border-r border-gray-300" style={{ color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word' }} > IP Address </th>
                          <th className="px-[16px] py-[8px] text-left border-r border-gray-300" style={{ color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word' }} > Status</th>
                          <th className="px-[16px] py-[8px] text-left" style={{ color: '#404B69', fontSize: 14, fontWeight: '500', wordWrap: 'break-word' }} > Reason </th>
                        </tr>
                      </thead>
                      <tbody>
                        {accessLogs.length === 0 ? (
                          <tr className="border-t border-gray-300">
                            <td colSpan={5} className="text-center text-gray-400 py-4"> No access logs found for this document.</td>
                          </tr>
                        ) : (
                          accessLogs.map((log, index) => (
                            <tr
                              key={index}
                              className={`${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'} border-b border-gray-300 text-[#707070]`}>
                              <td className="px-[16px] py-[8px] border-r border-gray-300 text-xs font-mono">{new Date(log.timestamp).toLocaleString()}</td>
                              <td className="px-[16px] py-[8px] border-r border-gray-300 text-xs">{log.user_email || 'N/A'}</td>
                              <td className="px-[16px] py-[8px] border-r border-gray-300 text-xs font-mono">{log.ip_address || 'N/A'}</td>
                              <td className="px-[16px] py-[8px] border-r border-gray-300 text-xs">
                                {log.success ? (
                                  <span style={{justifyContent: 'center', color: '#46A04A', fontSize: 14, fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}} className="inline-flex items-center gap-1 px-2 py-[2px] rounded text-xs">
                                    <CheckCircle2 className="w-3 h-3" /> Success
                                  </span>
                                ) : (
                                  <span style={{justifyContent: 'center', color: '#FD464E', fontSize: 14, fontWeight: '400', letterSpacing: 0.02, wordWrap: 'break-word'}} className="inline-flex items-center gap-1 px-2 py-[2px] rounded text-xs ">
                                    <XCircle className="w-3 h-3" /> Failed
                                  </span>
                                )}
                              </td>
                              <td className="px-[16px] py-[8px] text-xs">{log.reason || '-'}</td>
                            </tr>
                          ))
                        )}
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