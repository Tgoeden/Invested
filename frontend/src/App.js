import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Toaster } from "./components/ui/sonner";
import { useEffect, useState } from "react";

// Pages
import BusinessCard from "./pages/BusinessCard";
import JourneyWizard from "./pages/JourneyWizard";
import AuthPage from "./pages/AuthPage";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import PaymentSuccess from "./pages/PaymentSuccess";
import SuspendedPage from "./pages/SuspendedPage";
import OnboardingWizard from "./pages/OnboardingWizard";

// Protected Route Component - redirects to onboarding if not complete
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#050505' }}>
        <div className="spinner" />
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  
  // Redirect to onboarding if not complete (unless already on onboarding)
  if (!user.onboarding_complete && window.location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }
  
  return children;
};

// Onboarding Route - only accessible if not complete
const OnboardingRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#050505' }}>
        <div className="spinner" />
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/auth" replace />;
  }
  
  // If onboarding already complete, go to dashboard
  if (user.onboarding_complete) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
};

// Admin Route Component
const AdminRoute = ({ children }) => {
  const { user, loading, isAdmin } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#050505' }}>
        <div className="spinner" />
      </div>
    );
  }
  
  if (!user || !isAdmin) {
    return <Navigate to="/admin" replace />;
  }
  
  return children;
};

// Service Worker Registration
const registerServiceWorker = async () => {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register('/service-worker.js');
      console.log('SW registered:', registration.scope);
    } catch (error) {
      console.log('SW registration failed:', error);
    }
  }
};

function AppContent() {
  const [pwaPrompt, setPwaPrompt] = useState(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);

  useEffect(() => {
    registerServiceWorker();

    // Capture install prompt
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setPwaPrompt(e);
      // Show banner after 3 seconds
      setTimeout(() => setShowInstallBanner(true), 3000);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (!pwaPrompt) return;
    
    pwaPrompt.prompt();
    const { outcome } = await pwaPrompt.userChoice;
    
    if (outcome === 'accepted') {
      setShowInstallBanner(false);
    }
    setPwaPrompt(null);
  };

  return (
    <>
      <Routes>
        {/* Public Routes */}
        <Route path="/card/:salespersonId" element={<BusinessCard />} />
        <Route path="/journey/:salespersonId" element={<JourneyWizard />} />
        <Route path="/journey/:salespersonId/:customerId" element={<JourneyWizard />} />
        <Route path="/suspended/:salespersonId" element={<SuspendedPage />} />
        
        {/* Auth Routes */}
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/admin" element={<AuthPage isAdmin />} />
        
        {/* Payment Routes */}
        <Route path="/payment/success" element={<PaymentSuccess />} />
        
        {/* Onboarding Route */}
        <Route path="/onboarding" element={
          <OnboardingRoute>
            <OnboardingWizard />
          </OnboardingRoute>
        } />
        
        {/* Protected Routes */}
        <Route path="/dashboard/*" element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        } />
        
        {/* Admin Routes */}
        <Route path="/admin/dashboard" element={
          <AdminRoute>
            <AdminDashboard />
          </AdminRoute>
        } />
        
        {/* Default Route */}
        <Route path="/" element={<Navigate to="/auth" replace />} />
      </Routes>

      {/* PWA Install Banner */}
      {showInstallBanner && (
        <div className="pwa-banner">
          <div className="flex items-center justify-between max-w-md mx-auto">
            <div>
              <p className="font-semibold text-sm">Add to Home Screen</p>
              <p className="text-xs text-zinc-400">Install for quick access</p>
            </div>
            <div className="flex gap-2">
              <button 
                onClick={() => setShowInstallBanner(false)}
                className="btn-ghost text-xs"
              >
                Later
              </button>
              <button 
                onClick={handleInstall}
                className="btn-primary text-sm py-2 px-4"
              >
                Install
              </button>
            </div>
          </div>
        </div>
      )}

      <Toaster position="top-center" richColors />
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
