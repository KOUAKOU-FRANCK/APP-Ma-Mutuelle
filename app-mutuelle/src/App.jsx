import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthProvider.jsx'
import { AppDataProvider } from './context/AppDataContext.jsx'
import { useAuth } from './context/useAuth.js'
import RequireAuth from './components/RequireAuth.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MemberDashboard from './pages/MemberDashboard.jsx'
import PaymentsPage from './pages/PaymentsPage.jsx'
import SupportPage from './pages/SupportPage.jsx'
import NewsPage from './pages/NewsPage.jsx'
import AdminPage from './pages/AdminPage.jsx'
import FinancialReportsPage from './pages/FinancialReportsPage.jsx'
import { Navigate } from 'react-router-dom'

const routerBasename = import.meta.env.DEV ? '/' : '/Mutuelle/app-mutuelle'

function HomeRedirect() {
  const { profile } = useAuth()

  return profile?.role === 'admin' ? <Navigate to="/bureau" replace /> : <Navigate to="/dashboard" replace />
}

function App() {
  return (
    <AuthProvider>
      <AppDataProvider>
        <BrowserRouter basename={routerBasename}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <RequireAuth>
                  <HomeRedirect />
                </RequireAuth>
              }
            />
            <Route
              path="/dashboard"
              element={
                <RequireAuth>
                  <MemberDashboard />
                </RequireAuth>
              }
            />
            <Route
              path="/cotisations"
              element={
                <RequireAuth>
                  <PaymentsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/entraide"
              element={
                <RequireAuth>
                  <SupportPage />
                </RequireAuth>
              }
            />
            <Route
              path="/actualites"
              element={
                <RequireAuth>
                  <NewsPage />
                </RequireAuth>
              }
            />
            <Route
              path="/bureau"
              element={
                <RequireAuth role="admin">
                  <AdminPage />
                </RequireAuth>
              }
            />
            <Route
              path="/rapports"
              element={
                <RequireAuth role="admin">
                  <FinancialReportsPage />
                </RequireAuth>
              }
            />
          </Routes>
        </BrowserRouter>
      </AppDataProvider>
    </AuthProvider>
  )
}

export default App
