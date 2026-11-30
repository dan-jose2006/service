import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { TopNavbar } from './TopNavbar';
import { api } from '../../services/api';

export const AppLayout: React.FC = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [backendConnected, setBackendConnected] = useState(false);
  const [inferenceMode, setInferenceMode] = useState('demo');

  const checkBackendHealth = async () => {
    try {
      const status = await api.getSystemStatus();
      setBackendConnected(true);
      setInferenceMode(status.inference_mode || 'demo');
    } catch {
      setBackendConnected(false);
    }
  };

  useEffect(() => {
    checkBackendHealth();
    const interval = setInterval(checkBackendHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex h-screen bg-[#0B0F10] text-[#F3F4F6] overflow-hidden">
      {/* Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />

      {/* Main Content Pane */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        <TopNavbar
          backendConnected={backendConnected}
          inferenceMode={inferenceMode}
        />

        <main className="flex-1 overflow-y-auto p-6 bg-[#0B0F10]">
          <Outlet context={{ backendConnected, inferenceMode }} />
        </main>
      </div>
    </div>
  );
};
