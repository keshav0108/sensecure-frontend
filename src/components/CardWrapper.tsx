import React from 'react';

interface CardWrapperProps {
  children: React.ReactNode;
}

const CardWrapper: React.FC<CardWrapperProps> = ({ children }) => {
  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
      {children}
    </div>
  );
};

export default CardWrapper; 