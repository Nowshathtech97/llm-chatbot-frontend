import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';

import OnboardingGate from './components/OnboardingGate';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import { FinancialProfileProvider } from './context/FinancialProfileContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import Analytics from './pages/Analytics';
import Business from './pages/Business';
import CreditCards from './pages/CreditCards';
import Dashboard from './pages/Dashboard';
import Home from './pages/Home';
import Investments from './pages/Investments';
import Loans from './pages/Loans';
import Login from './pages/Login';
import Onboarding from './pages/Onboarding';
import Register from './pages/Register';
import Reminders from './pages/Reminders';
import Settings from './pages/Settings';
import SavingsPlanner from './pages/SavingsPlanner';
import Transactions from './pages/Transactions';

// Makes the financial profile available to onboarding and every gated page.
function FinancialProfileLayout() {
  return (
    <FinancialProfileProvider>
      <Outlet />
    </FinancialProfileProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<FinancialProfileLayout />}>
                  <Route path="/onboarding" element={<Onboarding />} />

                  {/* Pages that require a completed financial profile. */}
                  <Route element={<OnboardingGate />}>
                    <Route path="/" element={<Home />} />
                    <Route path="/analytics" element={<Analytics />} />
                    <Route path="/savings" element={<SavingsPlanner />} />
                    <Route path="/transactions" element={<Transactions />} />
                    <Route path="/credit-cards" element={<CreditCards />} />
                    <Route path="/loans" element={<Loans />} />
                    <Route path="/investments" element={<Investments />} />
                    <Route path="/business" element={<Business />} />
                    <Route path="/reminders" element={<Reminders />} />
                    <Route path="/chat" element={<Dashboard />} />
                    <Route path="/settings" element={<Settings />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
