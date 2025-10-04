import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../services/auth.jsx";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordMessage, setForgotPasswordMessage] = useState("");
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post("/auth/login", { email, password });
      login(res.data.token, res.data.user);
      // redirect based on role
      if (res.data.user.role === "admin") navigate("/admin");
      else if (
        res.data.user.role === "manager" ||
        res.data.user.role === "finance" ||
        res.data.user.role === "director"
      )
        navigate("/manager");
      else navigate("/employee");
    } catch (err) {
      setError(err.response?.data?.error || "Login failed");
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();

    if (!forgotPasswordEmail.trim()) {
      setForgotPasswordMessage("❌ Please enter your email address");
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(forgotPasswordEmail.trim())) {
      setForgotPasswordMessage("❌ Please enter a valid email address");
      return;
    }

    // Clear previous messages and show loading
    setForgotPasswordMessage("🔄 Processing password reset...");

    try {
      const res = await api.post("/auth/forgot-password", {
        email: forgotPasswordEmail.trim(),
      });

      // Handle both email-sent and fallback responses
      if (res.data.newPassword) {
        // Fallback when email service fails
        setForgotPasswordMessage(
          `⚠️ ${res.data.message}\n\nYour new temporary password is: ${res.data.newPassword}\n\n🔐 Please copy this password and use it to log in. Change this password immediately after logging in for security.`
        );
      } else {
        // Normal email-sent response
        setForgotPasswordMessage(
          `✅ ${res.data.message}\n\n📧 Please check your email inbox (and spam folder) for your new temporary password.\n\n⏰ The password reset link will expire in 24 hours.`
        );
      }
    } catch (err) {
      const errorMessage =
        err.response?.data?.error || "Failed to reset password";
      setForgotPasswordMessage(`❌ ${errorMessage}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-2xl font-bold">E</span>
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          Welcome back
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Sign in to your Expense Manager account
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="card-odoo">
          <div className="card-body">
            {error && (
              <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-200">
                <div className="text-red-800 text-sm">{error}</div>
              </div>
            )}

            {!showForgotPassword ? (
              <form onSubmit={handleSubmit} className="form-odoo">
                <div className="form-group">
                  <label className="form-label">Email address</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Password</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center">
                    <input
                      id="remember-me"
                      name="remember-me"
                      type="checkbox"
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label
                      htmlFor="remember-me"
                      className="ml-2 block text-sm text-gray-900"
                    >
                      Remember me
                    </label>
                  </div>

                  <div className="text-sm">
                    <button
                      type="button"
                      onClick={() => setShowForgotPassword(true)}
                      className="font-medium text-blue-600 hover:text-blue-500"
                    >
                      Forgot your password?
                    </button>
                  </div>
                </div>

                <button type="submit" className="btn-odoo btn-primary w-full">
                  Sign in
                </button>
              </form>
            ) : (
              <div>
                <div className="text-center mb-6">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Reset your password
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Enter your email address and we'll send you a reset link
                  </p>
                </div>

                {forgotPasswordMessage && (
                  <div
                    className={`mb-4 p-3 rounded-md ${
                      forgotPasswordMessage.includes("✅") ||
                      forgotPasswordMessage.includes("successfully") ||
                      forgotPasswordMessage.includes("New password")
                        ? "bg-green-50 border border-green-200"
                        : "bg-red-50 border border-red-200"
                    }`}
                  >
                    <div
                      className={`text-sm whitespace-pre-line ${
                        forgotPasswordMessage.includes("✅") ||
                        forgotPasswordMessage.includes("successfully") ||
                        forgotPasswordMessage.includes("New password")
                          ? "text-green-800"
                          : "text-red-800"
                      }`}
                    >
                      {forgotPasswordMessage}
                    </div>
                    {forgotPasswordMessage.includes("✅") && (
                      <div className="mt-3 flex space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            const password = forgotPasswordMessage.match(
                              /password is: ([A-Za-z0-9!@#$%]+)/
                            )?.[1];
                            if (password) {
                              navigator.clipboard.writeText(password);
                              alert("Password copied to clipboard!");
                            }
                          }}
                          className="text-xs bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700"
                        >
                          Copy Password
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowForgotPassword(false);
                            setForgotPasswordMessage("");
                            setForgotPasswordEmail("");
                          }}
                          className="text-xs bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700"
                        >
                          Back to Login
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <form onSubmit={handleForgotPassword} className="form-odoo">
                  <div className="form-group">
                    <label className="form-label">Email address</label>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="Enter your email"
                      value={forgotPasswordEmail}
                      onChange={(e) => setForgotPasswordEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="flex space-x-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowForgotPassword(false);
                        setForgotPasswordMessage("");
                      }}
                      className="btn-odoo btn-secondary flex-1"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-odoo btn-primary flex-1"
                    >
                      Send Reset Link
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="mt-6">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-300" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-500">
                    New to Expense Manager?
                  </span>
                </div>
              </div>

              <div className="mt-6 text-center">
                <a
                  href="/signup"
                  className="font-medium text-blue-600 hover:text-blue-500"
                >
                  Create your account
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
