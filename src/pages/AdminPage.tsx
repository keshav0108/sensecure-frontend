import { useEffect, useState, useCallback } from 'react';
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

// Updated interfaces to match the API response
interface OrganizationMember {
  id: string;
  email: string;
  name: string;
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
                onClick={() => setIsModalOpen(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white"
                disabled={actionInProgress}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Member
              </Button>
            </CardHeader>
            <CardContent>
              {error && (
                <Alert variant="destructive" className="mb-4">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Error</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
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
                          <TableCell>{member.email}</TableCell>
                          <TableCell>{member.name || '-'}</TableCell>
                          <TableCell>
                            {member.id !== organization.adminId && (
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => handleDeleteUser(member.id)}
                                disabled={actionInProgress}
                                className="px-2 py-1 h-8"
                              >
                                {actionInProgress ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                              </Button>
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
    </Layout>
  );
};

export default AdminPage;
