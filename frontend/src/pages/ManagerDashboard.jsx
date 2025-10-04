import React, { useState, useEffect } from "react";
import api from "../services/api";
import { useAuth } from "../services/auth.jsx";

export default function ManagerDashboard() {
  const { user, token } = useAuth();
  const [approvals, setApprovals] = useState([]);
  const [exchangeRates, setExchangeRates] = useState({});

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
      console.log("🔄 Fetching pending expenses...");
      const res = await api.get("/expenses/pending");
      console.log("✅ Pending expenses fetched:", res.data.length);
      setApprovals(res.data);
    } catch (error) {
      console.error(
        "❌ Failed to fetch pending expenses:",
        error.response?.status,
        error.response?.data
      );
    }
  };

  const fetchExchangeRates = async () => {
    try {
      // Using a free currency API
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

  const act = async (id, action) => {
    if (action === "approve") {
      await api.put(`/expenses/${id}/approve`, { comments: "Approved via UI" });
    } else {
      await api.put(`/expenses/${id}/reject`, { comments: "Rejected via UI" });
    }
    fetchPending();
  };

  return (
    <div className="max-w-6xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Approvals to Review</h2>
      <div className="bg-white p-6 rounded shadow">
        <h3 className="font-semibold mb-4">Pending Approvals</h3>
        {approvals.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No pending approvals
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full table-auto border-collapse">
            <thead>
              <tr className="bg-gray-50">
                <th className="p-3 text-left border-b">Approval Subject</th>
                <th className="p-3 text-left border-b">Request Owner</th>
                <th className="p-3 text-left border-b">Category</th>
                <th className="p-3 text-left border-b">Request Status</th>
                <th className="p-3 text-left border-b">Total Amount (USD)</th>
                <th className="p-3 text-left border-b">Actions</th>
              </tr>
            </thead>
            <tbody>
              {approvals.map((approval) => {
                const expense = approval.Expense;
                const user = expense?.User;
                const convertedAmount = convertCurrency(
                  expense?.amount,
                  expense?.currency,
                  "USD"
                );

                return (
                  <tr key={approval.id} className="hover:bg-gray-50">
                    <td className="p-3 border-b">
                      <div>
                        <div className="font-medium">
                          {expense?.description}
                        </div>
                        <div className="text-sm text-gray-600">
                          {expense?.merchant && `Merchant: ${expense.merchant}`}
                        </div>
                        {expense?.remarks && (
                          <div className="text-sm text-gray-500">
                            {expense.remarks}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="p-3 border-b">
                      <div>
                        <div className="font-medium">{user?.name}</div>
                        <div className="text-sm text-gray-600">
                          {user?.email}
                        </div>
                      </div>
                    </td>
                    <td className="p-3 border-b">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                        {expense?.category || "N/A"}
                      </span>
                    </td>
                    <td className="p-3 border-b">
                      <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded text-sm">
                        {expense?.status?.charAt(0).toUpperCase() +
                          expense?.status?.slice(1)}
                      </span>
                    </td>
                    <td className="p-3 border-b">
                      <div className="font-medium">
                        ${convertedAmount.toFixed(2)}
                      </div>
                      <div className="text-sm text-gray-600">
                        {expense?.amount} {expense?.currency}
                      </div>
                    </td>
                    <td className="p-3 border-b">
                      <div className="flex gap-2">
                        <button
                          onClick={() => act(expense?.id, "approve")}
                          className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => act(expense?.id, "reject")}
                          className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
