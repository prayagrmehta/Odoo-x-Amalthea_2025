import React, { useState, useEffect } from "react";
import api from "../services/api";
import { useAuth } from "../services/auth.jsx";

export default function AdminDashboard() {
  const { user, token } = useAuth();
  const [users, setUsers] = useState([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("employee");
  const [managerId, setManagerId] = useState("");
  const [activeTab, setActiveTab] = useState("users");
  const [approvalRules, setApprovalRules] = useState([]);
  const [newRule, setNewRule] = useState({
    rule_type: "percentage",
    threshold: 50,
    approver_id: "",
    step_order: [],
    amount_threshold: 0,
    is_sequential: false,
  });

  useEffect(() => {
    console.log("🚀 AdminDashboard mounted");
    console.log("Current user:", user);
    console.log("Current token:", token ? "EXISTS" : "MISSING");
    console.log(
      "API Auth header:",
      api.defaults.headers.common["Authorization"]
    );

    fetchUsers();
    fetchApprovalRules();
  }, []);

  const fetchUsers = async () => {
    try {
      console.log("🔍 Fetching users...");
      console.log("Auth header:", api.defaults.headers.common["Authorization"]);
      const res = await api.get("/users");
      console.log("✅ Users fetched successfully:", res.data.length);
      setUsers(res.data);
    } catch (error) {
      console.error(
        "❌ Failed to fetch users:",
        error.response?.status,
        error.response?.data
      );
    }
  };

  const createUser = async (e) => {
    e.preventDefault();
    await api.post("/users", {
      name,
      email,
      password,
      role,
      manager_id: managerId || null,
    });
    setName("");
    setEmail("");
    setPassword("");
    setManagerId("");
    fetchUsers();
  };

  const changeRole = async (id, newRole) => {
    await api.put(`/users/${id}/role`, { role: newRole });
    fetchUsers();
  };

  const changeManager = async (id, newManagerId) => {
    await api.put(`/users/${id}/manager`, { manager_id: newManagerId || null });
    fetchUsers();
  };

  const fetchApprovalRules = async () => {
    try {
      const res = await api.get("/approval-rules");
      setApprovalRules(res.data);
    } catch (error) {
      console.error("Failed to fetch approval rules:", error);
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
      fetchApprovalRules();
    } catch (error) {
      console.error("Failed to create approval rule:", error);
    }
  };

  const deleteApprovalRule = async (ruleId) => {
    try {
      await api.delete(`/approval-rules/${ruleId}`);
      fetchApprovalRules(); // Refresh the list
    } catch (error) {
      console.error("Failed to delete approval rule:", error);
      alert("Failed to delete approval rule");
    }
  };

  const addApproverToSequence = (userId) => {
    if (!newRule.step_order.includes(userId)) {
      setNewRule({
        ...newRule,
        step_order: [...newRule.step_order, userId],
      });
    }
  };

  const removeApproverFromSequence = (index) => {
    const newStepOrder = newRule.step_order.filter((_, i) => i !== index);
    setNewRule({
      ...newRule,
      step_order: newStepOrder,
    });
  };

  // Get managers for dropdown
  const managers = users.filter((user) =>
    ["manager", "director", "finance"].includes(user.role)
  );

  return (
    <div className="max-w-6xl mx-auto">
      <h2 className="text-2xl font-bold mb-4">Admin Dashboard</h2>

      {/* Tab Navigation */}
      <div className="flex space-x-1 mb-6">
        <button
          onClick={() => setActiveTab("users")}
          className={`px-4 py-2 rounded-t-lg ${
            activeTab === "users"
              ? "bg-white border-b-2 border-blue-500 text-blue-600"
              : "bg-gray-200 text-gray-600 hover:bg-gray-300"
          }`}
        >
          User Management
        </button>
        <button
          onClick={() => setActiveTab("approval-rules")}
          className={`px-4 py-2 rounded-t-lg ${
            activeTab === "approval-rules"
              ? "bg-white border-b-2 border-blue-500 text-blue-600"
              : "bg-gray-200 text-gray-600 hover:bg-gray-300"
          }`}
        >
          Approval Rules
        </button>
      </div>

      {/* Users Tab */}
      {activeTab === "users" && (
        <>
          <div className="bg-white p-4 rounded shadow mb-6">
            <h3 className="font-semibold mb-2">Create User</h3>
            <form
              onSubmit={createUser}
              className="grid grid-cols-1 md:grid-cols-5 gap-3"
            >
              <input
                className="p-2 border"
                placeholder="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <input
                className="p-2 border"
                placeholder="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <input
                className="p-2 border"
                placeholder="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <select
                className="p-2 border"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="finance">Finance</option>
                <option value="director">Director</option>
                <option value="admin">Admin</option>
              </select>
              <select
                className="p-2 border"
                value={managerId}
                onChange={(e) => setManagerId(e.target.value)}
              >
                <option value="">No Manager</option>
                {managers.map((manager) => (
                  <option key={manager.id} value={manager.id}>
                    {manager.name} ({manager.role})
                  </option>
                ))}
              </select>
              <div className="col-span-5">
                <button className="bg-blue-600 text-white p-2 rounded">
                  Create User
                </button>
              </div>
            </form>
          </div>

          <div className="bg-white p-4 rounded shadow">
            <h3 className="font-semibold mb-2">Users</h3>
            <div className="overflow-x-auto">
              <table className="w-full table-auto border-collapse">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="p-3 text-left border-b">User</th>
                    <th className="p-3 text-left border-b">Role</th>
                    <th className="p-3 text-left border-b">Manager</th>
                    <th className="p-3 text-left border-b">Email</th>
                    <th className="p-3 text-left border-b">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const manager = users.find((m) => m.id === u.manager_id);
                    return (
                      <tr key={u.id} className="hover:bg-gray-50">
                        <td className="p-3 border-b font-medium">{u.name}</td>
                        <td className="p-3 border-b">
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                            {u.role}
                          </span>
                        </td>
                        <td className="p-3 border-b">
                          <select
                            value={u.manager_id || ""}
                            onChange={(e) =>
                              changeManager(u.id, e.target.value)
                            }
                            className="p-1 border rounded text-sm"
                          >
                            <option value="">No Manager</option>
                            {managers.map((manager) => (
                              <option key={manager.id} value={manager.id}>
                                {manager.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3 border-b">{u.email}</td>
                        <td className="p-3 border-b">
                          <select
                            value={u.role}
                            onChange={(e) => changeRole(u.id, e.target.value)}
                            className="p-1 border rounded text-sm"
                          >
                            <option value="employee">Employee</option>
                            <option value="manager">Manager</option>
                            <option value="finance">Finance</option>
                            <option value="director">Director</option>
                            <option value="admin">Admin</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Approval Rules Tab */}
      {activeTab === "approval-rules" && (
        <>
          <div className="bg-white p-6 rounded shadow mb-6">
            <h3 className="text-lg font-semibold mb-4">Create Approval Rule</h3>
            <form onSubmit={createApprovalRule} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Rule Type
                  </label>
                  <select
                    className="w-full p-2 border rounded"
                    value={newRule.rule_type}
                    onChange={(e) =>
                      setNewRule({ ...newRule, rule_type: e.target.value })
                    }
                  >
                    <option value="percentage">Percentage Based</option>
                    <option value="specific_approver">Specific Approver</option>
                    <option value="sequential">Sequential Approval</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Amount Threshold (Company Base Currency)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      className="w-full p-2 border rounded pr-12"
                      placeholder="0.00"
                      value={newRule.amount_threshold}
                      onChange={(e) =>
                        setNewRule({
                          ...newRule,
                          amount_threshold: parseFloat(e.target.value) || 0,
                        })
                      }
                    />
                    <span className="absolute right-3 top-2 text-gray-500 text-sm">
                      USD
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    💡 All expenses will be converted to USD for threshold
                    comparison
                  </p>
                </div>
              </div>

              {newRule.rule_type === "percentage" && (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Minimum Approval Percentage (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    className="w-full p-2 border rounded"
                    value={newRule.threshold}
                    onChange={(e) =>
                      setNewRule({
                        ...newRule,
                        threshold: parseFloat(e.target.value) || 0,
                      })
                    }
                  />
                </div>
              )}

              {newRule.rule_type === "specific_approver" && (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Approver
                  </label>
                  <select
                    className="w-full p-2 border rounded"
                    value={newRule.approver_id}
                    onChange={(e) =>
                      setNewRule({ ...newRule, approver_id: e.target.value })
                    }
                  >
                    <option value="">Select Approver</option>
                    {managers.map((manager) => (
                      <option key={manager.id} value={manager.id}>
                        {manager.name} ({manager.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {newRule.rule_type === "sequential" && (
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Approvers Sequence
                  </label>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <select
                        className="flex-1 p-2 border rounded"
                        onChange={(e) => {
                          if (e.target.value) {
                            addApproverToSequence(parseInt(e.target.value));
                            e.target.value = "";
                          }
                        }}
                      >
                        <option value="">Add Approver to Sequence</option>
                        {managers.map((manager) => (
                          <option key={manager.id} value={manager.id}>
                            {manager.name} ({manager.role})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      {newRule.step_order.map((userId, index) => {
                        const approver = managers.find((m) => m.id === userId);
                        return (
                          <div
                            key={userId}
                            className="flex items-center justify-between bg-gray-100 p-2 rounded"
                          >
                            <span>
                              {index + 1}. {approver?.name} ({approver?.role})
                            </span>
                            <button
                              type="button"
                              onClick={() => removeApproverFromSequence(index)}
                              className="text-red-600 hover:text-red-800"
                            >
                              Remove
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="is_sequential"
                        checked={newRule.is_sequential}
                        onChange={(e) =>
                          setNewRule({
                            ...newRule,
                            is_sequential: e.target.checked,
                          })
                        }
                      />
                      <label htmlFor="is_sequential" className="text-sm">
                        Approvers Sequence (if checked, approval goes through
                        sequence; if not, all approvers get request
                        simultaneously)
                      </label>
                    </div>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700"
              >
                Create Rule
              </button>
            </form>
          </div>

          {/* Rules Overview */}
          {approvalRules.length > 0 && (
            <div className="bg-blue-50 p-4 rounded shadow mb-6">
              <h3 className="text-lg font-semibold mb-3 text-blue-800">
                📋 How Your Approval Rules Work
              </h3>
              <div className="space-y-2">
                <p className="text-sm text-blue-700 mb-2">
                  <strong>💱 Multi-Currency Support:</strong> All expenses are
                  converted to USD (company base currency) for threshold
                  comparison using real-time exchange rates.
                </p>
                <p className="text-sm text-blue-700 mb-2">
                  <strong>Rule Priority:</strong> System uses the rule with the
                  highest applicable amount threshold.
                </p>
                {approvalRules
                  .sort(
                    (a, b) =>
                      (b.amountThreshold || b.amount_threshold || 0) -
                      (a.amountThreshold || a.amount_threshold || 0)
                  )
                  .map((rule, index) => (
                    <div key={rule.id} className="text-sm">
                      <strong className="text-blue-800">
                        $USD {rule.amountThreshold || rule.amount_threshold}+
                        expenses:
                      </strong>
                      <span className="text-blue-600 ml-2">
                        {(rule.ruleType || rule.rule_type) === "percentage" &&
                          `${rule.threshold}% of managers must approve`}
                        {(rule.ruleType || rule.rule_type) ===
                          "specific_approver" &&
                          `${
                            rule.Approver?.name || "Specific approver"
                          } must approve`}
                        {(rule.ruleType || rule.rule_type) === "sequential" &&
                          "Sequential approval required"}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          <div className="bg-white p-6 rounded shadow">
            <h3 className="text-lg font-semibold mb-4">Approval Rules</h3>
            <div className="space-y-4">
              {approvalRules.map((rule) => (
                <div key={rule.id} className="border rounded p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium">
                        {(rule.ruleType || rule.rule_type) === "percentage" &&
                          `Percentage Based (${rule.threshold}%)`}
                        {(rule.ruleType || rule.rule_type) ===
                          "specific_approver" && "Specific Approver"}
                        {(rule.ruleType || rule.rule_type) === "sequential" &&
                          "Sequential Approval"}
                      </h4>
                      <p className="text-sm text-gray-600">
                        Amount Threshold: $USD{" "}
                        {rule.amountThreshold || rule.amount_threshold}
                      </p>
                      <p className="text-sm text-blue-600 font-medium">
                        🔔 Triggers for expenses ≥ $USD{" "}
                        {rule.amountThreshold || rule.amount_threshold}
                        <span className="text-xs text-gray-500 ml-2">
                          (converted from any currency)
                        </span>
                      </p>
                      {rule.ruleType === "specific_approver" &&
                        (rule.Approver || rule.approver_id) && (
                          <p className="text-sm text-gray-600">
                            Approver:{" "}
                            {rule.Approver?.name ||
                              managers.find((m) => m.id === rule.approver_id)
                                ?.name}
                          </p>
                        )}
                      {(rule.ruleType || rule.rule_type) === "sequential" &&
                        rule.stepOrder && (
                          <div className="text-sm text-gray-600">
                            <p>Sequence:</p>
                            <ol className="list-decimal list-inside ml-4">
                              {JSON.parse(rule.stepOrder).map(
                                (userId, index) => {
                                  const approver = managers.find(
                                    (m) => m.id === userId
                                  );
                                  return (
                                    <li key={userId}>
                                      {approver?.name} ({approver?.role})
                                    </li>
                                  );
                                }
                              )}
                            </ol>
                          </div>
                        )}
                    </div>
                    <button
                      onClick={() => {
                        if (
                          confirm("Are you sure you want to delete this rule?")
                        ) {
                          deleteApprovalRule(rule.id);
                        }
                      }}
                      className="text-red-600 hover:text-red-800"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {approvalRules.length === 0 && (
                <p className="text-gray-500 text-center py-4">
                  No approval rules configured
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
