import React from 'react';

const CardWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div style={{width: '990px', height: '100%', padding: '15px', margin:'0px 12px', background: 'white', borderRadius: 16, justifyContent: 'center', alignItems: 'center', gap: 2, display: 'flex', boxSizing: 'border-box', overflow:'hidden'}}>
      {children}
    </div>
  );
};

export default CardWrapper;