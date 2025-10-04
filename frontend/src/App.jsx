import React from "react";
import { Routes, Route, Link } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import EmployeeDashboard from "./pages/NewEmployeeDashboard";
import ManagerDashboard from "./pages/NewManagerDashboard";
import AdminDashboard from "./pages/NewAdminDashboard";
import Settings from "./pages/Settings";
import { AuthProvider, useAuth } from "./services/auth.jsx";
import { debugAuth } from "./services/debugAuth.js";

const ProtectedRoute = ({ children, roles }) => {
  const { user } = useAuth();
  if (!user) {
    return <div className="p-6">Please login to access this page.</div>;
  }
  if (roles && !roles.includes(user.role)) {
    return <div className="p-6">Access denied.</div>;
  }
  return children;
};

const WelcomePage = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <div className="flex justify-center mb-8">
              <div className="w-20 h-20 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
                <span className="text-white text-3xl font-bold">E</span>
              </div>
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold text-gray-900 mb-6">
              Expense Manager
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              Streamline your expense management with our professional,
              Odoo-inspired platform. Track, approve, and analyze expenses with
              ease.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              {!user ? (
                <>
                  <Link
                    to="/login"
                    className="btn-odoo btn-primary px-8 py-3 text-lg"
                  >
                    Get Started
                  </Link>
                  <Link
                    to="/signup"
                    className="btn-odoo btn-secondary px-8 py-3 text-lg"
                  >
                    Create Account
                  </Link>
                </>
              ) : (
                <Link
                  to={
                    user.role === "admin"
                      ? "/admin"
                      : user.role === "manager" || user.role === "finance"
                      ? "/manager"
                      : "/employee"
                  }
                  className="btn-odoo btn-primary px-8 py-3 text-lg"
                >
                  Go to Dashboard
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">
              Everything you need to manage expenses
            </h2>
            <p className="mt-4 text-xl text-gray-600">
              Professional-grade expense management for modern businesses
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="text-5xl mb-4">📊</div>
              <h3 className="text-xl font-semibold mb-2">Smart Analytics</h3>
              <p className="text-gray-600">
                Get insights into spending patterns and budget allocation
              </p>
            </div>
            <div className="text-center">
              <div className="text-5xl mb-4">⚡</div>
              <h3 className="text-xl font-semibold mb-2">Fast Approvals</h3>
              <p className="text-gray-600">
                Streamlined approval workflows for efficient processing
              </p>
            </div>
            <div className="text-center">
              <div className="text-5xl mb-4">🔒</div>
              <h3 className="text-xl font-semibold mb-2">Secure & Compliant</h3>
              <p className="text-gray-600">
                Enterprise-grade security with full audit trails
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          <Route
            path="/employee"
            element={
              <ProtectedRoute roles={["employee"]}>
                <EmployeeDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/manager"
            element={
              <ProtectedRoute roles={["manager", "finance"]}>
                <ManagerDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={["admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <Settings />
              </ProtectedRoute>
            }
          />
        </Routes>
      </div>
    </AuthProvider>
  );
}
