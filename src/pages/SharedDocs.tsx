import React from 'react';
import CardWrapper from '../components/CardWrapper';

const SharedDocs = () => {
  return (
    <div className="container mx-auto px-4 py-8">
      <CardWrapper>
        <h1 className="text-2xl font-bold mb-6">Shared Documents</h1>
        <div className="bg-white rounded-lg p-6">
          {/* TODO: Add shared document list */}
          <p className="text-gray-500">No shared documents found.</p>
        </div>
      </CardWrapper>
    </div>
  );
};

export default SharedDocs; 