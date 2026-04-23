import { useState, useCallback } from "react";
import axios from "axios";

const useForgotPassword = () => {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const sendResetLink = useCallback(async (email) => {
    if (!email || !email.includes('@')) {
      setMessage("Please enter a valid email address");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
      const response = await axios.post(
        `${API_BASE}/auth/forgot-password`, 
        { email },
        { 
          headers: { "Content-Type": "application/json" },
          timeout: 10000 
        }
      );

      const data = response.data;
      
      if (data.success) {
        setMessage(data.message || "Password reset link sent to your email");
      } else {
        throw new Error(data.message || "Failed to send reset link");
      }

      return data;
    } catch (error) {
      const errorMessage = error.response?.data?.message || 
                          "Failed to send reset link. Please try again.";
      
      setMessage(errorMessage);
      console.error("Forgot password error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  const clearMessage = useCallback(() => setMessage(""), []);

  return { 
    sendResetLink, 
    message, 
    loading, 
    clearMessage 
  };
};

export default useForgotPassword;
