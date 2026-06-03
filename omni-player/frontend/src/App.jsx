// Re-export from config so existing imports of API_BASE_URL from App still work.
export { API_BASE_URL } from './config';
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Presentation from './pages/Presentation';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Library from './pages/Library';
import Statistics from './pages/Statistics';
import FocusMode from './pages/FocusMode';
import { useCookieTracking } from './hooks/useCookieTracking';
import { AuthProvider, useAuth } from './context/AuthContext';

/** Redirects unauthenticated users to /login. */
function ProtectedRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  useCookieTracking();

  return (
    <Routes>
      <Route path="/"                element={<Presentation />} />
      <Route path="/login"           element={<Login />} />
      <Route path="/signup"          element={<Signup />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password"  element={<ResetPassword />} />
      <Route path="/library"         element={<ProtectedRoute><Library /></ProtectedRoute>} />
      <Route path="/statistics"      element={<ProtectedRoute><Statistics /></ProtectedRoute>} />
      <Route path="/focus"           element={<ProtectedRoute><FocusMode /></ProtectedRoute>} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App;
