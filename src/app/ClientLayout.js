// src/app/ClientLayout.js
'use client';

import { useState } from 'react';
import Sidebar from './components/Sidebar';

export default function ClientLayout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarHovered, setSidebarHovered] = useState(false);

  const handleSidebarHover = (hovered) => {
    setSidebarHovered(hovered);
    // Dispatch event for other components
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sidebarHover', { detail: { hovered } }));
    }
  };

  return (
    <>
      <Sidebar 
        isOpen={sidebarOpen} 
        onClose={() => setSidebarOpen(false)}
        onHoverChange={handleSidebarHover}
      />
      <main className={`min-h-screen bg-[#0F0F0F] transition-all duration-300 ${sidebarHovered ? 'ml-64' : 'ml-16'}`}>
        {children}
      </main>
    </>
  );
}