import React from 'react';

const CardWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div style={{width: '991px', height: '100%', padding: '16px', marginTop:'16px', marginLeft:'24px', background: 'white', borderRadius: 16, justifyContent: 'flex-start', alignItems: 'center', gap: 2, display: 'flex', boxSizing: 'border-box'}}>
      {children}
    </div>
  );
};

export default CardWrapper;