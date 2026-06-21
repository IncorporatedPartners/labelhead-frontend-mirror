import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppShell } from './layout/AppShell';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { AuthCallbackPage } from './pages/AuthCallbackPage';
import { ProtectedRoute, SoftGatedRoute } from './components/ProtectedRoute';
import { AuthGateProvider } from './context/AuthGateContext';
import ScrollToTop from './components/ScrollToTop';
import ErrorBoundary from './components/ErrorBoundary';
import { BuildVersionGuard } from './components/BuildVersionGuard';
import { ToastProvider } from './context/ToastContext';
import { TourProvider } from './context/TourContext';
import SigningTicker from './components/SigningTicker';
import { AdminGate } from './components/AdminGate';

// Lazy load heavy pages
const LegacyHubPage = React.lazy(() => import('./pages/legacy/LegacyHubPage').then(m => ({ default: m.LegacyHubPage })));
const LegacyPoolPage = React.lazy(() => import('./pages/legacy/LegacyPoolPage').then(m => ({ default: m.LegacyPoolPage })));
const LegacyArtistDetailPage = React.lazy(() => import('./pages/legacy/LegacyArtistDetailPage').then(m => ({ default: m.LegacyArtistDetailPage })));
const LegacyCreatePage = React.lazy(() => import('./pages/legacy/LegacyCreatePage').then(m => ({ default: m.LegacyCreatePage })));
const LegacyLeaguesPage = React.lazy(() => import('./pages/legacy/LegacyLeaguesPage').then(m => ({ default: m.LegacyLeaguesPage })));
const LegacyLeagueDetailPage = React.lazy(() => import('./pages/legacy/LegacyLeagueDetailPage').then(m => ({ default: m.LegacyLeagueDetailPage })));
const HomePage = React.lazy(() => import('./pages/HomePage').then(m => ({ default: m.HomePage })));
const HomePageV2 = React.lazy(() => import('./pages/HomePageV2').then(m => ({ default: m.HomePageV2 })));
const RosterPage = React.lazy(() => import('./pages/RosterPage').then(m => ({ default: m.RosterPage })));
const MarketPage = React.lazy(() => import('./pages/MarketPage').then(m => ({ default: m.MarketPage })));
const LeaderboardPage = React.lazy(() => import('./pages/LeaderboardPage').then(m => ({ default: m.LeaderboardPage })));
const ArtistsPage = React.lazy(() => import('./pages/ArtistsPage').then(m => ({ default: m.ArtistsPage })));
const ArtistProfileV2Page = React.lazy(() => import('./pages/ArtistProfileV2Page').then(m => ({ default: m.ArtistProfileV2Page })));
const SettingsPage = React.lazy(() => import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const ProfilePage = React.lazy(() => import('./pages/ProfilePage').then(m => ({ default: m.ProfilePage })));
const NotFoundPage = React.lazy(() => import('./pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })));
const RulesPage = React.lazy(() => import('./pages/RulesPage').then(m => ({ default: m.RulesPage })));
const IntegrityPolicyPage = React.lazy(() => import('./pages/IntegrityPolicyPage').then(m => ({ default: m.IntegrityPolicyPage })));
const MethodologyPage = React.lazy(() => import('./pages/MethodologyPage').then(m => ({ default: m.MethodologyPage })));
const DemoWinPage = React.lazy(() => import('./pages/DemoWinPage').then(m => ({ default: m.DemoWinPage })));
const RivalriesPage = React.lazy(() => import('./pages/RivalriesPage').then(m => ({ default: m.RivalriesPage })));
const LabelPage = React.lazy(() => import('./pages/LabelPage').then(m => ({ default: m.LabelPage })));
const SettlementPage = React.lazy(() => import('./pages/SettlementPage').then(m => ({ default: m.SettlementPage })));
const StandingsPage = React.lazy(() => import('./pages/StandingsPage').then(m => ({ default: m.StandingsPage })));
const DraftPoolPage = React.lazy(() => import('./pages/DraftPoolPage').then(m => ({ default: m.DraftPoolPage })));
const AmendmentPage = React.lazy(() => import('./pages/AmendmentPage').then(m => ({ default: m.AmendmentPage })));
const NotificationsPage = React.lazy(() => import('./pages/NotificationsPage').then(m => ({ default: m.NotificationsPage })));
const MediaSourcesPage = React.lazy(() => import('./pages/admin/MediaSourcesPage').then(m => ({ default: m.MediaSourcesPage })));
const NarrativeEventsPage = React.lazy(() => import('./pages/admin/NarrativeEventsPage').then(m => ({ default: m.NarrativeEventsPage })));

// Minimal loading fallback matching brand background
const PageFallback = () => <div style={{ background: '#0A0A0A', height: '100vh' }} />;

export default function App() {
  return (
    <BrowserRouter>
      <AuthGateProvider>
      <ToastProvider>
        <TourProvider>
        <BuildVersionGuard />
        <ErrorBoundary>
          <ScrollToTop />
          <Suspense fallback={<PageFallback />}>
            <Routes>
              {/* Public auth routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/auth/callback" element={<AuthCallbackPage />} />

              {/* Public routes (no auth required) */}
              <Route path="/leaderboard" element={
                <AppShell>
                  <LeaderboardPage />
                </AppShell>
              } />
              <Route path="/profile/:handle" element={<ProfilePage />} />
              <Route path="/how-to-play" element={<Navigate to="/methodology" replace />} />
              <Route path="/integrity" element={<AppShell><IntegrityPolicyPage /></AppShell>} />
              <Route path="/methodology" element={<AppShell><MethodologyPage /></AppShell>} />
              <Route path="/rules" element={<RulesPage />} />
              <Route path="/demo-win" element={<DemoWinPage />} />

              {/* Legacy — hub is public, sub-pages vary */}
              <Route path="/legacy" element={<LegacyHubPage />} />
              <Route path="/legacy/pool" element={<LegacyPoolPage />} />
              <Route path="/legacy/pool/:id" element={<LegacyArtistDetailPage />} />
              <Route path="/legacy/create" element={
                <ProtectedRoute>
                  <LegacyCreatePage />
                </ProtectedRoute>
              } />
              <Route path="/legacy/leagues" element={<LegacyLeaguesPage />} />
              <Route path="/legacy/leagues/:id" element={<LegacyLeagueDetailPage />} />

              {/* Market page - soft gate: content visible behind modal for unauthenticated visitors */}
              <Route path="/market" element={
                <SoftGatedRoute>
                  <MarketPage />
                </SoftGatedRoute>
              } />

              {/* Artists page - fully public so visitors can browse the directory */}
              <Route path="/artists" element={<ArtistsPage />} />

              {/* ── Founding Season launch-window surfaces (FE-01) ── */}
              {/* Label page (portfolio of Calls) — public; Call Records are shareable */}
              <Route path="/label" element={<AppShell><LabelPage /></AppShell>} />
              {/* Settlement P&L ledger — public read of a settled Cycle */}
              <Route path="/settlement" element={<AppShell><SettlementPage /></AppShell>} />
              {/* The standings (overall + divisions) */}
              <Route path="/standings" element={<AppShell><StandingsPage /></AppShell>} />
              {/* Draft pool scatter (default pool view) */}
              <Route path="/pool" element={<AppShell><DraftPoolPage /></AppShell>} />
              {/* Mobile amendment flow — protected */}
              <Route path="/amend" element={
                <ProtectedRoute>
                  <AppShell><AmendmentPage /></AppShell>
                </ProtectedRoute>
              } />

              {/* Rivalries hub — soft gate */}
              <Route path="/rivalries" element={
                <SoftGatedRoute>
                  <RivalriesPage />
                </SoftGatedRoute>
              } />

              {/* Artist profile page - fully public */}
              <Route path="/artists/:slug" element={<ArtistProfileV2Page />} />

              {/* Home page — public (shows "Sign in to compete" when logged out) */}
              <Route element={<AppShell />}>
                <Route path="/" element={<Navigate to="/home" replace />} />
                <Route path="/home" element={<HomePage />} />
                {/* Preview: Concept C editorial-split redesign — promote to /home on approval */}
                <Route path="/home-v2" element={<HomePageV2 />} />
              </Route>

              {/* Protected routes (auth required) - wrapped in AppShell */}
              <Route element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }>
                <Route path="/roster" element={<RosterPage />} />
                {/* Tension Index hidden for Founding Season - redirects to home */}
                <Route path="/tension-index" element={<Navigate to="/home" replace />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/settings/invites" element={<SettingsPage />} />
                <Route path="/settings/notifications" element={<NotificationsPage />} />
              </Route>

              {/* Admin routes — require founding tier */}
              <Route path="/admin/media-sources" element={
                <ProtectedRoute>
                  <AdminGate>
                    <MediaSourcesPage />
                  </AdminGate>
                </ProtectedRoute>
              } />
              <Route path="/admin/narrative-events" element={
                <ProtectedRoute>
                  <AdminGate>
                    <NarrativeEventsPage />
                  </AdminGate>
                </ProtectedRoute>
              } />

              {/* 404 page */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
          <SigningTicker />
        </ErrorBoundary>
        </TourProvider>
      </ToastProvider>
      </AuthGateProvider>
    </BrowserRouter>
  );
}
