import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";

const useLogin = () => {
  const [message, setMessage] = useState("");
  const navigate = useNavigate();

  const login = async (email, password) => {
    try {
      const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
      const res = await axios.post(`${API_BASE}/auth/login`, {
        email,
        password,
      });

      const data = res.data;
      const user = data.data?.user || data.user || data;
      const token = data.data?.access_token || data.access_token || data.token;
      
      console.log('✅ [Login] Login successful');
      console.log('📝 [Login] User:', user?.email, 'Role:', user?.role);
      console.log('🔑 [Login] Token received:', !!token);
      
      if (!token) {
        console.error('❌ [Login] No token received from server!');
        toast.error('Login failed: No authentication token received');
        setMessage("Login failed: No authentication token received");
        return;
      }
      
      // Save user info with token included
      const userInfo = {
        ...user,
        token: token,
        access_token: token
      };
      
      localStorage.setItem("userInfo", JSON.stringify(userInfo));
      localStorage.setItem("token", token);
      
      // Verify token was saved
      const savedToken = localStorage.getItem("token");
      if (savedToken === token) {
        console.log('✅ [Login] Token saved successfully to localStorage');
      } else {
        console.error('❌ [Login] Token save verification failed!');
      }

      setMessage("Login successful!");
      toast.success(`Welcome back, ${user?.fullName || user?.email}!`);
      
      const userRole = user?.role || data.role;
      console.log('🔄 [Login] Redirecting to:', userRole, 'dashboard');
      
      if (userRole === "admin") {
        navigate("/dashboard/admin");
      } else if (userRole === "staff") {
        navigate("/dashboard/staff");
      } else if (userRole === "customer") {
        navigate("/dashboard/customer");
      } else {
        navigate("/");
      }

    } catch (error) {
      console.error("❌ [Login] Login error:", error);
      const errorMessage = error.response?.data?.message || 
                          error.response?.data?.error_msg ||
                          "Login failed! Please try again.";
      setMessage(errorMessage);
      toast.error(errorMessage);
    }
  };

  return { login, message };
};

export default useLogin;
