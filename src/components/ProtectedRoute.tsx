import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTourContext } from '../context/TourContext';
import { AuthGateModal } from './AuthGateModal';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

// Hard gate: redirects unauthenticated users to /home
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-[#00E5FF] animate-spin mx-auto mb-4" />
          <p className="text-[#888888] text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/home" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

// Soft gate: renders the page content but overlays AuthGateModal for unauthenticated users.
// Lets visitors see the UI to get enticed, then prompts them to sign in / request invite.
// During the onboarding tour the gate is bypassed so tour steps on gated pages work cleanly.
export const SoftGatedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { user, loading } = useAuth();
  const { active: tourActive } = useTourContext();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-[#00E5FF] animate-spin mx-auto mb-4" />
          <p className="text-[#888888] text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  // Authenticated users or active tour: render content directly
  if (user || tourActive) return <>{children}</>;

  // Unauthenticated non-tour visitor: render page behind modal so the UI is visible through the blur
  return (
    <>
      <div style={{ pointerEvents: 'none', userSelect: 'none', filter: 'blur(3px)', opacity: 0.4 }}>
        {children}
      </div>
      <AuthGateModal isOpen={true} />
    </>
  );
};

// For public routes that should redirect if already logged in
export const PublicOnlyRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-[#00E5FF] animate-spin mx-auto mb-4" />
          <p className="text-[#888888] text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/home" replace />;
  }

  return <>{children}</>;
};
