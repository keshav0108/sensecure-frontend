// import { useEffect, useState } from 'react';
// import { useRouter } from 'next/router';
// import Layout from '../../components/Layout';
// import Head from 'next/head';
// import { createSupabaseBrowserClient } from '../../lib/supabase/client';
// import { type User } from '@supabase/supabase-js';

// // TODO: Implement proper role-based access control for this page.

// const AdminUsersPage = () => {
//   const router = useRouter();
//   const [user, setUser] = useState<User | null>(null);
//   const [loading, setLoading] = useState(true);
//   const supabase = createSupabaseBrowserClient();

//   useEffect(() => {
//     // const getSession = async () => {
//     //   const { data: { session } } = await supabase.auth.getSession();
//     //   setUser(session?.user ?? null);
//     //   setLoading(false);
//     // };
//     // getSession();

//     const fetchUser = async () => {
//       const { data: { user: fetchedUser }, error } = await supabase.auth.getUser();
//       if (error) {
//         console.error('Error fetching user on admin users page:', error);
//       }
//       setUser(fetchedUser ?? null);
//       setLoading(false);
//     };
//     fetchUser();

//     const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
//       setUser(session?.user ?? null);
//     });

//     return () => {
//       authListener?.subscription?.unsubscribe();
//     };
//   }, [supabase]);

//   useEffect(() => {
//     if (!loading && !user) {
//       router.push('/login');
//       return;
//     }
//     // TODO: Add admin role check. Redirect if not admin.
//   }, [user, loading, router]);

//   if (loading || !user) {
//     return <p className="text-center p-4">Loading or redirecting...</p>;
//   }

//   return (
//     <Layout>
//       <Head>
//         <title>Admin: Manage Users</title>
//         <meta name="description" content="Administrator page for managing organization users."/>
//       </Head>
//       <div className="mb-8">
//         <h1 className="text-3xl font-extrabold mb-2 text-indigo-800 tracking-tight">Manage Organization Users</h1>
//         <p className="text-gray-600 mb-2 text-lg">Administer your organization's users, roles, and invitations.</p>
//       </div>
//       <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-10">
//         <div className="col-span-2">
//           <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-100">
//             <div className="flex items-center justify-between mb-6">
//               <h2 className="text-xl font-semibold text-indigo-700">User Management</h2>
//               <button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-lg shadow transition">Invite User</button>
//             </div>
//             <div className="mb-4">
//               <input
//                 type="text"
//                 placeholder="Search users..."
//                 className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-400 focus:outline-none bg-gray-50"
//                 disabled
//               />
//             </div>
//             <div className="overflow-x-auto rounded-lg border border-gray-100">
//               <table className="min-w-full bg-white text-sm">
//                 <thead className="bg-indigo-50">
//                   <tr>
//                     <th className="px-4 py-3 text-left font-semibold text-indigo-700">Name</th>
//                     <th className="px-4 py-3 text-left font-semibold text-indigo-700">Email</th>
//                     <th className="px-4 py-3 text-left font-semibold text-indigo-700">Role</th>
//                     <th className="px-4 py-3 text-left font-semibold text-indigo-700">Actions</th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {/* Placeholder row */}
//                   <tr>
//                     <td className="px-4 py-3 text-gray-500 italic" colSpan={4}>User list coming soon...</td>
//                   </tr>
//                 </tbody>
//               </table>
//             </div>
//           </div>
//         </div>
//         <div className="bg-gradient-to-br from-indigo-50 via-white to-slate-50 rounded-2xl shadow-md p-6 border border-gray-100 flex flex-col gap-4">
//           <h3 className="text-lg font-semibold text-indigo-700 mb-2">Admin Features</h3>
//           <ul className="list-disc list-inside text-gray-700 space-y-2">
//             <li>List all users in the admin's organization</li>
//             <li>Search and filter users</li>
//             <li>Invite new users to the organization</li>
//             <li>Modify user roles</li>
//           </ul>
//         </div>
//       </div>
//     </Layout>
//   );
// };

// export default AdminUsersPage; 

export default function AdminUsersPage() {
  return <div>Admin Users Page</div>;
} 