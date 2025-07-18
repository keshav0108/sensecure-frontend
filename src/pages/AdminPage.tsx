import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import Layout from '../components/Layout';
import { useUser } from '../lib/context/UserContext';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '../components/ui/table';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '../components/ui/alert';
import {
  AlertTriangle,
  Trash2,
  Loader2,
  Plus
} from 'lucide-react';
import { Button } from '../components/ui/button';
import CardWrapper from '../components/CardWrapper';
import { getFullUrl, ORGANIZATION_PATHS } from '../utils/api-paths';
import { DocumentService } from '../services/documentService';

// Updated interfaces to match the API response
interface OrganizationMember {
  id: string;
  email: string;
  name: string;
  role: string; // 'admin' or 'member'
}

interface Organization {
  id: string;
  name: string;
  adminId: string;
  members: OrganizationMember[];
}

const SkeletonRow = () => (
  <TableRow>
    <TableCell className="animate-pulse bg-gray-100 h-6 rounded" colSpan={4}></TableCell>
  </TableRow>
);

const AdminPage = () => {
  const navigate = useNavigate();
  const { user, isLoading: userLoading } = useUser();
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [actionInProgress, setActionInProgress] = useState(false);

  // --- Organization Domain Management State ---
  const [domains, setDomains] = useState<string[]>([]);
  const [domainLoading, setDomainLoading] = useState(false);
  const [domainError, setDomainError] = useState<string | null>(null);
  const [domainSuccess, setDomainSuccess] = useState<string | null>(null);
  const [newDomain, setNewDomain] = useState('');
  const [domainAction, setDomainAction] = useState<'add' | 'remove' | null>(null);
  const [domainToRemove, setDomainToRemove] = useState<string | null>(null);
  const documentService = new DocumentService();

  // --- Organization Member Management State ---
  const [memberToRemove, setMemberToRemove] = useState<OrganizationMember | null>(null);
  const [addMemberEmail, setAddMemberEmail] = useState('');
  const [addMemberModal, setAddMemberModal] = useState(false);
  const [promoteError, setPromoteError] = useState<string | null>(null);
  const [promoteSuccess, setPromoteSuccess] = useState<string | null>(null);
  const [promoteLoading, setPromoteLoading] = useState<string | null>(null); // userId being promoted

  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  const fetchOrganization = useCallback(async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(getFullUrl(ORGANIZATION_PATHS.MY_ORGANIZATION), {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.status === 404) {
        navigate('/dashboard');
        return;
      }

      if (!response.ok) {
        throw new Error('Failed to fetch organization data');
      }

      const data = await response.json();
      setOrganization(data);
      setRetryCount(0); // Reset retry count on success
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      if (retryCount < 3) {
        const timeout = setTimeout(() => {
          setRetryCount(prev => prev + 1);
        }, Math.pow(2, retryCount) * 1000);
        return () => clearTimeout(timeout);
      }
    } finally {
      setLoading(false);
    }
  }, [user, navigate, retryCount]);

  // --- Fetch Domains ---
  const fetchDomains = useCallback(async () => {
    if (!organization) return;
    setDomainLoading(true);
    setDomainError(null);
    setDomainSuccess(null);
    try {
      const result = await documentService.listOrganizationDomains(organization.id);
      setDomains(result);
    } catch (err) {
      setDomainError(err instanceof Error ? err.message : 'Failed to fetch domains');
    } finally {
      setDomainLoading(false);
    }
  }, [organization]);

  useEffect(() => {
    const controller = new AbortController();
    fetchOrganization();
    return () => controller.abort();
  }, [fetchOrganization]);

  useEffect(() => {
    if (!userLoading && !user) {
      navigate('/login');
    }
  }, [user, userLoading, navigate]);

  // --- Real-time polling for domains and members ---
  useEffect(() => {
    if (!organization) return;
    // Clear any existing interval
    if (pollingRef.current) clearInterval(pollingRef.current);
    pollingRef.current = setInterval(() => {
      fetchDomains();
      fetchOrganization(); // Only fetch organization, which includes members
    }, 10000); // 10 seconds
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [organization, fetchDomains, fetchOrganization]);

  const handleAddUser = async () => {
    if (!organization || !newUserEmail.trim() || actionInProgress) return;

    try {
      setActionInProgress(true);
      setError(null);
      
      const response = await fetch(getFullUrl(ORGANIZATION_PATHS.ADD_USER), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          organizationId: organization.id,
          email: newUserEmail.trim(),
          role: 'member',
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to add user');
      }

      setIsModalOpen(false);
      setNewUserEmail('');
      // Refresh organization data after adding user
      await fetchOrganization();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add user');
    } finally {
      setActionInProgress(false);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!organization || actionInProgress) return;

    try {
      setActionInProgress(true);
      setError(null);
      
      const response = await fetch(
        getFullUrl(ORGANIZATION_PATHS.DELETE_USER(organization.id, userId)),
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to delete user');
      }

      // Refresh organization data after deleting user
      await fetchOrganization();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete user');
    } finally {
      setActionInProgress(false);
    }
  };

  // --- Add Domain ---
  const handleAddDomain = async () => {
    if (!organization || !newDomain.trim() || domainLoading) return;
    setDomainAction('add');
    setDomainError(null);
    setDomainSuccess(null);
    try {
      await documentService.addOrganizationDomain(organization.id, newDomain.trim());
      setNewDomain('');
      setDomainSuccess('Domain added successfully.');
      await fetchDomains();
    } catch (err) {
      setDomainError(err instanceof Error ? err.message : 'Failed to add domain');
    } finally {
      setDomainAction(null);
      setTimeout(() => setDomainSuccess(null), 3000);
    }
  };

  // --- Remove Domain ---
  const handleRemoveDomain = async () => {
    if (!organization || !domainToRemove || domainLoading) return;
    setDomainAction('remove');
    setDomainError(null);
    setDomainSuccess(null);
    try {
      await documentService.removeOrganizationDomain(organization.id, domainToRemove);
      setDomainToRemove(null);
      setDomainSuccess('Domain removed successfully.');
      await fetchDomains();
    } catch (err) {
      setDomainError(err instanceof Error ? err.message : 'Failed to remove domain');
    } finally {
      setDomainAction(null);
      setTimeout(() => setDomainSuccess(null), 3000);
    }
  };

  // --- Add Member ---
  const handleAddMember = async () => {
    if (!organization || !addMemberEmail.trim() || actionInProgress) return;
    setError(null);
    setPromoteSuccess(null);
    try {
      await documentService.addOrganizationMember(organization.id, addMemberEmail.trim());
      setAddMemberEmail('');
      setAddMemberModal(false);
      setPromoteSuccess('Member added successfully.');
      await fetchOrganization();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add member');
    } finally {
      setTimeout(() => setPromoteSuccess(null), 3000);
    }
  };

  // --- Remove Member ---
  const handleRemoveMember = async () => {
    if (!organization || !memberToRemove || actionInProgress) return;
    setError(null);
    setPromoteSuccess(null);
    try {
      await documentService.removeOrganizationMember(organization.id, memberToRemove.id);
      setMemberToRemove(null);
      setPromoteSuccess('Member removed successfully.');
      await fetchOrganization();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove member');
    } finally {
      setTimeout(() => setPromoteSuccess(null), 3000);
    }
  };

  const handlePromoteToAdmin = async (userId: string) => {
    if (!organization || promoteLoading) return;
    setPromoteError(null);
    setPromoteSuccess(null);
    setPromoteLoading(userId);
    try {
      const response = await fetch(
        getFullUrl(`/admin/organizations/${organization.id}/members/${userId}/make-admin`),
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
            'Content-Type': 'application/json',
          },
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to promote user');
      }
      setPromoteSuccess(data.message || 'User promoted to admin');
      await fetchOrganization();
    } catch (err) {
      setPromoteError(err instanceof Error ? err.message : 'Failed to promote user');
    } finally {
      setPromoteLoading(null);
      setTimeout(() => {
        setPromoteSuccess(null);
        setPromoteError(null);
      }, 3000);
    }
  };

  if (userLoading || (!user && !error && loading)) {
    return (
      <Layout>
      <Helmet>
        <link rel="icon" href="/Untitled design.svg" />
        <title>Sensecure Docs</title>
      </Helmet>
        <div className="max-w-3xl w-full mx-auto px-4 py-8 text-center">
          <div className="flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin mr-2" />
            <p className="text-xl">Loading...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* <Helmet>
        <title>Sensecure Docs</title>
      </Helmet> */}

      <div className="max-w-6xl mx-auto px-4 py-8">
        <CardWrapper>
          <Card className="w-full">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-2xl font-bold">
                {organization?.name || 'Organization'} Members
              </CardTitle>
              <Button
                onClick={() => setAddMemberModal(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white"
                disabled={actionInProgress}
                aria-label="Add member"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Member
              </Button>
            </CardHeader>
            <CardContent>
              {promoteError && (
                <Alert variant="destructive" className="mb-4">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>{promoteError}</AlertDescription>
                </Alert>
              )}
              {promoteSuccess && (
                <Alert variant="default" className="mb-4">
                  <AlertTitle>Success</AlertTitle>
                  <AlertDescription>{promoteSuccess}</AlertDescription>
                </Alert>
              )}

              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]">#</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead className="w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      Array(5).fill(0).map((_, idx) => <SkeletonRow key={idx} />)
                    ) : organization?.members?.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-gray-500 py-4">
                          No members found
                        </TableCell>
                      </TableRow>
                    ) : (
                      organization?.members?.map((member, index) => (
                        <TableRow key={member.id}>
                          <TableCell className="font-medium">{index + 1}</TableCell>
                          <TableCell>
                            <span>{member.email}</span>
                            {member.role === 'admin' && (
                              <span className="ml-2 px-2 py-0.5 rounded bg-green-100 text-green-800 text-xs font-semibold align-middle" aria-label="Admin badge">Admin</span>
                            )}
                          </TableCell>
                          <TableCell>{member.name || '-'}</TableCell>
                          <TableCell className="flex gap-2">
                            {member.role !== 'admin' && (
                              <Button
                                size="sm"
                                className="bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 h-8"
                                aria-label={`Make ${member.email} admin`}
                                onClick={() => handlePromoteToAdmin(member.id)}
                                disabled={!!promoteLoading}
                                tabIndex={0}
                              >
                                {promoteLoading === member.id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <span>Make Admin</span>
                                )}
                              </Button>
                            )}
                            {member.role !== 'admin' && (
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => handleDeleteUser(member.id)}
                                disabled={actionInProgress}
                                className="px-2 py-1 h-8"
                                aria-label={`Delete ${member.email}`}
                              >
                                {actionInProgress ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                              </Button>
                            )}
                            {member.role === 'admin' && (
                              <span className="text-gray-400 text-xs">-</span>
                            )}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </CardWrapper>
      </div>

      {/* Organization Domain Management Section */}
      <div className="max-w-6xl mx-auto px-4 py-4">
        <CardWrapper>
          <Card className="w-full mb-8">
            <CardHeader>
              <CardTitle className="text-2xl font-bold">Organization Domains</CardTitle>
            </CardHeader>
            <CardContent>
              {domainError && (
                <Alert variant="destructive" className="mb-4">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>{domainError}</AlertDescription>
                </Alert>
              )}
              {domainSuccess && (
                <Alert variant="default" className="mb-4">
                  <AlertTitle>Success</AlertTitle>
                  <AlertDescription>{domainSuccess}</AlertDescription>
                </Alert>
              )}
              <div className="flex flex-col md:flex-row gap-4 items-center mb-4">
                <input
                  type="text"
                  placeholder="Enter domain (e.g. example.com)"
                  value={newDomain}
                  onChange={e => setNewDomain(e.target.value)}
                  className="w-full md:w-64 p-2 border border-gray-300 rounded-md"
                  aria-label="Add organization domain"
                  disabled={domainAction === 'add'}
                  onKeyDown={e => { if (e.key === 'Enter') handleAddDomain(); }}
                />
                <Button
                  onClick={handleAddDomain}
                  disabled={!newDomain.trim() || domainAction === 'add'}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white"
                  aria-label="Add domain"
                >
                  {domainAction === 'add' ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                  Add Domain
                </Button>
              </div>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[50px]">#</TableHead>
                      <TableHead>Domain</TableHead>
                      <TableHead className="w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {domainLoading ? (
                      Array(3).fill(0).map((_, idx) => <SkeletonRow key={idx} />)
                    ) : domains.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center text-gray-500 py-4">
                          No domains found
                        </TableCell>
                      </TableRow>
                    ) : (
                      domains.map((domain, index) => (
                        <TableRow key={domain}>
                          <TableCell className="font-medium">{index + 1}</TableCell>
                          <TableCell>{domain}</TableCell>
                          <TableCell>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => setDomainToRemove(domain)}
                              disabled={domainAction === 'remove'}
                              className="px-2 py-1 h-8"
                              aria-label={`Remove domain ${domain}`}
                            >
                              {domainAction === 'remove' && domainToRemove === domain ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </CardWrapper>
      </div>

      {/* Remove Domain Confirmation Dialog */}
      {domainToRemove && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-lg relative">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Remove Domain</h2>
            <p className="mb-4">Are you sure you want to remove <span className="font-bold">{domainToRemove}</span> from your organization?</p>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setDomainToRemove(null)}
                disabled={domainAction === 'remove'}
              >
                Cancel
              </Button>
              <Button
                onClick={handleRemoveDomain}
                disabled={domainAction === 'remove'}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {domainAction === 'remove' ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  'Remove Domain'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-lg relative">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Add Member</h2>
            <input
              type="email"
              placeholder="Enter member email"
              value={newUserEmail}
              onChange={(e) => setNewUserEmail(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md mb-4"
              disabled={actionInProgress}
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                disabled={actionInProgress}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddUser}
                disabled={actionInProgress || !newUserEmail.trim()}
                className="bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                {actionInProgress ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  'Add Member'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Remove Member Confirmation Dialog */}
      {memberToRemove && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-lg relative">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Remove Member</h2>
            <p className="mb-4">Are you sure you want to remove <span className="font-bold">{memberToRemove.email}</span> from your organization?</p>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setMemberToRemove(null)}
                disabled={actionInProgress}
              >
                Cancel
              </Button>
              <Button
                onClick={handleRemoveMember}
                disabled={actionInProgress}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {actionInProgress ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  'Remove Member'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {addMemberModal && (
        <div className="fixed inset-0 bg-black bg-opacity-30 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-lg relative">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Add Member</h2>
            <input
              type="email"
              placeholder="Enter member email"
              value={addMemberEmail}
              onChange={(e) => setAddMemberEmail(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md mb-4"
              disabled={actionInProgress}
              aria-label="Member email"
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setAddMemberModal(false)}
                disabled={actionInProgress}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddMember}
                disabled={actionInProgress || !addMemberEmail.trim()}
                className="bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                {actionInProgress ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  'Add Member'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default AdminPage;
