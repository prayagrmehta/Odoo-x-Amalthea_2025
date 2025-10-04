import React from "react";
import { Routes, Route, Link } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import EmployeeDashboard from "./pages/EmployeeDashboard";
import ManagerDashboard from "./pages/ManagerDashboard";
import AdminDashboard from "./pages/AdminDashboard";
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

export default function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen bg-gray-100">
        <nav className="bg-white shadow p-4 flex justify-between">
          <div className="font-bold">Expense Manager</div>
          <div className="space-x-4">
            <Link to="/">Home</Link>
            <Link to="/login">Login</Link>
          </div>
        </nav>

        <main className="p-6">
          <Routes>
            <Route
              path="/"
              element={<div>Welcome to Expense Management</div>}
            />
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
                <ProtectedRoute roles={["manager", "finance", "director"]}>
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
          </Routes>
        </main>
      </div>
    </AuthProvider>
  );
}
