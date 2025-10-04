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
  Filter,
  Search,
  Download,
  Upload,
  Camera,
  Loader,
  X,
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

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedCurrency, setSelectedCurrency] = useState("USD");
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // Form states
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [description, setDescription] = useState("");
  const [merchant, setMerchant] = useState("");
  const [category, setCategory] = useState("");
  const [paidBy, setPaidBy] = useState("");
  const [remarks, setRemarks] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  
  // Photo upload and OCR states
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrData, setOcrData] = useState(null);
  const [useOcr, setUseOcr] = useState(false);

  // Data states
  const [expenses, setExpenses] = useState([]);
  const [stats, setStats] = useState({
    totalExpenses: 0,
    pendingApproval: 0,
    approvedAmount: 0,
    thisMonthTotal: 0,
  });

  useEffect(() => {
    fetchExpenses();
  }, []);

  useEffect(() => {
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
      const monthExpenses = expenses.filter((exp) => {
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

  const getExpensesByCategory = () => {
    const categoryTotals = {};
    expenses.forEach((exp) => {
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
        count: expenses.filter((exp) => (exp.category || "Other") === category)
          .length,
      }))
      .sort((a, b) => b.amount - a.amount);
  };

  const getExpensesByStatus = () => {
    const statusData = {};
    expenses.forEach((expense) => {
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

  // Photo upload functions
  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const removeFile = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setOcrData(null);
    if (document.getElementById('receipt-upload')) {
      document.getElementById('receipt-upload').value = '';
    }
  };

  const processOCR = async () => {
    if (!selectedFile) {
      alert('Please select a file first');
      return;
    }

    try {
      setOcrLoading(true);
      const formData = new FormData();
      formData.append('receipt', selectedFile);

      const response = await api.post('/ocr/receipt', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const { extractedData } = response.data;
      setOcrData(extractedData);

      // Auto-fill form fields with OCR data
      if (extractedData.amount) setAmount(extractedData.amount.toString());
      if (extractedData.merchant) setMerchant(extractedData.merchant);
      if (extractedData.description) setDescription(extractedData.description);
      if (extractedData.date) {
        const ocrDate = new Date(extractedData.date);
        if (!isNaN(ocrDate.getTime())) {
          setDate(ocrDate.toISOString().split('T')[0]);
        }
      }

      // Auto-categorize based on merchant or description
      const categorizeExpense = (merchant, description) => {
        const text = `${merchant || ''} ${description || ''}`.toLowerCase();
        if (text.includes('hotel') || text.includes('accommodation') || text.includes('booking')) return 'Accommodation';
        if (text.includes('flight') || text.includes('airline') || text.includes('airport')) return 'Travel';
        if (text.includes('restaurant') || text.includes('food') || text.includes('cafe') || text.includes('lunch') || text.includes('dinner')) return 'Meals';
        if (text.includes('taxi') || text.includes('uber') || text.includes('transport')) return 'Transportation';
        if (text.includes('office') || text.includes('supplies') || text.includes('stationery')) return 'Office Supplies';
        if (text.includes('software') || text.includes('subscription') || text.includes('license')) return 'Software';
        if (text.includes('conference') || text.includes('training') || text.includes('course')) return 'Training';
        return 'Other';
      };

      const suggestedCategory = categorizeExpense(extractedData.merchant, extractedData.description);
      setCategory(suggestedCategory);

      alert('OCR processing completed! Form fields have been auto-filled.');
    } catch (error) {
      console.error('Error processing OCR:', error);
      alert(error.response?.data?.error || 'Failed to process receipt');
    } finally {
      setOcrLoading(false);
    }
  };

  const uploadReceipt = async () => {
    if (!selectedFile) return null;

    try {
      setUploadLoading(true);
      const formData = new FormData();
      formData.append('receipt', selectedFile);

      const response = await api.post('/ocr/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      return response.data.filePath;
    } catch (error) {
      console.error('Error uploading receipt:', error);
      alert('Failed to upload receipt');
      return null;
    } finally {
      setUploadLoading(false);
    }
  };

  const submitExpense = async (e) => {
    e.preventDefault();
    try {
      // Upload receipt first if file is selected
      let receiptPath = null;
      if (selectedFile) {
        receiptPath = await uploadReceipt();
      }

      await api.post("/expenses", {
        amount: parseFloat(amount),
        currency,
        description,
        merchant,
        category,
        paid_by: paidBy,
        remarks,
        date,
        receipt_path: receiptPath,
        submit: true, // Submit for approval
      });

      resetForm();
      setShowForm(false);
      fetchExpenses();
      alert('Expense submitted successfully!');
    } catch (error) {
      console.error("Error submitting expense:", error);
      alert(error.response?.data?.error || "Failed to submit expense");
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
    setCurrency("USD");
    
    // Reset photo upload states
    setSelectedFile(null);
    setPreviewUrl(null);
    setOcrData(null);
    setUseOcr(false);
    if (document.getElementById('receipt-upload')) {
      document.getElementById('receipt-upload').value = '';
    }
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
          <p className="mt-4 text-gray-600">Loading your expenses...</p>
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
                Employee Dashboard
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
              <div className="flex space-x-2">
                <Button onClick={() => setShowForm(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  New Expense
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setUseOcr(true);
                    setShowForm(true);
                  }}
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Scan Receipt
                </Button>
              </div>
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
              { id: "expenses", name: "My Expenses", icon: FileText },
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
                title="Total Expenses"
                value={stats.totalExpenses}
                icon={FileText}
                trend="up"
                change="+8%"
              />
              <StatCard
                title="Pending Approval"
                value={stats.pendingApproval}
                icon={Clock}
                trend="down"
                change="-2%"
              />
              <StatCard
                title="Approved Amount"
                value={formatCurrency(stats.approvedAmount, selectedCurrency)}
                icon={CheckCircle}
                trend="up"
                change="+12%"
              />
              <StatCard
                title="This Month"
                value={formatCurrency(stats.thisMonthTotal, selectedCurrency)}
                icon={Calendar}
                trend="up"
                change="+5%"
              />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Monthly Expenses Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Monthly Expenses</CardTitle>
                  <CardDescription>
                    Your expense trends over the last 6 months in{" "}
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

              {/* Expenses by Category */}
              <Card>
                <CardHeader>
                  <CardTitle>Expenses by Category</CardTitle>
                  <CardDescription>
                    Distribution of your expenses by category
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={getExpensesByCategory()}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ category, count }) => `${category}: ${count}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="amount"
                      >
                        {getExpensesByCategory().map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => [
                          formatCurrency(value, selectedCurrency),
                          "Amount",
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Expenses by Status */}
              <Card>
                <CardHeader>
                  <CardTitle>Expenses by Status</CardTitle>
                  <CardDescription>
                    Current status of your expense submissions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={getExpensesByStatus()}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="status" />
                      <YAxis />
                      <Tooltip
                        formatter={(value, name) => [
                          name === "count"
                            ? value
                            : formatCurrency(value, selectedCurrency),
                          name === "count" ? "Count" : "Amount",
                        ]}
                      />
                      <Bar dataKey="count" fill="#00C49F" name="count" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Recent Activity */}
              <Card>
                <CardHeader>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>
                    Your latest expense submissions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {expenses.slice(0, 5).map((expense) => (
                      <div
                        key={expense.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex items-center space-x-3">
                          <div
                            className={`p-2 rounded-full ${
                              expense.status === "approved"
                                ? "bg-green-100"
                                : expense.status === "rejected"
                                ? "bg-red-100"
                                : "bg-yellow-100"
                            }`}
                          >
                            {expense.status === "approved" ? (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : expense.status === "rejected" ? (
                              <XCircle className="h-4 w-4 text-red-600" />
                            ) : (
                              <AlertCircle className="h-4 w-4 text-yellow-600" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium">{expense.description}</p>
                            <p className="text-sm text-gray-500">
                              {formatCurrency(
                                expense.amount,
                                expense.currency || "USD"
                              )}{" "}
                              • {expense.status}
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

        {/* Expenses Tab */}
        {activeTab === "expenses" && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">My Expenses</h2>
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
                          Description
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Amount
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Category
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
                      {expenses.map((expense) => (
                        <tr key={expense.id} className="hover:bg-gray-50">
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
            <h2 className="text-xl font-semibold">Expense Reports</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Monthly Summary</CardTitle>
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
                  <CardTitle>Category Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <BarChart data={getExpensesByCategory()}>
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

        {/* Expense Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
              <CardHeader>
                <CardTitle>Add New Expense</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={submitExpense} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Amount
                      </label>
                      <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        step="0.01"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Currency
                      </label>
                      <select
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {getAvailableCurrencies().map((curr) => (
                          <option key={curr.code} value={curr.code}>
                            {curr.symbol} {curr.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Photo Upload Section */}
                  <div className="space-y-4">
                    <div className="flex items-center space-x-4">
                      <label className="block text-sm font-medium text-gray-700">
                        Receipt Photo (Optional)
                      </label>
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="use-ocr"
                          checked={useOcr}
                          onChange={(e) => setUseOcr(e.target.checked)}
                          className="rounded"
                        />
                        <label htmlFor="use-ocr" className="text-sm text-gray-600">
                          Auto-fill using OCR
                        </label>
                      </div>
                    </div>

                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                      {!previewUrl ? (
                        <div className="text-center">
                          <input
                            type="file"
                            id="receipt-upload"
                            accept="image/*,.pdf"
                            onChange={handleFileSelect}
                            className="hidden"
                          />
                          <label
                            htmlFor="receipt-upload"
                            className="cursor-pointer inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                          >
                            <Upload className="h-4 w-4 mr-2" />
                            Upload Receipt
                          </label>
                          <p className="text-xs text-gray-500 mt-2">
                            Support: JPG, PNG, PDF (Max 5MB)
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium text-gray-700">
                              {selectedFile?.name}
                            </span>
                            <button
                              type="button"
                              onClick={removeFile}
                              className="text-red-600 hover:text-red-800"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                          
                          {previewUrl && selectedFile?.type?.startsWith('image/') && (
                            <div className="mt-2">
                              <img
                                src={previewUrl}
                                alt="Receipt preview"
                                className="max-h-32 rounded border"
                              />
                            </div>
                          )}

                          {useOcr && (
                            <div className="flex space-x-2">
                              <Button
                                type="button"
                                onClick={processOCR}
                                disabled={ocrLoading}
                                variant="outline"
                                size="sm"
                              >
                                {ocrLoading ? (
                                  <>
                                    <Loader className="h-4 w-4 mr-2 animate-spin" />
                                    Processing...
                                  </>
                                ) : (
                                  <>
                                    <Camera className="h-4 w-4 mr-2" />
                                    Extract Data
                                  </>
                                )}
                              </Button>
                              
                              {ocrData && (
                                <div className="text-xs text-green-600 flex items-center">
                                  <CheckCircle className="h-3 w-3 mr-1" />
                                  Data extracted successfully
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description
                    </label>
                    <input
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Merchant
                      </label>
                      <input
                        type="text"
                        value={merchant}
                        onChange={(e) => setMerchant(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Category
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select Category</option>
                        <option value="Travel">Travel</option>
                        <option value="Meals">Meals</option>
                        <option value="Office Supplies">Office Supplies</option>
                        <option value="Transportation">Transportation</option>
                        <option value="Accommodation">Accommodation</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Paid By
                      </label>
                      <select
                        value={paidBy}
                        onChange={(e) => setPaidBy(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select Payment Method</option>
                        <option value="Credit Card">Credit Card</option>
                        <option value="Cash">Cash</option>
                        <option value="Debit Card">Debit Card</option>
                        <option value="Company Card">Company Card</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Date
                      </label>
                      <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Remarks
                    </label>
                    <textarea
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Additional notes or remarks..."
                    />
                  </div>

                  <div className="flex justify-end space-x-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowForm(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit">Submit Expense</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
