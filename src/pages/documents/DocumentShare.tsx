import React from 'react';
import { useParams } from 'react-router-dom';
import CardWrapper from '../../components/CardWrapper';

const DocumentShare = () => {
  const { documentId } = useParams();

  return (
    <div className="container mx-auto px-4 py-8">
      <CardWrapper>
        <h1 className="text-2xl font-bold mb-6">Share Document</h1>
        <div className="bg-white rounded-lg p-6">
          {/* TODO: Add sharing interface */}
          <p className="text-gray-500">Sharing interface coming soon.</p>
          <p className="text-sm text-gray-400 mt-2">Document ID: {documentId}</p>
        </div>
      </CardWrapper>
    </div>
  );
};

export default DocumentShare; 