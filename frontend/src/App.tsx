import React, { useState, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DetectionProvider } from './context/DetectionContext';
import { AppLayout } from './components/layout/AppLayout';
import { OverviewPage } from './pages/OverviewPage';
import { DetectionPage } from './pages/DetectionPage';
import { BatchPage } from './pages/BatchPage';
import { VideoPage } from './pages/VideoPage';
import { LivePage } from './pages/LivePage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { HistoryPage } from './pages/HistoryPage';
import { ModelPage } from './pages/ModelPage';
import { SystemPage } from './pages/SystemPage';
import { SettingsPage } from './pages/SettingsPage';
import { LiquidGlassIntro } from './components/LiquidGlassIntro';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 1000 * 30, // 30s
    },
  },
});

export const App: React.FC = () => {
  const [showIntro, setShowIntro] = useState(true);

  const handleCompleteIntro = useCallback(() => {
    setShowIntro(false);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <DetectionProvider>
        <LiquidGlassIntro isOpen={showIntro} onComplete={handleCompleteIntro} />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<AppLayout />}>
              <Route index element={<OverviewPage />} />
              <Route path="detection" element={<DetectionPage mode="detection" />} />
              <Route path="classification" element={<DetectionPage mode="classification" />} />
              <Route path="batch" element={<BatchPage mode="batch" />} />
              <Route path="datasets" element={<BatchPage mode="datasets" />} />
              <Route path="video" element={<VideoPage />} />
              <Route path="live" element={<LivePage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="history" element={<HistoryPage />} />
              <Route path="model" element={<ModelPage />} />
              <Route path="system" element={<SystemPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </DetectionProvider>
    </QueryClientProvider>
  );
};
export default App;
