import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "./components/ui/sonner";
import ScrollToTop from "./components/ScrollToTop";
import ErrorBoundary from "./components/ErrorBoundary";
import HomePage from "./pages/HomePage";
import ServicesPage from "./pages/ServicesPage";
import BookCallPage from "./pages/BookCallPage";
import OnboardingPage from "./pages/OnboardingPage";
import OnboardingSuccessPage from "./pages/OnboardingSuccessPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import ProfilePage from "./pages/ProfilePage";
import ClientDashboard from "./pages/ClientDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import GrowthAssessmentPage from "./pages/GrowthAssessmentPage";
import AssessmentResultsPage from "./pages/AssessmentResultsPage";
import BusinessLanePage from "./pages/BusinessLanePage";
import ClientOnboardingChecklist from "./pages/ClientOnboardingChecklist";
import JoinTeamPage from "./pages/JoinTeamPage";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { BrandingProvider } from "./context/BrandingContext";
import { 
  PublicOnlyGuard, 
  AdminGuard, 
  ClientGuard, 
  OnboardingGuard,
  AuthGuard 
} from "./components/RouteGuard";
import "./App.css";

// Initialize error reporter
import './services/errorReporter';

function App() {
  return (
    <ErrorBoundary componentName="App">
      <ThemeProvider>
        <AuthProvider>
          <BrandingProvider>
          <div className="App noise-overlay">
            <BrowserRouter>
              <ScrollToTop />
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<HomePage />} />
                {/* Services Pages */}
                <Route path="/services" element={<ServicesPage />} />
                <Route path="/services/:serviceId" element={<ServicesPage />} />
                {/* Legacy quiz routes - redirect to assessment */}
                <Route path="/quiz" element={<Navigate to="/assessment" replace />} />
                <Route path="/quiz/edit" element={<Navigate to="/assessment" replace />} />
                <Route path="/results/:resultId" element={<Navigate to="/assessment" replace />} />
                <Route path="/book-call" element={<BookCallPage />} />
                <Route path="/onboarding" element={<OnboardingPage />} />
                <Route path="/onboarding/success" element={<OnboardingSuccessPage />} />
                {/* Business Lane Selection + Assessment Flow */}
                <Route path="/start" element={<BusinessLanePage />} />
                <Route path="/assessment" element={<GrowthAssessmentPage />} />
                <Route path="/assessment/results/:resultId" element={<AssessmentResultsPage />} />
                
                {/* Team Invitation - Must be before auth routes */}
                <Route path="/join-team" element={<JoinTeamPage />} />
                
                {/* Auth Routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              
              {/* Protected: Profile (any authenticated user) */}
              <Route path="/profile" element={
                <AuthGuard>
                  <ProfilePage />
                </AuthGuard>
              } />
              
              {/* Client App Routes (/app/*) */}
              <Route path="/app/onboarding" element={
                <OnboardingGuard>
                  <ClientOnboardingChecklist />
                </OnboardingGuard>
              } />
              <Route path="/app/dashboard" element={
                <ClientGuard>
                  <ClientDashboard />
                </ClientGuard>
              } />
              <Route path="/app/billing" element={
                <ClientGuard requireOnboarding={false}>
                  <ClientDashboard initialTab="billing" />
                </ClientGuard>
              } />
              <Route path="/app/settings" element={
                <ClientGuard requireOnboarding={false}>
                  <ClientDashboard initialTab="settings" />
                </ClientGuard>
              } />
              <Route path="/app/*" element={
                <ClientGuard>
                  <ClientDashboard />
                </ClientGuard>
              } />
              
              {/* Legacy /dashboard route - redirect to new structure */}
              <Route path="/dashboard" element={<Navigate to="/app/dashboard" replace />} />
              
              {/* Admin Routes */}
              <Route path="/admin/*" element={
                <AdminGuard>
                  <AdminDashboard />
                </AdminGuard>
              } />
              
              {/* Catch-all redirect */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <Toaster position="top-right" />
        </div>
      </BrandingProvider>
      </AuthProvider>
    </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
