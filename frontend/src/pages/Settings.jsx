import React, { useState } from "react";
import { useAuth } from "../services/auth.jsx";
import api from "../services/api";

export default function Settings() {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState({
    defaultCurrency: "USD",
    emailNotifications: true,
    darkMode: false,
    language: "en",
    dateFormat: "MM/DD/YYYY",
    numberFormat: "US",
  });

  const [profile, setProfile] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: "",
    department: "",
    manager: "",
  });

  const handlePreferenceChange = (key, value) => {
    setPreferences((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleProfileChange = (key, value) => {
    setProfile((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const saveSettings = async () => {
    // Implementation would save to backend
    console.log("Saving settings:", { profile, preferences });
    // Show success message
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="nav-odoo">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">Settings</h1>
            </div>
            <div className="flex items-center space-x-4">
              <button onClick={saveSettings} className="btn-odoo btn-primary">
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Profile Settings */}
          <div className="card-odoo">
            <div className="card-header">
              <h3 className="text-lg font-semibold text-gray-900">
                Profile Information
              </h3>
            </div>
            <div className="card-body">
              <div className="form-odoo">
                <div className="form-group">
                  <label className="form-label">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profile.name}
                    onChange={(e) =>
                      handleProfileChange("name", e.target.value)
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    value={profile.email}
                    onChange={(e) =>
                      handleProfileChange("email", e.target.value)
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={profile.phone}
                    onChange={(e) =>
                      handleProfileChange("phone", e.target.value)
                    }
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profile.department}
                    onChange={(e) =>
                      handleProfileChange("department", e.target.value)
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Password Change */}
          <PasswordChangeSection />

          {/* Preferences */}
          <div className="card-odoo">
            <div className="card-header">
              <h3 className="text-lg font-semibold text-gray-900">
                Preferences
              </h3>
            </div>
            <div className="card-body">
              <div className="form-odoo">
                <div className="form-group">
                  <label className="form-label">Default Currency</label>
                  <select
                    className="form-control"
                    value={preferences.defaultCurrency}
                    onChange={(e) =>
                      handlePreferenceChange("defaultCurrency", e.target.value)
                    }
                  >
                    <option value="USD">USD - US Dollar</option>
                    <option value="EUR">EUR - Euro</option>
                    <option value="GBP">GBP - British Pound</option>
                    <option value="INR">INR - Indian Rupee</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Date Format</label>
                  <select
                    className="form-control"
                    value={preferences.dateFormat}
                    onChange={(e) =>
                      handlePreferenceChange("dateFormat", e.target.value)
                    }
                  >
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Language</label>
                  <select
                    className="form-control"
                    value={preferences.language}
                    onChange={(e) =>
                      handlePreferenceChange("language", e.target.value)
                    }
                  >
                    <option value="en">English</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                    <option value="de">German</option>
                  </select>
                </div>

                {/* Toggle Settings */}
                <div className="space-y-4 mt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-900">
                        Email Notifications
                      </div>
                      <div className="text-sm text-gray-500">
                        Receive email updates about expense approvals
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={preferences.emailNotifications}
                        onChange={(e) =>
                          handlePreferenceChange(
                            "emailNotifications",
                            e.target.checked
                          )
                        }
                      />
                      <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-4 peer-focus:ring-blue-300 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-900">Dark Mode</div>
                      <div className="text-sm text-gray-500">
                        Switch to dark theme
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={preferences.darkMode}
                        onChange={(e) =>
                          handlePreferenceChange("darkMode", e.target.checked)
                        }
                      />
                      <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-4 peer-focus:ring-blue-300 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Data & Privacy */}
          <div className="card-odoo">
            <div className="card-header">
              <h3 className="text-lg font-semibold text-gray-900">
                Data & Privacy
              </h3>
            </div>
            <div className="card-body">
              <div className="space-y-4">
                <div className="border-b border-gray-200 pb-4">
                  <h4 className="font-medium text-gray-900 mb-2">
                    Export Data
                  </h4>
                  <p className="text-sm text-gray-600 mb-3">
                    Download all your expense data in CSV format
                  </p>
                  <button className="btn-odoo btn-secondary">
                    Export My Data
                  </button>
                </div>

                <div className="border-b border-gray-200 pb-4">
                  <h4 className="font-medium text-gray-900 mb-2">
                    Delete Account
                  </h4>
                  <p className="text-sm text-gray-600 mb-3">
                    Permanently delete your account and all associated data
                  </p>
                  <button className="btn-odoo btn-danger">
                    Delete Account
                  </button>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 mb-2">
                    Privacy Policy
                  </h4>
                  <p className="text-sm text-gray-600 mb-3">
                    Review our privacy policy and terms of service
                  </p>
                  <div className="flex space-x-3">
                    <a
                      href="#"
                      className="text-blue-600 hover:text-blue-800 text-sm"
                    >
                      Privacy Policy
                    </a>
                    <a
                      href="#"
                      className="text-blue-600 hover:text-blue-800 text-sm"
                    >
                      Terms of Service
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Password Change Component
function PasswordChangeSection() {
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handlePasswordChange = (field, value) => {
    setPasswords((prev) => ({
      ...prev,
      [field]: value,
    }));
    // Clear message when user starts typing
    if (message) setMessage("");
  };

  const validatePasswords = () => {
    if (!passwords.currentPassword.trim()) {
      setMessage("Current password is required");
      return false;
    }
    if (!passwords.newPassword.trim()) {
      setMessage("New password is required");
      return false;
    }
    if (passwords.newPassword.length < 6) {
      setMessage("New password must be at least 6 characters long");
      return false;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setMessage("New passwords do not match");
      return false;
    }
    if (passwords.currentPassword === passwords.newPassword) {
      setMessage("New password must be different from current password");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validatePasswords()) return;

    setLoading(true);
    try {
      await api.post("/auth/change-password", {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });

      setMessage("Password changed successfully!");
      setPasswords({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error) {
      const errorMessage =
        error.response?.data?.error || "Failed to change password";
      setMessage(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card-odoo">
      <div className="card-header">
        <h3 className="text-lg font-semibold text-gray-900">Change Password</h3>
        <p className="text-sm text-gray-600 mt-1">
          Update your password for better security
        </p>
      </div>
      <div className="card-body">
        {message && (
          <div
            className={`mb-4 p-3 rounded-md ${
              message.includes("successfully")
                ? "bg-green-50 border border-green-200"
                : "bg-red-50 border border-red-200"
            }`}
          >
            <div
              className={`text-sm ${
                message.includes("successfully")
                  ? "text-green-800"
                  : "text-red-800"
              }`}
            >
              {message}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-odoo">
          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="Enter your current password"
              value={passwords.currentPassword}
              onChange={(e) =>
                handlePasswordChange("currentPassword", e.target.value)
              }
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">New Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="Enter your new password"
              value={passwords.newPassword}
              onChange={(e) =>
                handlePasswordChange("newPassword", e.target.value)
              }
              required
            />
            <div className="text-xs text-gray-500 mt-1">
              Password must be at least 6 characters long
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <input
              type="password"
              className="form-control"
              placeholder="Confirm your new password"
              value={passwords.confirmPassword}
              onChange={(e) =>
                handlePasswordChange("confirmPassword", e.target.value)
              }
              required
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="btn-odoo btn-primary"
            >
              {loading ? "Changing..." : "Change Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
