import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import Layout from '../components/Layout';
import { useUser } from '../lib/context/UserContext';
import {
  Card,
//   CardHeader,
//   CardTitle,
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
  FolderOpen,
  Trash2,
  CheckCircle,
//   Users,
//   ChevronLeft,
} from 'lucide-react';
// import { Button } from '../components/ui/button';
import CardWrapper from '../components/CardWrapper';
import { Link } from 'react-router-dom';

interface SharedDocument {
  id: string;
  user_name: string;
  email: string;
  document_name: string;
  requested_at: string;
}


const SkeletonRow = () => (
  <TableRow>
    <TableCell className="animate-pulse bg-gray-100 h-6 rounded" colSpan={5}></TableCell>
  </TableRow>
);

const Requestlogs = () => {
  const navigate = useNavigate();
  const { user, isLoading: userLoading } = useUser();
  const [documents, setDocuments] = useState<SharedDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
//   const [isModalOpen, setIsModalOpen] = useState(false);
//   const [newUserEmail, setNewUserEmail] = useState('');


  useEffect(() => {
    if (!userLoading && !user) {
      navigate('/login');
    }
  }, [user, userLoading, navigate]);

    useEffect(() => {
    if (user) {
        setLoading(true);
        setError(null);

    const mockDocuments: SharedDocument[] = [
      {
        id: '1',
        user_name: 'Rohit Sharma',
        email: 'rohit@example.com',
        document_name: 'Financial_Report_Q1.pdf',
        requested_at: '2025-06-01T09:30:00Z',
      },
      {
        id: '2',
        user_name: 'Priya Desai',
        email: 'priya@example.com',
        document_name: 'Team_Onboarding_Guide.pdf',
        requested_at: '2025-06-02T11:45:00Z',
      },
      {
        id: '3',
        user_name: 'Arjun Mehta',
        email: 'arjun@example.com',
        document_name: 'Marketing_Strategy_2025.pdf',
        requested_at: '2025-06-04T16:00:00Z',
      },
    ];

    setTimeout(() => {
      setDocuments(mockDocuments);
      setLoading(false);
    }, 1000);
  }
}, [user]);

  if (userLoading || (!user && !error && loading)) {
    return (
      <Layout>
        <Helmet>
          <title>Loading Shared Documents...</title>
        </Helmet>
        <div className="max-w-3xl w-full mx-auto px-4 py-8 text-center">
          <p className="text-xl">Loading...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
        {/* {isModalOpen && (
    <div className="fixed inset-0 bg-black bg-opacity-30 flex justify-center items-center z-50">
        <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-lg relative">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Add User by Email</h2>
        <input
            type="email"
            placeholder="Enter user email"
            value={newUserEmail}
            onChange={(e) => setNewUserEmail(e.target.value)}
            className="w-full p-2 border border-gray-300 rounded-md mb-4"
        />
        <div className="flex justify-end gap-2">
            <button
            onClick={() => setIsModalOpen(false)}
            className="px-4 py-2 text-sm rounded bg-gray-200 hover:bg-gray-300 text-gray-700"
            >
            Cancel
            </button>
            <button
            onClick={() => {
                console.log('User email:', newUserEmail);
                setIsModalOpen(false);
                setNewUserEmail('');
            }}
            className="px-4 py-2 text-sm rounded bg-indigo-600 hover:bg-indigo-700 text-white"
            >
            Add User
            </button>
        </div>
        </div>
    </div>
    )} */}
      <Helmet>
        <title>Requested-logs</title>
      </Helmet>

        <Card className=" w-full rounded-2xl border-none ">
            <CardWrapper>
               <div className="w-full flex p-[10px] justify-between items-center">
                {/* Left-aligned heading */}
                <div className="flex items-center gap-2">
                  <FileText className="text-indigo-500 w-6 h-6" />
                  <h1 className="text-xl font-semibold text-gray-800">Requested Logs</h1>
                </div>

                {/* Right-aligned button */}
                {/* <button
                onClick={() => setIsModalOpen(true)}
                className="text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-md"
                >
                Add User
                </button> */}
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
                    <TableHead className=" text-base justify-between items-center font-semibold">Email</TableHead>
                    <TableHead className=" text-base justify-between items-center font-semibold">Requested By</TableHead>
                    <TableHead className=" text-base justify-between items-center font-semibold">Requested Docs</TableHead>
                    <TableHead className=" text-base justify-between items-center font-semibold">Requested at</TableHead>
                    <TableHead className=" text-base justify-between items-center font-semibold">Action</TableHead>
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
            ) 
            : documents.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <FolderOpen className="w-16 h-16 text-indigo-200 mb-4" />
                <div className="text-lg text-gray-500 mb-2 font-semibold">No documents shared with you.</div>
                <div className="text-gray-400 mb-6">When someone shares a document, it will appear here.</div>
              </div>
            ) 
            : (
              <Table className="min-w-[960px] border-0 border-separate">
                <TableHeader>
                  <TableRow>
                    <TableHead className=" text-base justify-between items-center font-semibold">Requested By</TableHead>
                    <TableHead className=" text-base justify-between items-center font-semibold">Email</TableHead>
                    <TableHead className=" text-base justify-between items-center font-semibold">Requested Docs</TableHead>
                    <TableHead className=" text-base justify-between items-center font-semibold">Requested at</TableHead>
                    <TableHead className=" text-base justify-between items-center font-semibold">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className='max-w-[940px]'>
                  {documents.map((doc, idx) => (
                    <TableRow
                        key={doc.id}
                        className={`transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-indigo-50/40'} hover:bg-white`}
                    >
                        <TableCell className="font-medium text-gray-800">{doc.user_name}</TableCell>
                        <TableCell className="text-sm text-gray-500">{doc.email}</TableCell>
                        <TableCell className="text-sm text-gray-500">{doc.document_name}</TableCell>
                        <TableCell className="text-sm text-gray-500">
                        {new Date(doc.requested_at).toLocaleString()}
                        </TableCell>
                        <TableCell className="flex items-center gap-8 text-indigo-600 text-sm">
                        <div className="relative group">
                        <button className="hover:text-green-600 cursor-pointer">
                            <CheckCircle className="text-green-500 w-6 h-6" />
                        </button>
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 text-xs text-[green] bg-white border border-green-500 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                            Agree
                        </div>
                        </div>
                        <div className="relative group">
                        <button className="hover:text-red-600 cursor-pointer">
                            <Trash2 className="text-red-500 w-6 h-6" />
                        </button>
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 text-xs text-[red] bg-white border border-red-500 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                            Delete
                        </div>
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
