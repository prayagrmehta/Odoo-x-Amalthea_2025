// Debug authentication issues
import api from "./api.js";

// Test function to check authentication
export const debugAuth = async () => {
  console.log("🔍 Authentication Debug Info:");

  // Check if token exists in localStorage
  const token = localStorage.getItem("token");
  console.log("Token in localStorage:", token ? "EXISTS" : "MISSING");

  if (token) {
    console.log("Token preview:", token.substring(0, 50) + "...");
  }

  // Check if token is set in API headers
  const authHeader = api.defaults.headers.common["Authorization"];
  console.log("Authorization header:", authHeader ? "SET" : "MISSING");

  // Test API call to health endpoint
  try {
    console.log("\n🏥 Testing health endpoint...");
    const healthRes = await api.get("/health");
    console.log("Health check:", healthRes.data);
  } catch (error) {
    console.error(
      "Health check failed:",
      error.response?.data || error.message
    );
  }

  // Test authenticated endpoint if token exists
  if (token) {
    try {
      console.log("\n🔐 Testing authenticated endpoint...");
      const authRes = await api.get("/expenses/my");
      console.log(
        "Authenticated call success:",
        authRes.data.length,
        "expenses"
      );
    } catch (error) {
      console.error(
        "Authenticated call failed:",
        error.response?.status,
        error.response?.data
      );
    }
  }
};

// Call this function from browser console: window.debugAuth()
if (typeof window !== "undefined") {
  window.debugAuth = debugAuth;
}
