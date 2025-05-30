// import React from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import CardWrapper from '../components/CardWrapper';

const DashboardPage = () => {
  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <CardWrapper>
          <h1 className="text-2xl font-bold mb-6">Dashboard</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Link
              to="/documents/upload"
              className="p-6 bg-white rounded-lg shadow hover:shadow-md transition-shadow"
            >
              <h2 className="text-xl font-semibold mb-2">Upload Document</h2>
              <p className="text-gray-600">Securely upload and encrypt your documents</p>
            </Link>
            <Link
              to="/my-docs"
              className="p-6 bg-white rounded-lg shadow hover:shadow-md transition-shadow"
            >
              <h2 className="text-xl font-semibold mb-2">My Documents</h2>
              <p className="text-gray-600">View and manage your uploaded documents</p>
            </Link>
            <Link
              to="/shared-docs"
              className="p-6 bg-white rounded-lg shadow hover:shadow-md transition-shadow"
            >
              <h2 className="text-xl font-semibold mb-2">Shared Documents</h2>
              <p className="text-gray-600">Access documents shared with you</p>
            </Link>
          </div>
        </CardWrapper>
      </div>
    </Layout>
  );
};

export default DashboardPage; 