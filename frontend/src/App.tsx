import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/ToastProvider';
import { AppShell } from './components/AppShell';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { RecommendWizardPage } from './pages/RecommendWizardPage';
import { CostCalculatorPage } from './pages/CostCalculatorPage';
import { ComparisonPage } from './pages/ComparisonPage';
import { HistoryPage } from './pages/HistoryPage';
import { AboutPage } from './pages/AboutPage';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/auth" element={<AuthPage />} />

                <Route
                  path="/dashboard"
                  element={
                    <AppShell>
                      <ProtectedRoute>
                        <DashboardPage />
                      </ProtectedRoute>
                    </AppShell>
                  }
                />
                <Route
                  path="/recommend"
                  element={
                    <AppShell>
                      <RecommendWizardPage />
                    </AppShell>
                  }
                />
                <Route
                  path="/calculator"
                  element={
                    <AppShell>
                      <CostCalculatorPage />
                    </AppShell>
                  }
                />
                <Route
                  path="/compare"
                  element={
                    <AppShell>
                      <ComparisonPage />
                    </AppShell>
                  }
                />
                <Route
                  path="/history"
                  element={
                    <AppShell>
                      <ProtectedRoute>
                        <HistoryPage />
                      </ProtectedRoute>
                    </AppShell>
                  }
                />
                <Route
                  path="/about"
                  element={
                    <AppShell>
                      <AboutPage />
                    </AppShell>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
