import React, { useState, useEffect } from "react";
import api from "../services/api";
import { useAuth } from "../services/auth.jsx";
import AvatarDropdown from "../components/AvatarDropdown.jsx";

export default function ManagerDashboard() {
  const { user, token } = useAuth();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [approvals, setApprovals] = useState([]);
  const [exchangeRates, setExchangeRates] = useState({});
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    pendingApprovals: 0,
    approvedToday: 0,
    totalAmount: 0,
    avgProcessingTime: 0,
  });

  useEffect(() => {
    console.log("🔍 ManagerDashboard mounted");
    console.log("Current user:", user);
    console.log("Current token:", token ? "EXISTS" : "MISSING");
    console.log(
      "API Auth header:",
      api.defaults.headers.common["Authorization"]
    );

    if (user && token) {
      fetchPending();
      fetchExchangeRates();
    }
  }, [user, token]);

  const fetchPending = async () => {
    try {
      setLoading(true);
      const res = await api.get("/expenses/pending");
      setApprovals(res.data);
      calculateStats(res.data);
    } catch (error) {
      console.error("Error fetching approvals:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (approvalData = approvals) => {
    const today = new Date().toDateString();
    const approvedToday = approvalData.filter(
      (approval) =>
        approval.status === "approved" &&
        new Date(approval.updatedAt).toDateString() === today
    ).length;

    const totalAmount = approvalData.reduce(
      (sum, approval) => sum + (approval.Expense?.amount || 0),
      0
    );

    setStats({
      pendingApprovals: approvalData.filter(
        (a) => a.status === "pending" || a.status === "in_progress"
      ).length,
      approvedToday,
      totalAmount,
      avgProcessingTime: 2.5, // Mock data - could be calculated from actual data
    });
  };

  const fetchExchangeRates = async () => {
    try {
      const response = await fetch(
        "https://api.exchangerate-api.com/v4/latest/USD"
      );
      const data = await response.json();
      setExchangeRates(data.rates);
    } catch (error) {
      console.error("Failed to fetch exchange rates:", error);
    }
  };

  const convertCurrency = (amount, fromCurrency, toCurrency = "USD") => {
    if (fromCurrency === toCurrency) return amount;
    if (!exchangeRates[fromCurrency] || !exchangeRates[toCurrency])
      return amount;

    const usdAmount = amount / exchangeRates[fromCurrency];
    return usdAmount * exchangeRates[toCurrency];
  };

  const formatCurrency = (amount, currency) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(amount);
  };

  const act = async (id, action, comments = "") => {
    try {
      if (action === "approve") {
        await api.put(`/expenses/${id}/approve`, {
          comments: comments || "Approved via Manager Dashboard",
        });
      } else {
        await api.put(`/expenses/${id}/reject`, {
          comments: comments || "Rejected via Manager Dashboard",
        });
      }
      fetchPending();
    } catch (error) {
      console.error(`Error ${action}ing expense:`, error);
    }
  };

  const StatCard = ({ title, value, subtitle, icon, color = "blue" }) => (
    <div className="stat-card">
      <div className="flex items-center justify-between">
        <div>
          <div className={`text-2xl font-bold text-${color}-600`}>{value}</div>
          <div className="text-sm text-gray-600 mt-1">{title}</div>
          <div className="text-xs text-gray-500">{subtitle}</div>
        </div>
        <div className={`text-3xl text-${color}-400`}>{icon}</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="nav-odoo sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">
                Manager Dashboard
              </h1>
              <div className="ml-8 flex space-x-4">
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className={`nav-item ${
                    activeTab === "dashboard" ? "active" : ""
                  }`}
                >
                  Overview
                </button>
                <button
                  onClick={() => setActiveTab("approvals")}
                  className={`nav-item ${
                    activeTab === "approvals" ? "active" : ""
                  }`}
                >
                  Pending Approvals
                  {stats.pendingApprovals > 0 && (
                    <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                      {stats.pendingApprovals}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setActiveTab("reports")}
                  className={`nav-item ${
                    activeTab === "reports" ? "active" : ""
                  }`}
                >
                  Reports
                </button>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <AvatarDropdown />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Dashboard Tab */}
        {activeTab === "dashboard" && (
          <div className="space-y-8">
            {/* Statistics Cards */}
            <div className="grid-responsive">
              <StatCard
                title="Pending Approvals"
                value={stats.pendingApprovals}
                subtitle="Awaiting your review"
                icon="⏳"
                color="orange"
              />
              <StatCard
                title="Approved Today"
                value={stats.approvedToday}
                subtitle="Processed today"
                icon="✅"
                color="green"
              />
              <StatCard
                title="Total Amount"
                value={formatCurrency(stats.totalAmount)}
                subtitle="In pending approvals"
                icon="💰"
                color="blue"
              />
              <StatCard
                title="Avg. Processing"
                value={`${stats.avgProcessingTime} days`}
                subtitle="Average approval time"
                icon="⚡"
                color="purple"
              />
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card-odoo">
                <div className="card-header">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Quick Actions
                  </h3>
                </div>
                <div className="card-body">
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setActiveTab("approvals")}
                      className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="text-center">
                        <div className="text-2xl mb-2">📋</div>
                        <div className="text-sm font-medium">
                          Review Expenses
                        </div>
                      </div>
                    </button>
                    <button
                      onClick={() => setActiveTab("reports")}
                      className="flex items-center justify-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="text-center">
                        <div className="text-2xl mb-2">📊</div>
                        <div className="text-sm font-medium">View Reports</div>
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              <div className="card-odoo">
                <div className="card-header">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Recent Activity
                  </h3>
                </div>
                <div className="card-body">
                  {loading ? (
                    <div className="flex justify-center py-4">
                      <div className="spinner"></div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {approvals.slice(0, 3).map((approval) => (
                        <div
                          key={approval.id}
                          className="flex justify-between items-center py-2 border-b border-gray-100 last:border-b-0"
                        >
                          <div>
                            <div className="font-medium text-sm">
                              {approval.Expense?.User?.name || "Unknown User"}
                            </div>
                            <div className="text-xs text-gray-500">
                              {approval.Expense?.description ||
                                "No description"}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-semibold text-sm">
                              {formatCurrency(
                                approval.Expense?.amount || 0,
                                approval.Expense?.currency || "USD"
                              )}
                            </div>
                            <span
                              className={`status-badge status-${approval.status} text-xs`}
                            >
                              {approval.status}
                            </span>
                          </div>
                        </div>
                      ))}
                      {approvals.length === 0 && (
                        <div className="text-center text-gray-500 py-4">
                          No pending approvals
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Approvals Tab */}
        {activeTab === "approvals" && (
          <div className="space-y-6">
            <div className="card-odoo">
              <div className="card-header">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Pending Approvals
                  </h3>
                  <div className="text-sm text-gray-500">
                    {stats.pendingApprovals} items awaiting review
                  </div>
                </div>
              </div>
              <div className="card-body">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <div className="spinner"></div>
                  </div>
                ) : approvals.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <div className="text-4xl mb-4">✅</div>
                    <div>All caught up!</div>
                    <div className="text-sm mt-1">
                      No pending approvals at the moment.
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="table-odoo">
                      <thead>
                        <tr>
                          <th>Employee</th>
                          <th>Date</th>
                          <th>Description</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {approvals.map((approval) => (
                          <tr key={approval.id}>
                            <td>
                              <div>
                                <div className="font-medium">
                                  {approval.Expense?.User?.name || "Unknown"}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {approval.Expense?.User?.email}
                                </div>
                              </div>
                            </td>
                            <td>
                              {new Date(
                                approval.Expense?.date ||
                                  approval.Expense?.createdAt
                              ).toLocaleDateString()}
                            </td>
                            <td>
                              <div>
                                <div className="font-medium">
                                  {approval.Expense?.description ||
                                    "No description"}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {approval.Expense?.merchant}
                                </div>
                              </div>
                            </td>
                            <td className="font-semibold">
                              {formatCurrency(
                                approval.Expense?.amount || 0,
                                approval.Expense?.currency || "USD"
                              )}
                              {approval.Expense?.currency !== "USD" && (
                                <div className="text-xs text-gray-500">
                                  ≈{" "}
                                  {formatCurrency(
                                    convertCurrency(
                                      approval.Expense?.amount || 0,
                                      approval.Expense?.currency || "USD",
                                      "USD"
                                    ),
                                    "USD"
                                  )}
                                </div>
                              )}
                            </td>
                            <td>
                              <span
                                className={`status-badge status-${approval.status}`}
                              >
                                {approval.status}
                              </span>
                            </td>
                            <td>
                              {(approval.status === "pending" ||
                                approval.status === "in_progress") && (
                                <div className="flex space-x-2">
                                  <button
                                    onClick={() =>
                                      act(approval.Expense?.id, "approve")
                                    }
                                    className="btn-odoo btn-success text-sm px-3 py-1"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    onClick={() =>
                                      act(approval.Expense?.id, "reject")
                                    }
                                    className="btn-odoo btn-danger text-sm px-3 py-1"
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Reports Tab */}
        {activeTab === "reports" && (
          <div className="space-y-6">
            <div className="card-odoo">
              <div className="card-header">
                <h3 className="text-lg font-semibold text-gray-900">
                  Approval Analytics
                </h3>
              </div>
              <div className="card-body">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="chart-container">
                    <h4 className="font-semibold mb-4">Approval Trends</h4>
                    <div className="h-64 flex items-center justify-center text-gray-500">
                      <div className="text-center">
                        <div className="text-4xl mb-2">📈</div>
                        <div>Approval trends chart</div>
                        <div className="text-sm mt-1">
                          (Integration with charting library needed)
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="chart-container">
                    <h4 className="font-semibold mb-4">
                      Processing Time Distribution
                    </h4>
                    <div className="h-64 flex items-center justify-center text-gray-500">
                      <div className="text-center">
                        <div className="text-4xl mb-2">⏱️</div>
                        <div>Processing time analysis</div>
                        <div className="text-sm mt-1">
                          (Integration with charting library needed)
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
