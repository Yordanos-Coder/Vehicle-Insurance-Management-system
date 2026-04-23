import { useEffect, useState } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";

export default function VerifyEmail() {
  const { token } = useParams();
  const [message, setMessage] = useState("Verifying...");
  const navigate = useNavigate();

  useEffect(() => {
    const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    axios.get(`${API_BASE}/auth/verify-email/${token}`)
      .then(res => {
        setMessage("Email verified! Redirecting to login...");
        setTimeout(() => navigate("/login"), 2000);
      })
      .catch(() => {
        setMessage("Invalid or expired verification link.");
      });
  }, [token, navigate]);

  return <h2>{message}</h2>;
}
