import axios from 'axios';
import { API_BASE } from './auth';
const API_URL = API_BASE;
const getAuthHeaders = () => {
  const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}');
  const token = userInfo.token;
  
  if (!token) {
    console.warn('⚠️ No authentication token found');
    throw new Error('Authentication required. Please log in again.');
  }

  return {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  };
};
export const getAllUsers = async (filters = {}) => {
  try {
    const params = new URLSearchParams();
    Object.keys(filters).forEach(key => {
      if (filters[key]) {
        params.append(key, filters[key]);
      }
    });

    const url = `${API_URL}/admin/users${params.toString() ? `?${params.toString()}` : ''}`;
    
    const response = await axios.get(url, {
      headers: getAuthHeaders()
    });
    
    console.log('✅ Users fetched successfully:', response.data.data?.length || 0);
    return response.data;
  } catch (error) {
    console.error("❌ Get all users error:", error.response?.data || error.message);
    throw error.response ? error.response.data : { message: "Network error" };
  }
};
export const getUserById = async (userId) => {
  try {
    if (!userId) {
      throw new Error('User ID is required');
    }

    const response = await axios.get(`${API_URL}/admin/users/${userId}`, {
      headers: getAuthHeaders()
    });
    
    console.log('✅ User fetched successfully:', response.data.data?.name);
    return response.data;
  } catch (error) {
    console.error("❌ Get user by ID error:", error.response?.data || error.message);
    throw error.response ? error.response.data : { message: "Network error" };
  }
};
export const updateUser = async (userId, userData) => {
  try {
    if (!userId) {
      throw new Error('User ID is required');
    }

    const response = await axios.put(`${API_URL}/admin/users/${userId}`, userData, {
      headers: getAuthHeaders()
    });
    
    console.log('✅ User updated successfully');
    return response.data;
  } catch (error) {
    console.error("❌ Update user error:", error.response?.data || error.message);
    throw error.response ? error.response.data : { message: "Network error" };
  }
};
export const updateUserRole = async (userId, role) => {
  try {
    if (!userId || !role) {
      throw new Error('User ID and role are required');
    }

    const response = await axios.put(
      `${API_URL}/admin/users/${userId}/role`, 
      { role },
      { headers: getAuthHeaders() }
    );
    
    console.log('✅ User role updated successfully');
    return response.data;
  } catch (error) {
    console.error("❌ Update user role error:", error.response?.data || error.message);
    throw error.response ? error.response.data : { message: "Network error" };
  }
};
export const approveUser = async (userId) => {
  try {
    if (!userId) {
      throw new Error('User ID is required');
    }

    const response = await axios.put(
      `${API_URL}/admin/users/approve/${userId}`,
      {},
      { headers: getAuthHeaders() }
    );
    
    console.log('✅ User approved successfully');
    return response.data;
  } catch (error) {
    console.error("❌ Approve user error:", error.response?.data || error.message);
    throw error.response ? error.response.data : { message: "Network error" };
  }
};
export const bulkApproveUsers = async (userIds) => {
  try {
    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      throw new Error('User IDs array is required');
    }

    const response = await axios.put(
      `${API_URL}/admin/users/approve/bulk`,
      { userIds },
      { headers: getAuthHeaders() }
    );
    
    console.log('✅ Users bulk approved successfully:', response.data.data?.modifiedCount);
    return response.data;
  } catch (error) {
    console.error("❌ Bulk approve users error:", error.response?.data || error.message);
    throw error.response ? error.response.data : { message: "Network error" };
  }
};
export const deleteUser = async (userId) => {
  try {
    if (!userId) {
      throw new Error('User ID is required');
    }

    const response = await axios.delete(`${API_URL}/admin/users/${userId}`, {
      headers: getAuthHeaders()
    });
    
    console.log('✅ User deleted successfully');
    return response.data;
  } catch (error) {
    console.error("❌ Delete user error:", error.response?.data || error.message);
    throw error.response ? error.response.data : { message: "Network error" };
  }
};
export const getUserStats = async () => {
  try {
    const response = await axios.get(`${API_URL}/admin/analytics/overview`, {
      headers: getAuthHeaders()
    });
    
    console.log('✅ User stats fetched successfully');
    return response.data;
  } catch (error) {
    console.error("❌ Get user stats error:", error.response?.data || error.message);
    throw error.response ? error.response.data : { message: "Network error" };
  }
};
export const getPolicies = async (params = {}) => {
  try {

    const url = `${API_URL}/api/customers/policies`;
    const response = await axios.get(url, { headers: getAuthHeaders(), params });
    return response.data;
  } catch (error) {
    console.error('❌ getPolicies error:', error.response?.data || error.message);
    throw error.response ? error.response.data : { message: 'Network error' };
  }
};
