import React, { useState, useEffect } from "react";
import api from "../services/api";
import { useAuth } from "../services/auth.jsx";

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
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [expenses, setExpenses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalExpenses: 0,
    pendingApproval: 0,
    approvedAmount: 0,
    thisMonthTotal: 0
  });

  useEffect(() => {
    fetchExpenses();
    calculateStats();
  }, []);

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
    const thisMonth = expenseData.filter(exp => {
      const expDate = new Date(exp.createdAt);
      return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear();
    });

    setStats({
      totalExpenses: expenseData.length,
      pendingApproval: expenseData.filter(exp => exp.status === 'pending' || exp.status === 'in_progress').length,
      approvedAmount: expenseData.filter(exp => exp.status === 'approved').reduce((sum, exp) => sum + exp.amount, 0),
      thisMonthTotal: thisMonth.reduce((sum, exp) => sum + exp.amount, 0)
    });
  };

  const submitExpense = async (e) => {
    e.preventDefault();
    const isSubmit = e.target.name === 'submit';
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
        submit: isSubmit
      });
      resetForm();
      fetchExpenses();
      setShowForm(false);
    } catch (error) {
      console.error("Error submitting expense:", error);
    }
  };

  const resetForm = () => {
    setAmount("");
    setDescription("");
    setMerchant("");
    setCategory("");
    setPaidBy("");
    setRemarks("");
    setDate(new Date().toISOString().split('T')[0]);
    setShowForm(false);
  };

  const submitDraft = async (id) => {
    await api.put(`/expenses/${id}/submit`);
    fetchExpenses();
  };

  // Calculate summary
  const summary = expenses.reduce((acc, expense) => {
    if (expense.status === 'pending') {
      acc.waiting += parseFloat(expense.amount) || 0;
    } else if (expense.status === 'approved') {
      acc.approved += parseFloat(expense.amount) || 0;
    }
    return acc;
  }, { waiting: 0, approved: 0 });

  return (
    <div className="max-w-6xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Employee Dashboard</h2>
      
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-yellow-100 p-4 rounded shadow">
          <h3 className="font-semibold text-yellow-800">Waiting Approval</h3>
          <p className="text-2xl font-bold text-yellow-900">{summary.waiting.toFixed(2)} {currency}</p>
        </div>
        <div className="bg-green-100 p-4 rounded shadow">
          <h3 className="font-semibold text-green-800">Approved</h3>
          <p className="text-2xl font-bold text-green-900">{summary.approved.toFixed(2)} {currency}</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-4 mb-6">
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          {showForm ? 'Cancel' : 'New Expense'}
        </button>
        <button className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
          Upload Receipt
        </button>
      </div>

      {/* Expense Form */}
      {showForm && (
        <div className="bg-white p-6 rounded shadow mb-6">
          <h3 className="text-lg font-semibold mb-4">New Expense</h3>
          <form onSubmit={submitExpense} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Amount</label>
          <input
                  className="w-full p-2 border rounded"
                  placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Currency</label>
                <select
                  className="w-full p-2 border rounded"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="INR">INR</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Category</label>
                <select
                  className="w-full p-2 border rounded"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="">Select Category</option>
                  <option value="Food">Food</option>
                  <option value="Travel">Travel</option>
                  <option value="Transportation">Transportation</option>
                  <option value="Accommodation">Accommodation</option>
                  <option value="Office Supplies">Office Supplies</option>
                  <option value="Entertainment">Entertainment</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Paid By</label>
                <select
                  className="w-full p-2 border rounded"
                  value={paidBy}
                  onChange={(e) => setPaidBy(e.target.value)}
                >
                  <option value="">Select Payment Method</option>
                  <option value="Cash">Cash</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Company Card">Company Card</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Merchant</label>
                <input
                  className="w-full p-2 border rounded"
                  placeholder="Merchant name"
                  value={merchant}
                  onChange={(e) => setMerchant(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Date</label>
          <input
                  type="date"
                  className="w-full p-2 border rounded"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Description</label>
              <textarea
                className="w-full p-2 border rounded"
                placeholder="Expense description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
                rows={3}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Remarks</label>
              <textarea
                className="w-full p-2 border rounded"
                placeholder="Additional remarks"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                rows={2}
              />
            </div>
            <div className="flex gap-4">
              <button
                type="submit"
                name="draft"
                className="bg-gray-600 text-white px-6 py-2 rounded hover:bg-gray-700"
              >
                Save as Draft
              </button>
              <button
                type="submit"
                name="submit"
                className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700"
              >
                Submit for Approval
            </button>
          </div>
        </form>
      </div>
      )}

      <div className="bg-white p-4 rounded shadow">
        <h3 className="font-semibold mb-4">My Expenses</h3>
        <div className="overflow-x-auto">
        <table className="w-full table-auto border-collapse">
          <thead>
              <tr className="bg-gray-50">
                <th className="p-3 text-left border-b">Description</th>
                <th className="p-3 text-left border-b">Date</th>
                <th className="p-3 text-left border-b">Category</th>
                <th className="p-3 text-left border-b">Paid By</th>
                <th className="p-3 text-left border-b">Merchant</th>
                <th className="p-3 text-left border-b">Amount</th>
                <th className="p-3 text-left border-b">Status</th>
                <th className="p-3 text-left border-b">Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((expense) => (
                <tr key={expense.id} className="hover:bg-gray-50">
                  <td className="p-3 border-b">
                    <div>
                      <div className="font-medium">{expense.description}</div>
                      {expense.remarks && (
                        <div className="text-sm text-gray-600">{expense.remarks}</div>
                      )}
                    </div>
                  </td>
                  <td className="p-3 border-b">{new Date(expense.date).toLocaleDateString()}</td>
                  <td className="p-3 border-b">
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                      {expense.category || 'N/A'}
                    </span>
                  </td>
                  <td className="p-3 border-b">{expense.paid_by || 'N/A'}</td>
                  <td className="p-3 border-b">{expense.merchant || 'N/A'}</td>
                  <td className="p-3 border-b font-medium">
                    {expense.amount} {expense.currency}
                  </td>
                  <td className="p-3 border-b">
                    <span className={`px-2 py-1 rounded text-sm ${
                      expense.status === 'approved' ? 'bg-green-100 text-green-800' :
                      expense.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      expense.status === 'rejected' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {expense.status.charAt(0).toUpperCase() + expense.status.slice(1)}
                    </span>
                  </td>
                  <td className="p-3 border-b">
                    {expense.status === 'draft' && (
                      <button
                        onClick={() => submitDraft(expense.id)}
                        className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
                      >
                        Submit
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {expenses.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No expenses found. Create your first expense above.
          </div>
        )}
      </div>
    </div>
  );
}
