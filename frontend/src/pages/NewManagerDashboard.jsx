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
  Users,
  DollarSign,
  FileText,
  Clock,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  XCircle,
  AlertCircle,
  Eye,
  Filter,
  Download,
  MessageSquare,
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../services/auth.jsx";
import AvatarDropdown from "../components/AvatarDropdown.jsx";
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

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884d8"];

export default function ManagerDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedCurrency, setSelectedCurrency] = useState("USD");
  const [loading, setLoading] = useState(true);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [comment, setComment] = useState("");

  // Data states
  const [approvals, setApprovals] = useState([]);
  const [teamExpenses, setTeamExpenses] = useState([]);
  const [stats, setStats] = useState({
    pendingApprovals: 0,
    approvedToday: 0,
    totalAmount: 0,
    avgProcessingTime: 0,
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (approvals.length > 0) {
      calculateStats(approvals);
    }
  }, [selectedCurrency]);

  const fetchData = async () => {
    try {
      setLoading(true);
      await Promise.all([fetchPending(), fetchTeamExpenses()]);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPending = async () => {
    try {
      const res = await api.get("/expenses/pending");
      setApprovals(res.data);
      calculateStats(res.data);
    } catch (error) {
      console.error("Error fetching approvals:", error);
    }
  };

  const fetchTeamExpenses = async () => {
    try {
      const res = await api.get("/expenses/team");
      setTeamExpenses(res.data);
    } catch (error) {
      console.error("Error fetching team expenses:", error);
    }
  };

  const calculateStats = (approvalData = approvals) => {
    const today = new Date().toDateString();
    const approvedToday = approvalData.filter(
      (approval) =>
        approval.status === "approved" &&
        new Date(approval.updated_at || approval.updatedAt).toDateString() ===
          today
    ).length;

    const totalAmount = convertAndSumExpenses(approvalData, selectedCurrency);
    const pendingCount = approvalData.filter(
      (a) => a.status === "pending" || a.status === "in_progress"
    ).length;

    setStats({
      pendingApprovals: pendingCount,
      approvedToday,
      totalAmount,
      avgProcessingTime: 2.5, // Mock data - could be calculated from actual data
    });
  };

  const getExpensesByMonth = () => {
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
    const monthlyData = [];

    for (let i = 5; i >= 0; i--) {
      const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthExpenses = teamExpenses.filter((exp) => {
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
        count: monthExpenses.length,
      });
    }

    return monthlyData;
  };

  const getExpensesByStatus = () => {
    const statusData = {};
    teamExpenses.forEach((expense) => {
      const status = expense.status || "pending";
      if (!statusData[status]) {
        statusData[status] = { status, amount: 0, count: 0 };
      }

      const convertedAmount = convertCurrency(
        expense.amount,
        expense.currency || "USD",
        selectedCurrency
      );

      statusData[status].amount += convertedAmount;
      statusData[status].count += 1;
    });

    return Object.values(statusData);
  };

  const getTopCategories = () => {
    const categoryTotals = {};
    teamExpenses.forEach((exp) => {
      const category = exp.category || "Other";
      const convertedAmount = convertCurrency(
        exp.amount,
        exp.currency || "USD",
        selectedCurrency
      );
      categoryTotals[category] =
        (categoryTotals[category] || 0) + convertedAmount;
    });

    return Object.entries(categoryTotals)
      .map(([category, amount]) => ({
        category,
        amount,
        count: teamExpenses.filter(
          (exp) => (exp.category || "Other") === category
        ).length,
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  };

  const handleApproval = async (expenseId, action) => {
    try {
      if (action === "approve") {
        await api.put(`/expenses/${expenseId}/approve`, {
          comments: comment || "Approved via Manager Dashboard",
        });
      } else {
        await api.put(`/expenses/${expenseId}/reject`, {
          comments: comment || "Rejected via Manager Dashboard",
        });
      }

      setComment("");
      setShowCommentModal(false);
      setSelectedExpense(null);
      fetchData();
    } catch (error) {
      console.error(`Error ${action}ing expense:`, error);
      alert(error.response?.data?.error || `Failed to ${action} expense`);
    }
  };

  const openCommentModal = (expense, action) => {
    setSelectedExpense({ ...expense, action });
    setShowCommentModal(true);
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
            <span
              className={`inline-flex items-center ${
                trend === "up" ? "text-green-600" : "text-red-600"
              }`}
            >
              {trend === "up" ? (
                <TrendingUp className="h-3 w-3 mr-1" />
              ) : (
                <TrendingDown className="h-3 w-3 mr-1" />
              )}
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
          <p className="mt-4 text-gray-600">Loading manager dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">
                Manager Dashboard
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              {/* Currency Selector */}
              <select
                value={selectedCurrency}
                onChange={(e) => setSelectedCurrency(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {getAvailableCurrencies().map((currency) => (
                  <option key={currency.code} value={currency.code}>
                    {currency.symbol} {currency.code}
                  </option>
                ))}
              </select>
              <AvatarDropdown />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Tabs */}
        <div className="border-b border-gray-200 mb-8">
          <nav className="-mb-px flex space-x-8">
            {[
              { id: "overview", name: "Overview", icon: BarChart },
              { id: "approvals", name: "Pending Approvals", icon: Clock },
              { id: "team", name: "Team Expenses", icon: Users },
              { id: "reports", name: "Reports", icon: TrendingUp },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`${
                  activeTab === tab.id
                    ? "border-blue-500 text-blue-600"
                    : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                } whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm flex items-center`}
              >
                <tab.icon className="h-4 w-4 mr-2" />
                {tab.name}
                {tab.id === "approvals" && stats.pendingApprovals > 0 && (
                  <span className="ml-2 bg-red-100 text-red-800 text-xs font-medium px-2.5 py-0.5 rounded-full">
                    {stats.pendingApprovals}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="space-y-8">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard
                title="Pending Approvals"
                value={stats.pendingApprovals}
                icon={Clock}
                trend="down"
                change="-5%"
              />
              <StatCard
                title="Approved Today"
                value={stats.approvedToday}
                icon={CheckCircle}
                trend="up"
                change="+12%"
              />
              <StatCard
                title="Total Amount"
                value={formatCurrency(stats.totalAmount, selectedCurrency)}
                icon={DollarSign}
                trend="up"
                change="+8%"
              />
              <StatCard
                title="Avg Processing Time"
                value={`${stats.avgProcessingTime} days`}
                icon={TrendingUp}
                trend="down"
                change="-15%"
              />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Monthly Team Expenses */}
              <Card>
                <CardHeader>
                  <CardTitle>Monthly Team Expenses</CardTitle>
                  <CardDescription>
                    Team expense trends over the last 6 months in{" "}
                    {selectedCurrency}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={getExpensesByMonth()}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis
                        tickFormatter={(value) =>
                          formatCurrency(value, selectedCurrency)
                        }
                      />
                      <Tooltip
                        formatter={(value) => [
                          formatCurrency(value, selectedCurrency),
                          "Amount",
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="amount"
                        stroke="#0088FE"
                        fill="#0088FE"
                        fillOpacity={0.6}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Expenses by Status */}
              <Card>
                <CardHeader>
                  <CardTitle>Expenses by Status</CardTitle>
                  <CardDescription>
                    Distribution of team expense approvals
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={getExpensesByStatus()}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ status, count }) => `${status}: ${count}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="count"
                      >
                        {getExpensesByStatus().map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Top Categories */}
              <Card>
                <CardHeader>
                  <CardTitle>Top Expense Categories</CardTitle>
                  <CardDescription>
                    Most common expense categories in your team
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={getTopCategories()}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="category" />
                      <YAxis
                        tickFormatter={(value) =>
                          formatCurrency(value, selectedCurrency)
                        }
                      />
                      <Tooltip
                        formatter={(value) => [
                          formatCurrency(value, selectedCurrency),
                          "Amount",
                        ]}
                      />
                      <Bar dataKey="amount" fill="#00C49F" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Recent Activity */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>
                    Latest expense submissions requiring attention
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {approvals.slice(0, 5).map((expense) => (
                      <div
                        key={expense.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex items-center space-x-3">
                          <div className="p-2 rounded-full bg-yellow-100">
                            <AlertCircle className="h-4 w-4 text-yellow-600" />
                          </div>
                          <div>
                            <p className="font-medium">{expense.description}</p>
                            <p className="text-sm text-gray-500">
                              {formatCurrency(
                                expense.amount,
                                expense.currency || "USD"
                              )}{" "}
                              • {expense.user?.name || "Unknown"}
                            </p>
                          </div>
                        </div>
                        <div className="text-sm text-gray-500">
                          {new Date(
                            expense.created_at || expense.createdAt
                          ).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Approvals Tab */}
        {activeTab === "approvals" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Pending Approvals</h2>
              <div className="flex space-x-3">
                <Button variant="outline">
                  <Filter className="h-4 w-4 mr-2" />
                  Filter
                </Button>
                <Button variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </div>
            </div>

            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Employee
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Description
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Amount
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Category
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Date
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {approvals.map((expense) => (
                        <tr key={expense.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                                <span className="text-blue-600 font-semibold text-sm">
                                  {expense.user?.name?.charAt(0) || "U"}
                                </span>
                              </div>
                              <div className="ml-3">
                                <div className="text-sm font-medium text-gray-900">
                                  {expense.user?.name || "Unknown"}
                                </div>
                                <div className="text-sm text-gray-500">
                                  {expense.user?.email || ""}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">
                              {expense.description}
                            </div>
                            <div className="text-sm text-gray-500">
                              {expense.merchant}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">
                              {formatCurrency(
                                expense.amount,
                                expense.currency || "USD"
                              )}
                            </div>
                            <div className="text-sm text-gray-500">
                              {formatCurrency(
                                convertCurrency(
                                  expense.amount,
                                  expense.currency || "USD",
                                  selectedCurrency
                                ),
                                selectedCurrency
                              )}{" "}
                              in {selectedCurrency}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                              {expense.category || "Other"}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(
                              expense.created_at || expense.createdAt
                            ).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <div className="flex justify-end space-x-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  openCommentModal(expense, "approve")
                                }
                              >
                                <CheckCircle className="h-4 w-4 text-green-500" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() =>
                                  openCommentModal(expense, "reject")
                                }
                              >
                                <XCircle className="h-4 w-4 text-red-500" />
                              </Button>
                              <Button variant="outline" size="sm">
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Team Tab */}
        {activeTab === "team" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Team Expenses</h2>
              <div className="flex space-x-3">
                <Button variant="outline">
                  <Filter className="h-4 w-4 mr-2" />
                  Filter
                </Button>
                <Button variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </div>
            </div>

            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Employee
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Description
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Amount
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Date
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {teamExpenses.map((expense) => (
                        <tr key={expense.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                                <span className="text-blue-600 font-semibold text-sm">
                                  {expense.user?.name?.charAt(0) || "U"}
                                </span>
                              </div>
                              <div className="ml-3">
                                <div className="text-sm font-medium text-gray-900">
                                  {expense.user?.name || "Unknown"}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">
                              {expense.description}
                            </div>
                            <div className="text-sm text-gray-500">
                              {expense.category || "Other"}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">
                              {formatCurrency(
                                expense.amount,
                                expense.currency || "USD"
                              )}
                            </div>
                            <div className="text-sm text-gray-500">
                              {formatCurrency(
                                convertCurrency(
                                  expense.amount,
                                  expense.currency || "USD",
                                  selectedCurrency
                                ),
                                selectedCurrency
                              )}{" "}
                              in {selectedCurrency}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                expense.status === "approved"
                                  ? "bg-green-100 text-green-800"
                                  : expense.status === "rejected"
                                  ? "bg-red-100 text-red-800"
                                  : expense.status === "pending"
                                  ? "bg-yellow-100 text-yellow-800"
                                  : "bg-gray-100 text-gray-800"
                              }`}
                            >
                              {expense.status || "pending"}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {new Date(
                              expense.created_at || expense.createdAt
                            ).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <Button variant="outline" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Reports Tab */}
        {activeTab === "reports" && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold">Team Reports</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Monthly Team Spending</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={getExpensesByMonth()}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis
                        tickFormatter={(value) =>
                          formatCurrency(value, selectedCurrency)
                        }
                      />
                      <Tooltip
                        formatter={(value) => [
                          formatCurrency(value, selectedCurrency),
                          "Amount",
                        ]}
                      />
                      <Line
                        type="monotone"
                        dataKey="amount"
                        stroke="#8884d8"
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Category Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={getTopCategories()}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="category" />
                      <YAxis
                        tickFormatter={(value) =>
                          formatCurrency(value, selectedCurrency)
                        }
                      />
                      <Tooltip
                        formatter={(value) => [
                          formatCurrency(value, selectedCurrency),
                          "Amount",
                        ]}
                      />
                      <Bar dataKey="amount" fill="#8884d8" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Comment Modal */}
        {showCommentModal && selectedExpense && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md mx-4">
              <CardHeader>
                <CardTitle>
                  {selectedExpense.action === "approve" ? "Approve" : "Reject"}{" "}
                  Expense
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h4 className="font-medium">
                      {selectedExpense.description}
                    </h4>
                    <p className="text-sm text-gray-600">
                      {formatCurrency(
                        selectedExpense.amount,
                        selectedExpense.currency || "USD"
                      )}{" "}
                      • {selectedExpense.user?.name}
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Comment (optional)
                    </label>
                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Add a comment for this decision..."
                    />
                  </div>

                  <div className="flex justify-end space-x-3">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setShowCommentModal(false);
                        setSelectedExpense(null);
                        setComment("");
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={() =>
                        handleApproval(
                          selectedExpense.id,
                          selectedExpense.action
                        )
                      }
                      className={
                        selectedExpense.action === "approve"
                          ? "bg-green-600 hover:bg-green-700"
                          : "bg-red-600 hover:bg-red-700"
                      }
                    >
                      {selectedExpense.action === "approve"
                        ? "Approve"
                        : "Reject"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
