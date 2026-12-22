import { lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { AuthPage } from '../features/auth/AuthPage';
import { ProtectedRoute } from './ProtectedRoute';

const DashboardPage = lazy(() => import('../features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const ProfilePage = lazy(() => import('../features/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const RecommendationsPage = lazy(() => import('../features/recommendations/RecommendationsPage').then((m) => ({ default: m.RecommendationsPage })));
const RoadmapPage = lazy(() => import('../features/phase3/RoadmapPage').then((m) => ({ default: m.RoadmapPage })));
const ResourceLibraryPage = lazy(() => import('../features/phase3/ResourceLibraryPage').then((m) => ({ default: m.ResourceLibraryPage })));
const AIMentorPage = lazy(() => import('../features/phase3/AIMentorPage').then((m) => ({ default: m.AIMentorPage })));
const ProgressPage = lazy(() => import('../features/progress/ProgressPage').then((m) => ({ default: m.ProgressPage })));
const CareerGuidancePage = lazy(() => import('../features/career/CareerGuidancePage').then((m) => ({ default: m.CareerGuidancePage })));
const SettingsPage = lazy(() => import('../features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));

function ProtectedShell({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}

function PageLoader() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status" aria-live="polite" aria-busy="true">
      <span className="material-symbols-outlined animate-spin text-emerald-primary text-3xl" aria-hidden="true">progress_activity</span>
      <span className="sr-only">Loading page…</span>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/register" element={<AuthPage />} />

        <Route path="/dashboard" element={<ProtectedShell><DashboardPage /></ProtectedShell>} />
        <Route path="/profile" element={<ProtectedShell><ProfilePage /></ProtectedShell>} />
        <Route path="/recommendations" element={<ProtectedShell><RecommendationsPage /></ProtectedShell>} />
        <Route path="/roadmap" element={<ProtectedShell><RoadmapPage /></ProtectedShell>} />
        <Route path="/resources" element={<ProtectedShell><ResourceLibraryPage /></ProtectedShell>} />
        <Route path="/mentor" element={<ProtectedShell><AIMentorPage /></ProtectedShell>} />
        <Route path="/progress" element={<ProtectedShell><ProgressPage /></ProtectedShell>} />
        <Route path="/career" element={<ProtectedShell><CareerGuidancePage /></ProtectedShell>} />
        <Route path="/settings" element={<ProtectedShell><SettingsPage /></ProtectedShell>} />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
  );
}
