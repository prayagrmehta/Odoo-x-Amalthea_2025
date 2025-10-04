import React, { useState, useEffect } from "react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Area, AreaChart
} from 'recharts';
import { 
  Users, DollarSign, FileText, Clock, TrendingUp, TrendingDown,
  Filter, Search, Download, MoreHorizontal, Eye, Edit, Trash2,
  Plus, Settings, CheckCircle, XCircle, AlertCircle
} from 'lucide-react';
import api from "../services/api";
import { useAuth } from "../services/auth.jsx";
import AvatarDropdown from "../components/AvatarDropdown.jsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { 
  convertCurrency, 
  formatCurrency, 
  getAvailableCurrencies, 
  convertAndSumExpenses,
  groupExpensesByCurrency 
} from "../services/currency";

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

export default function AdminDashboard() {
  const { user, token } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [users, setUsers] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [approvalRules, setApprovalRules] = useState([]);
  const [loading, setLoading] = useState(true);

  // Debug: log authentication state
  console.log("AdminDashboard - User:", user);
  console.log("AdminDashboard - Token:", token);
  console.log("AdminDashboard - API Headers:", api.defaults.headers.common);
  const [showUserForm, setShowUserForm] = useState(false);
  const [showRuleForm, setShowRuleForm] = useState(false);


  // User form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("employee");
  const [managerId, setManagerId] = useState("");


  // Rule form state
  const [newRule, setNewRule] = useState({
    rule_type: "percentage",
    threshold: 50,
    approver_id: "",
    step_order: [],
    amount_threshold: 0,
    is_sequential: false,
  });

  const [stats, setStats] = useState({
    totalUsers: 0,
    totalExpenses: 0,
    pendingApprovals: 0,
    totalAmount: 0,
    activeRules: 0,
    activeRules: 0,
  });

  useEffect(() => {
    if (user && user.role === "admin") {
      fetchData();
    } else if (user && user.role !== "admin") {
      console.error("User is not admin:", user);
      alert("Access denied: Admin role required");
    } else if (!user && !token) {
      console.error("No user or token found");
      alert("Please login first");
    }
  }, [user, token]);

  useEffect(() => {
    // Recalculate stats when currency changes
    if (expenses.length > 0) {
      calculateStats();
    }
  }, [selectedCurrency, expenses]);

  const fetchData = async () => {
    try {
      setLoading(true);
      await Promise.all([fetchUsers(), fetchExpenses(), fetchApprovalRules()]);
      await Promise.all([fetchUsers(), fetchExpenses(), fetchApprovalRules()]);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = () => {
    const totalAmount = convertAndSumExpenses(expenses, selectedCurrency);
    const pendingExpenses = expenses.filter(e => e.status === 'pending');
    
    setStats({
      totalUsers: users.length,
      totalExpenses: expenses.length,
      pendingApprovals: pendingExpenses.length,
      totalAmount: totalAmount,
      activeRules: approvalRules.length,
    });
  };

  // Generate chart data for expenses by month
  const getExpensesByMonth = () => {
    const monthlyData = {};
    
    expenses.forEach(expense => {
      const date = new Date(expense.created_at);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthName = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { month: monthName, amount: 0, count: 0 };
      }
      
      const convertedAmount = convertCurrency(
        expense.amount,
        expense.currency || 'USD',
        selectedCurrency
      );
      
      monthlyData[monthKey].amount += convertedAmount;
      monthlyData[monthKey].count += 1;
    });

    return Object.values(monthlyData).sort((a, b) => a.month.localeCompare(b.month));
  };

  // Generate data for expenses by status
  const getExpensesByStatus = () => {
    const statusData = {};
    
    expenses.forEach(expense => {
      const status = expense.status || 'pending';
      if (!statusData[status]) {
        statusData[status] = { status, amount: 0, count: 0 };
      }
      
      const convertedAmount = convertCurrency(
        expense.amount,
        expense.currency || 'USD',
        selectedCurrency
      );
      
      statusData[status].amount += convertedAmount;
      statusData[status].count += 1;
    });

    return Object.values(statusData);
  };

  // Generate data for expenses by currency (original currencies)
  const getExpensesByCurrency = () => {
    const currencyGroups = groupExpensesByCurrency(expenses);
    
    return Object.entries(currencyGroups).map(([currency, data]) => ({
      currency,
      amount: data.total,
      count: data.count,
      convertedAmount: convertCurrency(data.total, currency, selectedCurrency)
    }));
  };

  const fetchUsers = async () => {
    try {
      console.log(
        "Fetching users with token:",
        api.defaults.headers.common.Authorization
      );
      const res = await api.get("/users");
      setUsers(res.data);
      return res.data;
    } catch (error) {
      console.error("Error fetching users:", error);
      console.error("Error details:", error.response?.data);
      console.error("Error status:", error.response?.status);
      return [];
    }
  };

  const fetchExpenses = async () => {
    try {
      const res = await api.get("/expenses/all");
      setExpenses(res.data);
      return res.data;
    } catch (error) {
      console.error("Error fetching expenses:", error);
      return [];
    }
  };

  const fetchApprovalRules = async () => {
    try {
      const res = await api.get("/approval-rules");
      setApprovalRules(res.data);
      return res.data;
    } catch (error) {
      console.error("Error fetching approval rules:", error);
      return [];
    }
  };

  const calculateStats = () => {
    const pendingExpenses = expenses.filter(
      (exp) => exp.status === "pending" || exp.status === "in_progress"
    const pendingExpenses = expenses.filter(
      (exp) => exp.status === "pending" || exp.status === "in_progress"
    );
    const totalAmount = expenses.reduce(
      (sum, exp) => sum + (exp.amount || 0),
      0
    );
    const totalAmount = expenses.reduce(
      (sum, exp) => sum + (exp.amount || 0),
      0
    );

    return {
      totalUsers: users.length,
      totalExpenses: expenses.length,
      pendingApprovals: pendingExpenses.length,
      totalAmount,
      activeRules: approvalRules.length,
      activeRules: approvalRules.length,
    };
  };

  const createUser = async (e) => {
    e.preventDefault();
    try {
      await api.post("/users", {
        name,
        email,
        password,
        role,
        manager_id: managerId || null,
      });
      resetUserForm();
      setShowUserForm(false);
      fetchUsers();
    } catch (error) {
      console.error("Error creating user:", error);
    }
  };

  const resetUserForm = () => {
    setName("");
    setEmail("");
    setPassword("");
    setRole("employee");
    setManagerId("");
  };

  const changeRole = async (id, newRole) => {
    try {
      await api.put(`/users/${id}/role`, { role: newRole });
      fetchUsers();
    } catch (error) {
      console.error("Error changing role:", error);
    }
  };

  const assignManager = async (employeeId, managerId) => {
    try {
      await api.put(`/users/${employeeId}/manager`, {
        manager_id: managerId || null,
      });
      fetchUsers();
    } catch (error) {
      console.error("Error assigning manager:", error);
    }
  };

  const createApprovalRule = async (e) => {
    e.preventDefault();
    try {
      await api.post("/approval-rules", newRule);
      setNewRule({
        rule_type: "percentage",
        threshold: 50,
        approver_id: "",
        step_order: [],
        amount_threshold: 0,
        is_sequential: false,
      });
      setShowRuleForm(false);
      fetchApprovalRules();
    } catch (error) {
      console.error("Error creating approval rule:", error);
    }
  };

  const deleteApprovalRule = async (ruleId) => {
    if (window.confirm("Are you sure you want to delete this approval rule?")) {
      try {
        await api.delete(`/approval-rules/${ruleId}`);
        fetchApprovalRules();
      } catch (error) {
        console.error("Error deleting approval rule:", error);
        alert("Failed to delete approval rule. Please try again.");
      }
    }
  };

  const formatCurrency = (amount, currency = "USD") => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
    }).format(amount);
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

    };

  const StatCard = ({ title, value, icon: Icon, trend, change }) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {trend && (
          <p className="text-xs text-muted-foreground">
            <span className={`inline-flex items-center ${
              trend === 'up' ? 'text-green-600' : 'text-red-600'
            }`}>
              {trend === 'up' ? <TrendingUp className="h-3 w-3 mr-1" /> : <TrendingDown className="h-3 w-3 mr-1" />}
              {change}
            </span>
            {" from last month"}
          </p>
        )}
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
          <p className="mt-4 text-gray-600">Loading dashboard data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Debug Info */}
      {(!user || user.role !== "admin") && (
        <div
          className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative"
          role="alert"
        >
          <strong className="font-bold">Authentication Issue!</strong>
          <span className="block sm:inline">
            {" "}
            User: {JSON.stringify(user)}, Token: {token ? "Present" : "Missing"}
          </span>
        </div>
      )}

      {/* Header */}
      <div className="nav-odoo sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">
                Admin Dashboard
              </h1>
              <h1 className="text-xl font-bold text-gray-900">
                Admin Dashboard
              </h1>
              <div className="ml-8 flex space-x-4">
                <button
                  onClick={() => setActiveTab("overview")}
                  className={`nav-item ${
                    activeTab === "overview" ? "active" : ""
                  }`}
                  className={`nav-item ${
                    activeTab === "overview" ? "active" : ""
                  }`}
                >
                  Overview
                </button>
                <button
                  onClick={() => setActiveTab("users")}
                  className={`nav-item ${
                    activeTab === "users" ? "active" : ""
                  }`}
                  className={`nav-item ${
                    activeTab === "users" ? "active" : ""
                  }`}
                >
                  Users
                </button>
                <button
                  onClick={() => setActiveTab("expenses")}
                  className={`nav-item ${
                    activeTab === "expenses" ? "active" : ""
                  }`}
                  className={`nav-item ${
                    activeTab === "expenses" ? "active" : ""
                  }`}
                >
                  All Expenses
                </button>
                <button
                  onClick={() => setActiveTab("rules")}
                  className={`nav-item ${
                    activeTab === "rules" ? "active" : ""
                  }`}
                  className={`nav-item ${
                    activeTab === "rules" ? "active" : ""
                  }`}
                >
                  Approval Rules
                </button>
                <button
                  onClick={() => setActiveTab("reports")}
                  className={`nav-item ${
                    activeTab === "reports" ? "active" : ""
                  }`}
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
        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            {/* Statistics Cards */}
            <div className="grid-responsive">
              <StatCard
                title="Total Users"
                value={currentStats.totalUsers}
                subtitle="Active accounts"
                icon="👥"
                color="blue"
              />
              <StatCard
                title="Total Expenses"
                value={currentStats.totalExpenses}
                subtitle="All time submissions"
                icon="📊"
                color="green"
              />
              <StatCard
                title="Pending Approvals"
                value={currentStats.pendingApprovals}
                subtitle="Awaiting review"
                icon="⏳"
                color="orange"
              />
              <StatCard
                title="Total Amount"
                value={formatCurrency(currentStats.totalAmount)}
                subtitle="Expense value"
                icon="💰"
                color="purple"
              />
            </div>

            {/* Quick Actions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="card-odoo">
                <div className="card-header">
                  <h3 className="text-lg font-semibold text-gray-900">
                    User Management
                  </h3>
                  <h3 className="text-lg font-semibold text-gray-900">
                    User Management
                  </h3>
                </div>
                <div className="card-body">
                  <div className="space-y-3">
                    <button
                      onClick={() => setShowUserForm(true)}
                      className="w-full btn-odoo btn-primary"
                    >
                      <span className="mr-2">+</span>
                      Add New User
                    </button>
                    <button
                      onClick={() => setActiveTab("users")}
                      className="w-full btn-odoo btn-secondary"
                    >
                      Manage Users
                    </button>
                  </div>
                </div>
              </div>

              <div className="card-odoo">
                <div className="card-header">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Approval Rules
                  </h3>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Approval Rules
                  </h3>
                </div>
                <div className="card-body">
                  <div className="space-y-3">
                    <button
                      onClick={() => setShowRuleForm(true)}
                      className="w-full btn-odoo btn-primary"
                    >
                      <span className="mr-2">+</span>
                      Create Rule
                    </button>
                    <button
                      onClick={() => setActiveTab("rules")}
                      className="w-full btn-odoo btn-secondary"
                    >
                      Manage Rules
                    </button>
                  </div>
                  <div className="text-sm text-gray-500 mt-2">
                    {currentStats.activeRules} active rules
                  </div>
                </div>
              </div>

              <div className="card-odoo">
                <div className="card-header">
                  <h3 className="text-lg font-semibold text-gray-900">
                    System Reports
                  </h3>
                  <h3 className="text-lg font-semibold text-gray-900">
                    System Reports
                  </h3>
                </div>
                <div className="card-body">
                  <div className="space-y-3">
                    <button
                      onClick={() => setActiveTab("reports")}
                      className="w-full btn-odoo btn-primary"
                    >
                      View Reports
                    </button>
                    <button
                      onClick={() => setActiveTab("expenses")}
                      className="w-full btn-odoo btn-secondary"
                    >
                      All Expenses
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="card-odoo">
              <div className="card-header">
                <h3 className="text-lg font-semibold text-gray-900">
                  Recent Activity
                </h3>
                <h3 className="text-lg font-semibold text-gray-900">
                  Recent Activity
                </h3>
              </div>
              <div className="card-body">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <div className="spinner"></div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="table-odoo">
                      <thead>
                        <tr>
                          <th>User</th>
                          <th>Action</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {expenses.slice(0, 5).map((expense) => (
                          <tr key={expense.id}>
                            <td>{expense.User?.name || "Unknown"}</td>
                            <td>
                              {expense.description || "Expense submitted"}
                            </td>
                            <td>{expense.User?.name || "Unknown"}</td>
                            <td>
                              {expense.description || "Expense submitted"}
                            </td>
                            <td className="font-semibold">
                              {formatCurrency(expense.amount, expense.currency)}
                            </td>
                            <td>
                              <span
                                className={`status-badge status-${expense.status}`}
                              >
                              <span
                                className={`status-badge status-${expense.status}`}
                              >
                                {expense.status}
                              </span>
                            </td>
                            <td>
                              {new Date(expense.createdAt).toLocaleDateString()}
                            </td>
                            <td>
                              {new Date(expense.createdAt).toLocaleDateString()}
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

        {/* Users Tab */}
        {activeTab === "users" && (
          <div className="space-y-6">
            <div className="card-odoo">
              <div className="card-header">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-gray-900">
                    User Management
                  </h3>
                  <h3 className="text-lg font-semibold text-gray-900">
                    User Management
                  </h3>
                  <button
                    onClick={() => setShowUserForm(true)}
                    className="btn-odoo btn-primary"
                  >
                    <span className="mr-2">+</span>
                    Add User
                  </button>
                </div>
              </div>
              <div className="card-body">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <div className="spinner"></div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="table-odoo">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Role</th>
                          <th>Manager</th>
                          <th>Joined</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map((user) => (
                          <tr key={user.id}>
                            <td className="font-medium">{user.name}</td>
                            <td>{user.email}</td>
                            <td>
                              <span
                                className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                  user.role === "admin"
                                    ? "bg-purple-100 text-purple-800"
                                    : user.role === "manager"
                                    ? "bg-blue-100 text-blue-800"
                                    : user.role === "finance"
                                    ? "bg-green-100 text-green-800"
                                    : "bg-gray-100 text-gray-800"
                                }`}
                              >
                              <span
                                className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                  user.role === "admin"
                                    ? "bg-purple-100 text-purple-800"
                                    : user.role === "manager"
                                    ? "bg-blue-100 text-blue-800"
                                    : user.role === "finance"
                                    ? "bg-green-100 text-green-800"
                                    : "bg-gray-100 text-gray-800"
                                }`}
                              >
                                {user.role}
                              </span>
                            </td>
                            <td>
                              <select
                                value={user.manager_id || ""}
                                onChange={(e) =>
                                  assignManager(user.id, e.target.value)
                                }
                                className="text-sm border border-gray-300 rounded px-2 py-1 w-full"
                                disabled={
                                  user.role === "admin" ||
                                  user.role === "director"
                                }
                              >
                                <option value="">No Manager</option>
                                {users
                                  .filter(
                                    (u) =>
                                      u.id !== user.id &&
                                      (u.role === "manager" ||
                                        u.role === "director")
                                  )
                                  .map((manager) => (
                                    <option key={manager.id} value={manager.id}>
                                      {manager.name} ({manager.role})
                                    </option>
                                  ))}
                              </select>
                              {user.manager && (
                                <div className="text-xs text-gray-500 mt-1">
                                  Reports to: {user.manager.name}
                                </div>
                              )}
                            </td>
                            <td>
                              {new Date(user.createdAt).toLocaleDateString()}
                            </td>
                            <td>
                              <select
                                value={user.role}
                                onChange={(e) =>
                                  changeRole(user.id, e.target.value)
                                }
                                onChange={(e) =>
                                  changeRole(user.id, e.target.value)
                                }
                                className="text-sm border border-gray-300 rounded px-2 py-1"
                              >
                                <option value="employee">Employee</option>
                                <option value="manager">Manager</option>
                                <option value="finance">Finance</option>
                                <option value="director">Director</option>
                                <option value="admin">Admin</option>
                              </select>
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

        {/* Expenses Tab */}
        {activeTab === "expenses" && (
          <div className="space-y-6">
            <div className="card-odoo">
              <div className="card-header">
                <h3 className="text-lg font-semibold text-gray-900">
                  All Expenses
                </h3>
                <h3 className="text-lg font-semibold text-gray-900">
                  All Expenses
                </h3>
              </div>
              <div className="card-body">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <div className="spinner"></div>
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
                          <th>Created</th>
                        </tr>
                      </thead>
                      <tbody>
                        {expenses.map((expense) => (
                          <tr key={expense.id}>
                            <td>{expense.User?.name || "Unknown"}</td>
                            <td>
                              {new Date(
                                expense.date || expense.createdAt
                              ).toLocaleDateString()}
                            </td>
                            <td className="font-medium">
                              {expense.description || "No description"}
                            </td>
                            <td>{expense.User?.name || "Unknown"}</td>
                            <td>
                              {new Date(
                                expense.date || expense.createdAt
                              ).toLocaleDateString()}
                            </td>
                            <td className="font-medium">
                              {expense.description || "No description"}
                            </td>
                            <td className="font-semibold">
                              {formatCurrency(expense.amount, expense.currency)}
                            </td>
                            <td>
                              <span
                                className={`status-badge status-${expense.status}`}
                              >
                              <span
                                className={`status-badge status-${expense.status}`}
                              >
                                {expense.status}
                              </span>
                            </td>
                            <td>
                              {new Date(expense.createdAt).toLocaleDateString()}
                            </td>
                            <td>
                              {new Date(expense.createdAt).toLocaleDateString()}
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

        {/* Rules Tab */}
        {activeTab === "rules" && (
          <div className="space-y-6">
            <div className="card-odoo">
              <div className="card-header">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Approval Rules
                  </h3>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Approval Rules
                  </h3>
                  <button
                    onClick={() => setShowRuleForm(true)}
                    className="btn-odoo btn-primary"
                  >
                    <span className="mr-2">+</span>
                    Create Rule
                  </button>
                </div>
              </div>
              <div className="card-body">
                {approvalRules.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <div className="text-4xl mb-4">⚙️</div>
                    <div>No approval rules configured</div>
                    <button
                      onClick={() => setShowRuleForm(true)}
                      className="btn-odoo btn-primary mt-4"
                    >
                      Create your first rule
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {approvalRules.map((rule) => (
                      <div
                        key={rule.id}
                        className="border border-gray-200 rounded-lg p-4 hover:border-gray-300 transition-colors"
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-2">
                              <h4 className="font-semibold text-gray-900">
                                {rule.ruleType.charAt(0).toUpperCase() +
                                  rule.ruleType.slice(1)}{" "}
                                Rule
                              </h4>
                              <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                Active
                              </span>
                            </div>
                            <div className="space-y-1">
                              <p className="text-sm text-gray-600">
                                💰 Amount threshold:{" "}
                                {formatCurrency(rule.amountThreshold || 0)}
                              </p>
                              {rule.threshold && (
                                <p className="text-sm text-gray-600">
                                  📊 Threshold: {rule.threshold}% of approvers
                                  required
                                </p>
                              )}
                              {rule.stepOrder && (
                                <p className="text-sm text-gray-600">
                                  🔄 Steps:{" "}
                                  {JSON.parse(rule.stepOrder).join(" → ")}
                                </p>
                              )}
                              {rule.Approver && (
                                <p className="text-sm text-gray-600">
                                  👤 Specific Approver: {rule.Approver.name}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2 ml-4">
                            <button
                              onClick={() => deleteApprovalRule(rule.id)}
                              className="btn-odoo btn-secondary py-1 px-3 text-xs hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                              title="Delete Rule"
                            >
                              🗑️ Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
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
                  System Reports
                </h3>
                <h3 className="text-lg font-semibold text-gray-900">
                  System Reports
                </h3>
              </div>
              <div className="card-body">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="chart-container">
                    <h4 className="font-semibold mb-4">User Growth</h4>
                    <div className="h-64 flex items-center justify-center text-gray-500">
                      <div className="text-center">
                        <div className="text-4xl mb-2">📈</div>
                        <div>User growth chart</div>
                        <div className="text-sm mt-1">
                          (Chart integration needed)
                        </div>
                        <div className="text-sm mt-1">
                          (Chart integration needed)
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="chart-container">
                    <h4 className="font-semibold mb-4">Expense Distribution</h4>
                    <div className="h-64 flex items-center justify-center text-gray-500">
                      <div className="text-center">
                        <div className="text-4xl mb-2">🥧</div>
                        <div>Expense distribution</div>
                        <div className="text-sm mt-1">
                          (Chart integration needed)
                        </div>
                        <div className="text-sm mt-1">
                          (Chart integration needed)
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add User Modal */}
        {showUserForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
              <div className="card-header">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Add New User
                  </h3>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Add New User
                  </h3>
                  <button
                    onClick={() => {
                      setShowUserForm(false);
                      resetUserForm();
                    }}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="card-body">
                <form onSubmit={createUser} className="form-odoo">
                  <div className="form-group">
                    <label className="form-label">Name *</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email *</label>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="user@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Password *</label>
                    <input
                      type="password"
                      className="form-control"
                      placeholder="Secure password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Role</label>
                    <select
                      className="form-control"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                    >
                      <option value="employee">Employee</option>
                      <option value="manager">Manager</option>
                      <option value="finance">Finance</option>
                      <option value="director">Director</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Manager</label>
                    <select
                      className="form-control"
                      value={managerId}
                      onChange={(e) => setManagerId(e.target.value)}
                    >
                      <option value="">Select a manager</option>
                      {users
                        .filter(
                          (u) => u.role === "manager" || u.role === "director"
                        )
                        .map((manager) => (
                          <option key={manager.id} value={manager.id}>
                            {manager.name}
                          </option>
                        ))}
                      {users
                        .filter(
                          (u) => u.role === "manager" || u.role === "director"
                        )
                        .map((manager) => (
                          <option key={manager.id} value={manager.id}>
                            {manager.name}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div className="flex justify-end space-x-4 mt-6">
                    <button
                      type="button"
                      onClick={() => {
                        setShowUserForm(false);
                        resetUserForm();
                      }}
                      className="btn-odoo btn-secondary"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-odoo btn-primary">
                    <button type="submit" className="btn-odoo btn-primary">
                      Create User
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* Add Rule Modal */}
        {showRuleForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
              <div className="card-header">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Create Approval Rule
                  </h3>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Create Approval Rule
                  </h3>
                  <button
                    onClick={() => setShowRuleForm(false)}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="card-body">
                <form onSubmit={createApprovalRule} className="form-odoo">
                  <div className="form-group">
                    <label className="form-label">Rule Type</label>
                    <select
                      className="form-control"
                      value={newRule.rule_type}
                      onChange={(e) =>
                        setNewRule({ ...newRule, rule_type: e.target.value })
                      }
                      onChange={(e) =>
                        setNewRule({ ...newRule, rule_type: e.target.value })
                      }
                    >
                      <option value="percentage">Percentage Based</option>
                      <option value="specific_approver">
                        Specific Approver
                      </option>
                      <option value="specific_approver">
                        Specific Approver
                      </option>
                      <option value="sequential">Sequential</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount Threshold</label>
                    <input
                      type="number"
                      step="0.01"
                      className="form-control"
                      placeholder="0.00"
                      value={newRule.amount_threshold}
                      onChange={(e) =>
                        setNewRule({
                          ...newRule,
                          amount_threshold: parseFloat(e.target.value),
                        })
                      }
                      onChange={(e) =>
                        setNewRule({
                          ...newRule,
                          amount_threshold: parseFloat(e.target.value),
                        })
                      }
                    />
                  </div>
                  {newRule.rule_type === "percentage" && (
                  {newRule.rule_type === "percentage" && (
                    <div className="form-group">
                      <label className="form-label">Threshold Percentage</label>
                      <input
                        type="number"
                        className="form-control"
                        placeholder="50"
                        value={newRule.threshold}
                        onChange={(e) =>
                          setNewRule({
                            ...newRule,
                            threshold: parseInt(e.target.value),
                          })
                        }
                        onChange={(e) =>
                          setNewRule({
                            ...newRule,
                            threshold: parseInt(e.target.value),
                          })
                        }
                      />
                    </div>
                  )}
                  {newRule.rule_type === "sequential" && (
                    <div className="form-group">
                      <label className="form-label">
                        Approval Steps (in order)
                      </label>
                      <div className="space-y-2">
                        {newRule.step_order.map((step, index) => (
                          <div
                            key={index}
                            className="flex items-center space-x-2"
                          >
                            <span className="text-sm font-medium w-12">
                              Step {index + 1}:
                            </span>
                            <select
                              className="form-control flex-1"
                              value={step}
                              onChange={(e) => {
                                const newSteps = [...newRule.step_order];
                                newSteps[index] = e.target.value;
                                setNewRule({
                                  ...newRule,
                                  step_order: newSteps,
                                });
                              }}
                            >
                              <option value="">Select Role</option>
                              <option value="manager">Manager</option>
                              <option value="finance">Finance</option>
                              <option value="director">Director</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                const newSteps = newRule.step_order.filter(
                                  (_, i) => i !== index
                                );
                                setNewRule({
                                  ...newRule,
                                  step_order: newSteps,
                                });
                              }}
                              className="btn-odoo btn-secondary py-1 px-2 text-xs"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => {
                            setNewRule({
                              ...newRule,
                              step_order: [...newRule.step_order, ""],
                            });
                          }}
                          className="btn-odoo btn-primary py-1 px-3 text-sm"
                        >
                          Add Step
                        </button>
                      </div>
                    </div>
                  )}
                  {newRule.rule_type === "specific_approver" && (
                    <div className="form-group">
                      <label className="form-label">
                        Select Specific Approver
                      </label>
                      <select
                        className="form-control"
                        value={newRule.approver_id}
                        onChange={(e) =>
                          setNewRule({
                            ...newRule,
                            approver_id: parseInt(e.target.value),
                          })
                        }
                        required
                      >
                        <option value="">Choose an approver</option>
                        {users
                          .filter(
                            (u) =>
                              u.role === "manager" ||
                              u.role === "finance" ||
                              u.role === "director" ||
                              u.role === "admin"
                          )
                          .map((user) => (
                            <option key={user.id} value={user.id}>
                              {user.name} ({user.role})
                            </option>
                          ))}
                      </select>
                      <p className="text-sm text-gray-500 mt-1">
                        Only this person will be able to approve expenses under
                        this rule
                      </p>
                    </div>
                  )}
                  <div className="flex justify-end space-x-4 mt-6">
                    <button
                      type="button"
                      onClick={() => setShowRuleForm(false)}
                      className="btn-odoo btn-secondary"
                    >
                      Cancel
                    </button>
                    <button type="submit" className="btn-odoo btn-primary">
                    <button type="submit" className="btn-odoo btn-primary">
                      Create Rule
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
