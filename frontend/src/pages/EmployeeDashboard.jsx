import React, { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart,
} from "recharts";
import {
  DollarSign,
  FileText,
  Clock,
  TrendingUp,
  TrendingDown,
  Plus,
  Calendar,
  User,
  CreditCard,
  Eye,
  CheckCircle,
  XCircle,
  AlertCircle,
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../services/auth.jsx";
import AvatarDropdown from "../components/AvatarDropdown.jsx";
import { Link } from "react-router-dom";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import {
  formatCurrency,
  getAvailableCurrencies,
  convertCurrency,
  convertAndSumExpenses,
} from "../services/currency";

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [description, setDescription] = useState("");
  const [merchant, setMerchant] = useState("");
  const [category, setCategory] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [remarks, setRemarks] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [expenses, setExpenses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedCurrency, setSelectedCurrency] = useState("USD");
  const [stats, setStats] = useState({
    totalExpenses: 0,
    pendingApproval: 0,
    approvedAmount: 0,
    thisMonthTotal: 0,
  });
  const [chartData, setChartData] = useState({
    monthlyData: [],
    categoryData: [],
  });

  useEffect(() => {
    fetchExpenses();
  }, []);

  useEffect(() => {
    // Recalculate stats when currency changes
    if (expenses.length > 0) {
      calculateStats(expenses);
    }
  }, [selectedCurrency]);

  const fetchExpenses = async () => {
    try {
      setLoading(true);
      const res = await api.get("/expenses/my");
      setExpenses(res.data);
      calculateStats(res.data);
    } catch (error) {
      console.error("Error fetching expenses:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (expenseData = expenses) => {
    const now = new Date();
    const thisMonth = expenseData.filter((exp) => {
      const expDate = new Date(exp.created_at || exp.createdAt);
      return (
        expDate.getMonth() === now.getMonth() &&
        expDate.getFullYear() === now.getFullYear()
      );
    });

    // Calculate amounts with proper currency conversion
    const approvedExpenses = expenseData.filter(
      (exp) => exp.status === "approved"
    );
    const approvedAmount = convertAndSumExpenses(
      approvedExpenses,
      selectedCurrency
    );
    const thisMonthTotal = convertAndSumExpenses(thisMonth, selectedCurrency);

    setStats({
      totalExpenses: expenseData.length,
      pendingApproval: expenseData.filter(
        (exp) => exp.status === "pending" || exp.status === "in_progress"
      ).length,
      approvedAmount: approvedAmount,
      thisMonthTotal: thisMonthTotal,
    });

    // Calculate chart data
    calculateChartData(expenseData);
  };

  const calculateChartData = (expenseData) => {
    const now = new Date();
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    // Calculate monthly data for the last 6 months
    const monthlyData = [];
    for (let i = 5; i >= 0; i--) {
      const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthExpenses = expenseData.filter((exp) => {
        const expDate = new Date(exp.created_at || exp.createdAt);
        return (
          expDate.getMonth() === targetDate.getMonth() &&
          expDate.getFullYear() === targetDate.getFullYear()
        );
      });

      const monthlyAmount = convertAndSumExpenses(
        monthExpenses,
        selectedCurrency
      );
      monthlyData.push({
        month: monthNames[targetDate.getMonth()],
        amount: monthlyAmount,
      });
    }

    // Calculate category data with currency conversion
    const categoryTotals = {};
    expenseData.forEach((exp) => {
      const category = exp.category || "Other";
      const convertedAmount = convertCurrency(
        exp.amount,
        exp.currency || "USD",
        selectedCurrency
      );
      categoryTotals[category] =
        (categoryTotals[category] || 0) + convertedAmount;
    });

    const totalAmount = Object.values(categoryTotals).reduce(
      (sum, amount) => sum + amount,
      0
    );
    const categoryData = Object.entries(categoryTotals)
      .map(([category, amount]) => ({
        label: category,
        amount: amount,
        percentage:
          totalAmount > 0 ? Math.round((amount / totalAmount) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);

    setChartData({
      monthlyData,
      categoryData,
    });
  };

  const submitExpense = async (e, action = "draft") => {
    e.preventDefault();
    const isSubmit = action === "submit";
    try {
      await api.post("/expenses", {
        amount: parseFloat(amount),
        currency,
        description,
        merchant,
        category,
        paid_by: paidBy,
        remarks,
        date,
        submit: isSubmit,
      });
      resetForm();
      fetchExpenses();
      setShowForm(false);
    } catch (error) {
      console.error("Error submitting expense:", error);
    }
  };

  const deleteExpense = async (id) => {
    if (window.confirm("Are you sure you want to delete this expense?")) {
      try {
        await api.delete(`/expenses/${id}`);
        fetchExpenses();
      } catch (error) {
        console.error("Error deleting expense:", error);
      }
    }
  };

  const resetForm = () => {
    setAmount("");
    setDescription("");
    setMerchant("");
    setCategory("");
    setPaidBy("");
    setRemarks("");
    setDate(new Date().toISOString().split("T")[0]);
  };

  const formatCurrency = (amount, currency) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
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

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="nav-odoo sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">
                <Link to="/" className="hover:underline">
                  Expense Manager
                </Link>
              </h1>
              <div className="ml-8 flex space-x-4">
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className={`nav-item ${
                    activeTab === "dashboard" ? "active" : ""
                  }`}
                >
                  Dashboard
                </button>
                <button
                  onClick={() => setActiveTab("expenses")}
                  className={`nav-item ${
                    activeTab === "expenses" ? "active" : ""
                  }`}
                >
                  My Expenses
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
              <button
                onClick={() => setShowForm(true)}
                className="btn-odoo btn-primary"
              >
                <span className="mr-2">+</span>
                New Expense
              </button>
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
                title="Total Expenses"
                value={stats.totalExpenses}
                subtitle="All time"
                icon="📊"
                color="blue"
              />
              <StatCard
                title="Pending Approval"
                value={stats.pendingApproval}
                subtitle="Awaiting review"
                icon="⏳"
                color="yellow"
              />
              <StatCard
                title="Approved Amount"
                value={formatCurrency(stats.approvedAmount)}
                subtitle="This year"
                icon="success"
                color="green"
              />
              <StatCard
                title="This Month"
                value={formatCurrency(stats.thisMonthTotal)}
                subtitle="Current period"
                icon="📅"
                color="purple"
              />
            </div>

            {/* Recent Expenses */}
            <div className="card-odoo">
              <div className="card-header">
                <h3 className="text-lg font-semibold text-gray-900">
                  Recent Expenses
                </h3>
              </div>
              <div className="card-body">
                {loading ? (
                  <div className="flex justify-center py-8">
                    <div className="spinner"></div>
                  </div>
                ) : expenses.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <div className="text-4xl mb-4">📄</div>
                    <div>No expenses found</div>
                    <button
                      onClick={() => setShowForm(true)}
                      className="btn-odoo btn-primary mt-4"
                    >
                      Create your first expense
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="table-odoo">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Description</th>
                          <th>Merchant</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {expenses.slice(0, 10).map((expense) => (
                          <tr key={expense.id}>
                            <td>
                              {new Date(
                                expense.date || expense.createdAt
                              ).toLocaleDateString()}
                            </td>
                            <td className="font-medium">
                              {expense.description || "No description"}
                            </td>
                            <td>{expense.merchant || "-"}</td>
                            <td className="font-semibold">
                              {formatCurrency(expense.amount, expense.currency)}
                            </td>
                            <td>
                              <span
                                className={`status-badge status-${expense.status}`}
                              >
                                {expense.status}
                              </span>
                            </td>
                            <td>
                              {expense.status === "draft" && (
                                <button
                                  onClick={() => {
                                    setAmount(expense.amount.toString());
                                    setCurrency(expense.currency);
                                    setDescription(expense.description || "");
                                    setMerchant(expense.merchant || "");
                                    setCategory(expense.category || "");
                                    setPaidBy(expense.paid_by || "");
                                    setRemarks(expense.remarks || "");
                                    setDate(
                                      expense.date
                                        ? new Date(expense.date)
                                            .toISOString()
                                            .split("T")[0]
                                        : date
                                    );
                                    setShowForm(true);
                                  }}
                                  className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                                >
                                  Edit
                                </button>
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

        {/* Expenses Tab */}
        {activeTab === "expenses" && (
          <div className="space-y-6">
            <div className="card-odoo">
              <div className="card-header">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-gray-900">
                    All Expenses
                  </h3>
                  <button
                    onClick={() => setShowForm(true)}
                    className="btn-odoo btn-primary"
                  >
                    <span className="mr-2">+</span>
                    Add Expense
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
                          <th>Date</th>
                          <th>Description</th>
                          <th>Merchant</th>
                          <th>Category</th>
                          <th>Amount</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {expenses.map((expense) => (
                          <tr key={expense.id}>
                            <td>
                              {new Date(
                                expense.date || expense.createdAt
                              ).toLocaleDateString()}
                            </td>
                            <td className="font-medium">
                              {expense.description || "No description"}
                            </td>
                            <td>{expense.merchant || "-"}</td>
                            <td>{expense.category || "-"}</td>
                            <td className="font-semibold">
                              {formatCurrency(expense.amount, expense.currency)}
                            </td>
                            <td>
                              <span
                                className={`status-badge status-${expense.status}`}
                              >
                                {expense.status === "draft"
                                  ? "Draft"
                                  : expense.status === "pending"
                                  ? "Pending"
                                  : expense.status === "approved"
                                  ? "Approved"
                                  : expense.status === "rejected"
                                  ? "Rejected"
                                  : expense.status}
                              </span>
                            </td>
                            <td>
                              {expense.status === "draft" && (
                                <div className="flex space-x-2">
                                  <button
                                    onClick={() => {
                                      setAmount(expense.amount.toString());
                                      setCurrency(expense.currency);
                                      setDescription(expense.description || "");
                                      setMerchant(expense.merchant || "");
                                      setCategory(expense.category || "");
                                      setPaidBy(expense.paid_by || "");
                                      setRemarks(expense.remarks || "");
                                      setDate(
                                        expense.date
                                          ? new Date(expense.date)
                                              .toISOString()
                                              .split("T")[0]
                                          : date
                                      );
                                      setShowForm(true);
                                    }}
                                    className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => deleteExpense(expense.id)}
                                    className="text-red-600 hover:text-red-800 text-sm font-medium"
                                  >
                                    Delete
                                  </button>
                                </div>
                              )}
                              {expense.status === "pending" && (
                                <span className="text-sm text-gray-500">
                                  Under Review
                                </span>
                              )}
                              {expense.status === "approved" && (
                                <span className="text-sm text-green-600">
                                  ✓ Approved
                                </span>
                              )}
                              {expense.status === "rejected" && (
                                <span className="text-sm text-red-600">
                                  ✗ Rejected
                                </span>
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
                  Expense Analytics
                </h3>
              </div>
              <div className="card-body">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="chart-container">
                    <h4 className="font-semibold mb-4">
                      Monthly Spending Trend
                    </h4>
                    <div className="bg-white p-4 rounded-lg border">
                      <div className="space-y-2">
                        {chartData.monthlyData.length > 0 ? (
                          chartData.monthlyData.map((monthData, index) => {
                            const maxAmount = Math.max(
                              ...chartData.monthlyData.map((m) => m.amount),
                              1
                            );
                            return (
                              <div
                                key={monthData.month}
                                className="flex items-center space-x-3"
                              >
                                <div className="w-12 text-sm font-medium text-gray-600">
                                  {monthData.month}
                                </div>
                                <div className="flex-1 bg-gray-200 rounded-full h-6 relative">
                                  <div
                                    className="bg-blue-600 h-6 rounded-full flex items-center justify-end px-2"
                                    style={{
                                      width: `${Math.max(
                                        (monthData.amount / maxAmount) * 100,
                                        5
                                      )}%`,
                                    }}
                                  >
                                    <span className="text-white text-xs font-semibold">
                                      ${monthData.amount.toFixed(0)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <div className="text-center text-gray-500 py-8">
                            No expense data available
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="chart-container">
                    <h4 className="font-semibold mb-4">Expense Categories</h4>
                    <div className="bg-white p-4 rounded-lg border">
                      <div className="flex items-center justify-center">
                        <div className="text-center space-y-4">
                          {chartData.categoryData.length > 0 ? (
                            chartData.categoryData.map((category, index) => {
                              const colors = [
                                "bg-blue-500",
                                "bg-green-500",
                                "bg-purple-500",
                                "bg-orange-500",
                                "bg-red-500",
                                "bg-yellow-500",
                                "bg-indigo-500",
                                "bg-pink-500",
                                "bg-gray-500",
                              ];
                              const color = colors[index % colors.length];

                              return (
                                <div
                                  key={category.label}
                                  className="flex items-center space-x-3"
                                >
                                  <div
                                    className={`w-4 h-4 rounded ${color}`}
                                  ></div>
                                  <div className="flex-1 text-left">
                                    <div className="text-sm font-medium">
                                      {category.label}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      {category.percentage}% ($
                                      {category.amount.toFixed(0)})
                                    </div>
                                  </div>
                                  <div className="w-16 bg-gray-200 rounded-full h-2">
                                    <div
                                      className={`h-2 rounded-full ${color}`}
                                      style={{
                                        width: `${category.percentage}%`,
                                      }}
                                    ></div>
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <div className="text-gray-500 py-8">
                              No expense categories available
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add Expense Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-90vh overflow-y-auto">
              <div className="card-header">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold text-gray-900">
                    Add New Expense
                  </h3>
                  <button
                    onClick={() => {
                      setShowForm(false);
                      resetForm();
                    }}
                    className="text-gray-500 hover:text-gray-700"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <div className="card-body">
                <form onSubmit={submitExpense} className="form-odoo">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="form-group">
                      <label className="form-label">Amount *</label>
                      <input
                        type="number"
                        step="0.01"
                        className="form-control"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Currency</label>
                      <select
                        className="form-control"
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                      >
                        <option value="USD">USD - US Dollar</option>
                        <option value="EUR">EUR - Euro</option>
                        <option value="GBP">GBP - British Pound</option>
                        <option value="INR">INR - Indian Rupee</option>
                      </select>
                    </div>
                    <div className="form-group md:col-span-2">
                      <label className="form-label">Description</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="What was this expense for?"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Merchant</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Where did you spend?"
                        value={merchant}
                        onChange={(e) => setMerchant(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Category</label>
                      <select
                        className="form-control"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                      >
                        <option value="">Select category</option>
                        <option value="Travel">Travel</option>
                        <option value="Meals">Meals & Entertainment</option>
                        <option value="Office">Office Supplies</option>
                        <option value="Equipment">Equipment</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Date</label>
                      <input
                        type="date"
                        className="form-control"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Paid By</label>
                      <select
                        className="form-control"
                        value={paidBy}
                        onChange={(e) => setPaidBy(e.target.value)}
                      >
                        <option value="">Select payment method</option>
                        <option value="Personal Card">Personal Card</option>
                        <option value="Company Card">Company Card</option>
                        <option value="Cash">Cash</option>
                        <option value="Bank Transfer">Bank Transfer</option>
                      </select>
                    </div>
                    <div className="form-group md:col-span-2">
                      <label className="form-label">Remarks</label>
                      <textarea
                        className="form-control"
                        rows="3"
                        placeholder="Additional notes or comments..."
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end space-x-4 mt-6">
                    <button
                      type="button"
                      onClick={() => {
                        setShowForm(false);
                        resetForm();
                      }}
                      className="btn-odoo btn-secondary"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={(e) => submitExpense(e, "draft")}
                      className="btn-odoo btn-secondary"
                    >
                      Save Draft
                    </button>
                    <button
                      type="button"
                      onClick={(e) => submitExpense(e, "submit")}
                      className="btn-odoo btn-primary"
                    >
                      Submit for Approval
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
