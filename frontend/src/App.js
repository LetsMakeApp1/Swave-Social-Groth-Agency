import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "./components/ui/sonner";
import ScrollToTop from "./components/ScrollToTop";
import HomePage from "./pages/HomePage";
import QuizEditPage from "./pages/QuizEditPage";
import ResultsPage from "./pages/ResultsPage";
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
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import "./App.css";

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <div className="App noise-overlay">
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/quiz" element={<Navigate to="/assessment" replace />} />
              <Route path="/quiz/edit" element={<QuizEditPage />} />
              <Route path="/results/:resultId" element={<ResultsPage />} />
              <Route path="/book-call" element={<BookCallPage />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route path="/onboarding/success" element={<OnboardingSuccessPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/dashboard" element={<ClientDashboard />} />
              <Route path="/admin/*" element={<AdminDashboard />} />
              <Route path="/assessment" element={<GrowthAssessmentPage />} />
              <Route path="/assessment/results/:resultId" element={<AssessmentResultsPage />} />
            </Routes>
          </BrowserRouter>
          <Toaster position="top-right" />
        </div>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
