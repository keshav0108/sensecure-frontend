// src/RootLayout.tsx
import React from "react";
import "./globals.css";
import "./fonts.css"; // we'll create this next

interface RootLayoutProps {
  children: React.ReactNode;
}

const RootLayout: React.FC<RootLayoutProps> = ({ children }) => {
  return (
    <div className="font-wrapper antialiased">
      {children}
    </div>
  );
};

export default RootLayout;
