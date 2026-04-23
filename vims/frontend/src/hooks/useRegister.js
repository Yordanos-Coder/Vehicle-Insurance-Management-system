import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

const useRegister = () => {
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const register = useCallback(async (userData) => {
    setLoading(true);
    setMessage("");
    const requiredFields = ['fullName', 'email', 'password', 'phone'];
    const missingFields = requiredFields.filter(field => !userData[field]);
    
    if (missingFields.length > 0) {
      setMessage(`Missing required fields: ${missingFields.join(', ')}`);
      setLoading(false);
      return;
    }

    try {
      const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
      const response = await axios.post(
        `${API_BASE}/auth/register`, 
        userData,
        { 
          headers: { "Content-Type": "application/json" },
          timeout: 15000 
        }
      );

      const data = response.data;

      if (!data.success) {
        throw new Error(data.message || "Registration failed");
      }
      const token = data.data?.token || data.token;
      const userInfo = data.data?.user || data.user;

      if (token) {

        const storedUserInfo = {
          token: token,
          ...userInfo
        };
        localStorage.setItem("userInfo", JSON.stringify(storedUserInfo));
        
        setMessage("Registration successful! You are now logged in.");
        const role = userInfo?.role || "customer";
        if (role === "admin") {
          navigate("/dashboard/admin");
        } else {
          navigate("/dashboard/customer");
        }
      } else {
        setMessage("Registration successful! Please check your email for verification.");
        navigate("/login");
      }

      return data;

    } catch (error) {
      const errorMessage = error.response?.data?.message || 
                          error.message || 
                          "Registration failed due to network error";
      
      setMessage(errorMessage);
      console.error("Registration error:", error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const clearMessage = useCallback(() => setMessage(""), []);

  return { 
    register, 
    message, 
    loading, 
    clearMessage 
  };
};

export default useRegister;
