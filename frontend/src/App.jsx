import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar, { PALETTE_THEMES } from './components/Sidebar';
import AuthModal from './components/AuthModal';
import DashboardPage from './pages/DashboardPage';
import PlayBotPage from './pages/PlayBotPage';
import GrandmastersPage from './pages/GrandmastersPage';
import PuzzlesPage from './pages/PuzzlesPage';
import GameReviewPage from './pages/GameReviewPage';
import OpeningsPage from './pages/OpeningsPage';
import ProfilePage from './pages/ProfilePage';

export default function App() {
  const [activeTheme, setActiveTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('desperado_theme');
      if (saved) {
        const parsed = JSON.parse(saved);
        const match = PALETTE_THEMES.find((t) => t.id === parsed.id);
        if (match) return match;
      }
    } catch {}
    return PALETTE_THEMES[0];
  });

  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('desperado_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--theme-light', activeTheme.light);
    root.style.setProperty('--theme-mid', activeTheme.mid);
    root.style.setProperty('--theme-deep', activeTheme.deep);
    try {
      localStorage.setItem('desperado_theme', JSON.stringify(activeTheme));
    } catch {}
  }, [activeTheme]);

  function handleAuthSuccess(loggedInUser) {
    setUser(loggedInUser);
    try {
      localStorage.setItem('desperado_user', JSON.stringify(loggedInUser));
    } catch {}
  }

  function handleLogout() {
    setUser(null);
    try {
      localStorage.removeItem('desperado_user');
    } catch {}
  }

  return (
    <BrowserRouter>
      <div
        className="min-h-screen flex transition-colors duration-200"
        style={{ backgroundColor: activeTheme.light, color: activeTheme.deep }}
      >
        <Sidebar
          activeTheme={activeTheme}
          onSelectTheme={setActiveTheme}
          user={user}
          onOpenAuth={() => setAuthModalOpen(true)}
          onLogout={handleLogout}
        />

        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <Routes>
            <Route
              path="/"
              element={
                <DashboardPage
                  user={user}
                  onOpenAuth={() => setAuthModalOpen(true)}
                />
              }
            />
            <Route path="/play-bot" element={<PlayBotPage user={user} />} />
            <Route
              path="/grandmasters"
              element={<GrandmastersPage user={user} />}
            />
            <Route path="/puzzles" element={<PuzzlesPage user={user} />} />
            <Route path="/review" element={<GameReviewPage user={user} />} />
            <Route path="/openings" element={<OpeningsPage user={user} />} />
            <Route
              path="/profile"
              element={
                <ProfilePage
                  user={user}
                  onUpdateUser={handleAuthSuccess}
                  onOpenAuth={() => setAuthModalOpen(true)}
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <AuthModal
          isOpen={authModalOpen}
          onClose={() => setAuthModalOpen(false)}
          onAuthSuccess={handleAuthSuccess}
        />
      </div>
    </BrowserRouter>
  );
}
