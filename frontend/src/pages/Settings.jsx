import React, { useState } from "react";
import { useAuth } from "../services/auth.jsx";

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

          {/* Security */}
          <div className="card-odoo">
            <div className="card-header">
              <h3 className="text-lg font-semibold text-gray-900">Security</h3>
            </div>
            <div className="card-body">
              <div className="form-odoo">
                <div className="form-group">
                  <label className="form-label">Current Password</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Enter current password"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">New Password</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Enter new password"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm New Password</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Confirm new password"
                  />
                </div>
                <button className="btn-odoo btn-primary">
                  Update Password
                </button>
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
