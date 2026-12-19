import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { BrandingProvider } from './context/BrandingContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell } from './components/AppShell';
import { TTSMiniPlayer } from './components/TTSMiniPlayer';
import { AuthGate } from './pages/AuthGate';
import { HomeDashboard } from './pages/HomeDashboard';
import { SubjectVault } from './pages/SubjectVault';
import { StudyChat } from './pages/StudyChat';
import { ProgressPage } from './pages/ProgressPage';
import { ProfilePage } from './pages/ProfilePage';
import { FeedbackPage } from './pages/FeedbackPage';
import { AdminGate } from './pages/AdminGate';
import { AdminPanel } from './pages/AdminPanel';

const AppRoutes: React.FC = () => {
  const { user, loading } = useAuth() as any;
  const [tts, setTts] = useState<{ title: string; text: string | null }>({ title: '', text: null });

  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-sm opacity-75">Loading Apexa AI...</div>;
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/auth" element={<AuthGate />} />
        <Route path="/" element={<HomeDashboard />} />
        <Route path="/vault/:subjectId" element={<SubjectVault onListenTTS={(title, text) => setTts({ title, text })} />} />
        <Route path="/chat" element={<StudyChat />} />
        <Route path="/progress" element={user ? <ProgressPage /> : <Navigate to="/auth" replace />} />
        <Route path="/profile" element={user ? <ProfilePage /> : <Navigate to="/auth" replace />} />
        <Route path="/feedback" element={user ? <FeedbackPage /> : <Navigate to="/auth" replace />} />
        <Route path="/admin-gate" element={<AdminGate />} />
        <Route path="/admin" element={<AdminPanel />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <TTSMiniPlayer title={tts.title} text={tts.text} onClose={() => setTts({ title: '', text: null })} />
    </AppShell>
  );
};

export function App() {
  return (
    <ThemeProvider>
      <BrandingProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </BrandingProvider>
    </ThemeProvider>
  );
}

export default App;
