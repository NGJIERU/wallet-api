import { Navigate, Outlet, Route, Routes } from 'react-router'
import { useAuth } from './auth/AuthContext'
import LoginPage from './auth/LoginPage'
import RegisterPage from './auth/RegisterPage'
import DashboardPage from './dashboard/DashboardPage'
import HistoryPage from './history/HistoryPage'
import TransactionPage from './history/TransactionPage'
import Layout from './Layout'
import MoveMoneyPage from './movemoney/MoveMoneyPage'

function SignedInOnly() {
  const { session } = useAuth()
  // The key gives every login a fresh Layout, and with it an empty data cache.
  return session ? <Layout key={session.token} /> : <Navigate to="/login" replace />
}

function SignedOutOnly() {
  return useAuth().session ? <Navigate to="/" replace /> : <Outlet />
}

export default function App() {
  return (
    <Routes>
      <Route element={<SignedOutOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
      <Route element={<SignedInOnly />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/history/:id" element={<TransactionPage />} />
        {/* The key resets the page when the user goes from one of these straight to another. */}
        <Route path="/deposit" element={<MoveMoneyPage key="deposit" kind="deposit" />} />
        <Route path="/withdraw" element={<MoveMoneyPage key="withdraw" kind="withdraw" />} />
        <Route path="/transfer" element={<MoveMoneyPage key="transfer" kind="transfer" />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
