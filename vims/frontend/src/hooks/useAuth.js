import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";

const useAuth = () => {
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const login = useCallback(async (email, password) => {
    setLoading(true);
    setMessage("");
    
    try {
      console.log("🔄 Attempting login for:", email);
      
      const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      console.log("✅ Login API Response:", data);

      if (!data.success) {
        throw new Error(data.error_msg || "Login failed");
      }

      const token = data.data?.access_token;
      const userData = data.data?.user;

      console.log("🔍 Extracted token:", token ? "Yes" : "No");
      console.log("🔍 Extracted user:", userData);

      if (!token) {
        throw new Error("No authentication token received");
      }

      if (!userData) {
        throw new Error("No user data received");
      }
      const userInfo = { token, ...userData };
      localStorage.setItem("userInfo", JSON.stringify(userInfo));
      localStorage.setItem("token", token);
      localStorage.setItem("user", JSON.stringify(userData));

      setMessage("Login successful! Redirecting...");
      const role = userData.role;
      let redirectPath;

      switch (role) {
        case "admin":
          redirectPath = "/dashboard/admin";
          break;
        case "staff":
          redirectPath = "/dashboard/staff";
          break;
        case "customer":
          redirectPath = "/dashboard/customer";
          break;
        default:
          redirectPath = "/dashboard/customer";
      }

      console.log(`🎯 Redirecting to: ${redirectPath}`);
      navigate(redirectPath, { replace: true });

      return { success: true, user: userData, token };

    } catch (error) {
      console.error("❌ Login error:", error);
      
      let errorMessage = "Login failed";
      if (error.message) {
        errorMessage = error.message;
      }
      
      setMessage(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const logout = useCallback(() => {
    localStorage.removeItem("userInfo");
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login", { replace: true });
  }, [navigate]);

  const clearMessage = useCallback(() => setMessage(""), []);

  return { 
    login, 
    logout, 
    message, 
    loading, 
    clearMessage 
  };
};

export default useAuth;
