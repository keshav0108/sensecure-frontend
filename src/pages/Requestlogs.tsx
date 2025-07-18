import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import Layout from '../components/Layout';
import { useUser } from '../lib/context/UserContext';
import {
  Card,
  CardContent,
} from '../components/ui/card';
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
  FileText,
  AlertTriangle,
  CheckCircle,
  XCircle,
  File,
} from 'lucide-react';
import { Button } from '../components/ui/button';
import CardWrapper from '../components/CardWrapper';
import { DocumentService } from '../services/documentService';
import { DocumentAccessRequest } from '../types';

const documentService = new DocumentService();

const SkeletonRow = () => (
  <TableRow>
    <TableCell className="animate-pulse bg-gray-100 h-6 rounded" colSpan={5}></TableCell>
  </TableRow>
);

const Requestlogs = () => {
  const navigate = useNavigate();
  const { user, isLoading: userLoading } = useUser();
  const [requests, setRequests] = useState<DocumentAccessRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processingRequestId, setProcessingRequestId] = useState<string | null>(null);

  useEffect(() => {
    if (!userLoading && !user) {
      navigate('/login');
    }
  }, [user, userLoading, navigate]);

  const fetchRequests = useCallback(async () => {
  if (user) {
    setLoading(true);
    setError(null);
    try {
      const data = await documentService.getPendingAccessRequests();
      setRequests(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch access requests');
    } finally {
      setLoading(false);
    }
  }
}, [user]);

useEffect(() => {
  fetchRequests();
}, [fetchRequests]);

  const handleProcessRequest = async (requestId: string, approve: boolean) => {
    try {
      setProcessingRequestId(requestId);
      await documentService.processAccessRequest(requestId, approve);
      // Refresh the list after processing
      await fetchRequests();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process request');
    } finally {
      setProcessingRequestId(null);
    }
  };

  if (userLoading || (!user && !error && loading)) {
    return (
      <Layout>
        <Helmet>
          <title>Loading Access Requests...</title>
        </Helmet>
        <div className="max-w-3xl w-full mx-auto px-4 py-8 text-center">
          <p className="text-xl">Loading...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      {/* <Helmet>
        <title>Sensecure Docs</title>
      </Helmet> */}

      <Card className="w-full rounded-2xl border-none">
        <CardWrapper>
          <div className="w-full flex py-[8px] flex justify-between items-center">
            <div className="flex items-center gap-2">
              <File className="text-indigo-500 w-6 h-6" />
              <h1 className="text-xl font-semibold text-gray-800">Document Access Requests</h1>
            </div>
          </div>
        </CardWrapper>

        <br />

        <CardWrapper>
          <CardContent className="px-0 py-0">
            <div className="overflow-x-auto">
              {loading ? (
                <Table className="min-w-[960px] border-0 border-separate">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-base font-semibold">Document</TableHead>
                      <TableHead className="text-base font-semibold">Requester</TableHead>
                      <TableHead className="text-base font-semibold">Email</TableHead>
                      <TableHead className="text-base font-semibold">Requested at</TableHead>
                      <TableHead className="text-base font-semibold">Status</TableHead>
                      <TableHead className="text-base font-semibold">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...Array(3)].map((_, i) => <SkeletonRow key={i} />)}
                  </TableBody>
                </Table>
              ) 
              : error ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <AlertTriangle className="w-12 h-12 text-red-400 mb-4" />
                  <Alert variant="destructive" className="mb-4 max-w-md mx-auto">
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                </div>
              ) : requests.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-gray-500">
                  <FileText className="w-12 h-12 mb-4" />
                  <p>No pending access requests found.</p>
                </div>
              ) : (
                <Table className="min-w-[960px] border-0 border-separate">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-base font-semibold">Document</TableHead>
                      <TableHead className="text-base font-semibold">Requester</TableHead>
                      <TableHead className="text-base font-semibold">Email</TableHead>
                      <TableHead className="text-base font-semibold">Requested at</TableHead>
                      <TableHead className="text-base font-semibold">Status</TableHead>
                      <TableHead className="text-base font-semibold">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell>{request.document.name}</TableCell>
                        <TableCell>{request.requester.name}</TableCell>
                        <TableCell>{request.requester.email}</TableCell>
                        <TableCell>
                          {new Date(request.requestedAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            {request.status}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              onClick={() => handleProcessRequest(request.id, true)}
                              disabled={processingRequestId === request.id}
                              className="bg-green-600 hover:bg-green-700 text-white"
                            >
                              <CheckCircle className="w-4 h-4 mr-1" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleProcessRequest(request.id, false)}
                              disabled={processingRequestId === request.id}
                            >
                              <XCircle className="w-4 h-4 mr-1" />
                              Reject
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </CardContent>
        </CardWrapper>
      </Card>
    </Layout>
  );
};

export default Requestlogs;
