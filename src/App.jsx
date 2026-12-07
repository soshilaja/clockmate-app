// src/App.jsx
import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Header from "./components/Header";
import LoginView from "./views/LoginView";
import SignupView from "./views/SignupView";
import AdminLoginView from "./views/AdminLoginView";
import DashboardView from "./views/DashboardView";
import AdminDashboardView from "./views/AdminDashboardView";
import ProtectedRoute from "./components/ProtectedRoute";
import { setupAutoSync } from "./utils/syncManager";
import { getSession } from "./utils/session";

function AppContent() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [session, setSession] = useState(getSession);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);

    const handleOffline = () => setIsOnline(false);

    // Listen for storage changes (including from Header logout)
    const handleStorageChange = () => setSession(getSession());

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("storage", handleStorageChange);

    setupAutoSync();

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  // Login views save the session themselves; this just refreshes app state.
  const handleLogin = () => setSession(getSession());

  return (
    <div className="min-h-screen bg-linear-to-br from-amber-50 via-yellow-50 to-amber-100">
      <Header session={session} />

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <Routes>
          {/* Public Routes */}
          <Route
            path="/"
            element={
              session ? (
                <Navigate to={session.user?.role === "admin" ? "/admin" : "/dashboard"} replace />
              ) : (
                <LoginView onLogin={handleLogin} />
              )
            }
          />
          <Route
            path="/signup"
            element={
              session ? (
                <Navigate to={session.user?.role === "admin" ? "/admin" : "/dashboard"} replace />
              ) : (
                <SignupView onLogin={handleLogin} />
              )
            }
          />
          <Route
            path="/admin-login"
            element={
              session ? (
                <Navigate to={session.user?.role === "admin" ? "/admin" : "/dashboard"} replace />
              ) : (
                <AdminLoginView onLogin={handleLogin} />
              )
            }
          />

          {/* Protected Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute requiredRole="employee">
                <DashboardView session={session} isOnline={isOnline} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminDashboardView />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}