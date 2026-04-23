import React, { useEffect, useState } from 'react';
import { getAuthHeaders, API_BASE } from '../api/auth';
import { useParams } from 'react-router-dom';
import { 
  FaUser, 
  FaEnvelope, 
  FaPhone, 
  FaCamera, 
  FaSave, 
  FaLock, 
  FaEye, 
  FaEyeSlash,
  FaEdit,
  FaShieldAlt,
  FaCalendarAlt,
  FaBell,
  FaCheck,
  FaTimes,
  FaCar,
  FaBuilding,
  FaMapMarkerAlt,
  FaUserCircle
} from 'react-icons/fa';

const Profile = ({ user: propUser }) => {
  const params = useParams();
  const stored = JSON.parse(localStorage.getItem('userInfo') || 'null');
  const user = propUser || stored || {};
  const viewedUserId = params?.id;

  const [form, setForm] = useState({ 
    fullName: user.fullName || '', 
    email: user.email || '', 
    phone: user.phone || '',
    plateNumber: user.plateNumber || '',
    vehicleType: user.vehicleType || '',
    vehicleModel: user.vehicleModel || '',
    manufactureYear: user.manufactureYear || '',
    insuranceType: user.insuranceType || ''
  });
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [prefs, setPrefs] = useState({ 
    emailNotifications: true,
    smsNotifications: false,
    pushNotifications: true,
    marketingEmails: false
  });
  const [status, setStatus] = useState({ role: user.role || '', joinedAt: user.createdAt || '' });
  const [msg, setMsg] = useState(null);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState({ current: false, new: false, confirm: false });
  const [loading, setLoading] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [prefsLoading, setPrefsLoading] = useState(false);

  useEffect(() => {

    const initializeAvatar = () => {
      try {
        const storedUser = JSON.parse(localStorage.getItem('userInfo') || 'null') || {};
        const initialAvatar = storedUser.profileImage || storedUser.avatar || storedUser.avatarUrl || 
                             user?.profileImage || user?.avatar || user?.avatarUrl || null;
        
        if (initialAvatar) {
          setAvatarPreview(initialAvatar);
        }
      } catch (e) {
        console.error('Failed to initialize avatar from storage:', e);
      }
    };

    initializeAvatar();
    const loadProfile = async () => {
      try {
        const url = viewedUserId ? `${API_BASE}/admin/users/${viewedUserId}` : `${API_BASE}/users/me`;
        
        const res = await fetch(url, { headers: getAuthHeaders() });
        if (res.ok) {
          const d = await res.json();
          const u = d.data?.user || d.data || d.user || {};
          
          setForm({ 
            fullName: u.fullName || '', 
            email: u.email || '', 
            phone: u.phone || '',
            plateNumber: u.plateNumber || '',
            vehicleType: u.vehicleType || '',
            vehicleModel: u.vehicleModel || '',
            manufactureYear: u.manufactureYear || '',
            insuranceType: u.insuranceType || ''
          });
          let newAvatar = u.profileImage || u.avatar || u.avatarUrl || null;
          if (newAvatar) {
            setAvatarPreview(newAvatar);
          }
          if (u.preferences) {
            setPrefs(prev => ({ ...prev, ...u.preferences }));
          }
          if (!viewedUserId) {
            try {
              const saved = JSON.parse(localStorage.getItem('userInfo') || 'null') || {};
              const merged = { ...saved, ...u };
              if (newAvatar) {
                merged.avatar = newAvatar;
                merged.avatarUrl = newAvatar;
                merged.profileImage = newAvatar;
              }
              localStorage.setItem('userInfo', JSON.stringify(merged));
            } catch (e) {
              console.error('Failed to update localStorage:', e);
            }
          }
          setStatus({ role: u.role || status.role, joinedAt: u.createdAt || status.joinedAt });
        }
      } catch (e) {
        console.error('Failed to load profile:', e);
      }
    };
    
    loadProfile();
  }, [viewedUserId]);

  const onChange = (e) => setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const isViewingOther = Boolean(viewedUserId);

  const handleSavePersonal = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    try {
      const target = isViewingOther ? `${API_BASE}/admin/users/${viewedUserId}` : `${API_BASE}/users/me`;
      
      const updateData = {
        fullName: form.fullName,
        phone: form.phone,
        plateNumber: form.plateNumber,
        vehicleType: form.vehicleType,
        vehicleModel: form.vehicleModel,
        manufactureYear: form.manufactureYear,
        insuranceType: form.insuranceType
      };
      
      if (isViewingOther) {
        updateData.email = form.email;
      }
      
      const res = await fetch(target, {
        method: 'PUT',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updateData)
      });
      
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error_msg || data.message || 'Update failed');
      }
      
      setMsg({ type: 'success', text: 'Profile updated successfully' });
      setEditMode(false);
      
      setTimeout(() => setMsg(null), 3000);
      
      if (!isViewingOther) {
        const saved = JSON.parse(localStorage.getItem('userInfo') || 'null') || {};
        const updatedUser = { ...saved, ...updateData };
        localStorage.setItem('userInfo', JSON.stringify(updatedUser));
      }
    } catch (err) {
      console.error('Profile update error:', err);
      setMsg({ type: 'error', text: err.message });
    } finally { 
      setLoading(false); 
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = () => setAvatarPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleUploadAvatar = async (e) => {
    e.preventDefault();
    if (!avatarFile) {
      setMsg({ type: 'error', text: 'Please select a photo first' });
      return;
    }
    setLoading(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append('avatar', avatarFile);
      const target = isViewingOther ? `${API_BASE}/admin/users/${viewedUserId}/avatar` : `${API_BASE}/users/me/avatar`;
      
      const res = await fetch(target, {
        method: 'PUT',
        headers: getAuthHeaders(false), // Don't include Content-Type for FormData
        body: fd
      });
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.message || data.error_msg || 'Upload failed');
      }
      
      let newAvatarUrl = data.data?.avatarUrl || data.data?.user?.profileImage || data.avatarUrl;
      
      if (!newAvatarUrl) {
        throw new Error('No avatar URL returned from server');
      }
      
      const cacheBustUrl = `${newAvatarUrl}?t=${Date.now()}`;
      setAvatarPreview(cacheBustUrl);
      setAvatarFile(null);
      
      try {
        const saved = JSON.parse(localStorage.getItem('userInfo') || 'null') || {};
        const updated = { 
          ...saved, 
          ...data.data.user,
          avatar: newAvatarUrl, 
          avatarUrl: newAvatarUrl, 
          profileImage: newAvatarUrl 
        };
        localStorage.setItem('userInfo', JSON.stringify(updated));
      } catch (e) {
        console.error('Failed to update localStorage:', e);
      }
      
      setMsg({ type: 'success', text: 'Profile photo updated successfully!' });
      setTimeout(() => setMsg(null), 3000);
      
    } catch (err) {
      console.error('Avatar upload error:', err);
      setMsg({ type: 'error', text: err.message });
    } finally { 
      setLoading(false); 
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setMsg(null);
    
    if (!pwForm.currentPassword) {
      setMsg({ type: 'error', text: 'Current password is required' });
      return;
    }
    
    if (!pwForm.newPassword) {
      setMsg({ type: 'error', text: 'New password is required' });
      return;
    }
    
    if (pwForm.newPassword.length < 6) {
      setMsg({ type: 'error', text: 'New password must be at least 6 characters long' });
      return;
    }
    
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setMsg({ type: 'error', text: 'New passwords do not match' });
      return;
    }
    
    if (pwForm.currentPassword === pwForm.newPassword) {
      setMsg({ type: 'error', text: 'New password must be different from current password' });
      return;
    }
    
    setLoading(true);
    try {
      if (isViewingOther) {
        setMsg({ type: 'error', text: 'Cannot change password for other users from this page.' });
        setLoading(false);
        return;
      }

      const res = await fetch(`${API_BASE}/users/change-password`, {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ oldPassword: pwForm.currentPassword, newPassword: pwForm.newPassword })
      });
      const data = await res.json();
      if (!res.ok) {
        const errMsg = data.error_msg || data.details || data.message || 'Password change failed';
        throw new Error(errMsg);
      }
      setMsg({ type: 'success', text: 'Password changed successfully' });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      
      setTimeout(() => setMsg(null), 3000);
    } catch (err) {
      console.error('Password change error:', err);
      setMsg({ type: 'error', text: err.message });
    } finally { 
      setLoading(false); 
    }
  };

  const togglePref = (key) => setPrefs(prev => ({ ...prev, [key]: !prev[key] }));

  const savePrefs = async (e) => {
    e.preventDefault();
    setPrefsLoading(true); 
    setMsg(null);
    try {
      const res = await fetch(`${API_BASE}/users/preferences`, {
        method: 'PUT',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(prefs)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error_msg || data.message || 'Save failed');
      }
      setMsg({ type: 'success', text: 'Preferences saved successfully' });
      
      setTimeout(() => setMsg(null), 3000);
    } catch (err) {
      console.error('Preferences save error:', err);
      setMsg({ type: 'error', text: err.message });
    } finally { 
      setPrefsLoading(false); 
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-3 mb-2">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
              <FaUserCircle className="text-white text-xl" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Profile Settings</h1>
              <p className="text-gray-600">Manage your account information and preferences</p>
            </div>
          </div>
        </div>

        {/* Alert Messages */}
        {msg && (
          <div className={`mb-6 p-4 rounded-xl border-l-4 shadow-sm ${
            msg.type === 'error' 
              ? 'bg-red-50 border-red-400 text-red-700' 
              : 'bg-green-50 border-green-400 text-green-700'
          }`}>
            <div className="flex items-center space-x-2">
              {msg.type === 'error' ? <FaTimes className="text-red-500" /> : <FaCheck className="text-green-500" />}
              <span className="font-medium">{msg.text}</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          
          {/* Profile Overview Card */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 sticky top-8">
              <div className="text-center">
                <div className="relative inline-block mb-6">
                  <div className="w-32 h-32 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center overflow-hidden shadow-xl ring-4 ring-white">
                    {avatarPreview && avatarPreview.trim() !== '' ? (
                      <img 
                        src={avatarPreview} 
                        alt="Profile" 
                        className="w-full h-full object-cover" 
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                        onLoad={(e) => {
                          e.target.style.display = 'block';
                        }}
                        style={{ display: 'block' }}
                      />
                    ) : null}
                    {(!avatarPreview || avatarPreview.trim() === '') && (
                      <FaUser className="text-4xl text-white" />
                    )}
                  </div>
                  <label className="absolute -bottom-2 -right-2 w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl">
                    <FaCamera className="text-white text-sm" />
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleAvatarChange} 
                      className="hidden" 
                    />
                  </label>
                </div>
                
                <h2 className="text-2xl font-bold text-gray-900 mb-1">
                  {form.fullName || 'User'}
                </h2>
                <p className="text-gray-600 text-sm mb-6">{form.email}</p>
                
                <div className="space-y-4">
                  <div className="bg-gray-50 rounded-xl p-4">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-gray-600 font-medium">Role</span>
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        status.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                        status.role === 'staff' ? 'bg-blue-100 text-blue-700' :
                        'bg-green-100 text-green-700'
                      }`}>
                        <FaShieldAlt className="inline mr-1" />
                        {status.role ? status.role.charAt(0).toUpperCase() + status.role.slice(1) : 'User'}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-gray-600 font-medium">Member Since</span>
                      <span className="text-gray-900 font-medium">
                        <FaCalendarAlt className="inline mr-1 text-gray-400" />
                        {status.joinedAt ? new Date(status.joinedAt).toLocaleDateString() : '—'}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-gray-600 font-medium">Account Type</span>
                      <span className="text-gray-900 font-medium">
                        <FaBuilding className="inline mr-1 text-gray-400" />
                        {user?.accountType || 'Standard'}
                      </span>
                    </div>
                    
                    {form.plateNumber && (
                      <div className="flex items-center justify-between text-sm mb-2">
                        <span className="text-gray-600 font-medium">Vehicle</span>
                        <span className="text-gray-900 font-medium">
                          <FaCar className="inline mr-1 text-gray-400" />
                          {form.plateNumber}
                        </span>
                      </div>
                    )}
                    
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 font-medium">Status</span>
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        user?.isActive !== false ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                      }`}>
                        <div className={`inline-block w-2 h-2 rounded-full mr-1 ${
                          user?.isActive !== false ? 'bg-green-500' : 'bg-red-500'
                        }`}></div>
                        {user?.isActive !== false ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                </div>

                {avatarFile && (
                  <div className="mt-6 pt-4 border-t border-gray-100">
                    <button 
                      onClick={handleUploadAvatar}
                      disabled={loading}
                      className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 px-4 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 text-sm font-semibold disabled:opacity-50 shadow-lg"
                    >
                      <FaSave className="inline mr-2" />
                      {loading ? 'Uploading...' : 'Save Photo'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-8">
            
            {/* Personal Information */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <FaUser className="text-blue-600" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">Personal Information</h3>
                </div>
                <button
                  onClick={() => setEditMode(!editMode)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 ${
                    editMode 
                      ? 'bg-gray-100 text-gray-700 hover:bg-gray-200' 
                      : 'bg-blue-100 text-blue-700 hover:bg-blue-200'
                  }`}
                >
                  <FaEdit className="inline mr-2" />
                  {editMode ? 'Cancel' : 'Edit'}
                </button>
              </div>
              
              <form onSubmit={handleSavePersonal} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                      <FaUser className="inline mr-2 text-gray-400" />
                      Full Name
                    </label>
                    <input 
                      name="fullName" 
                      value={form.fullName} 
                      onChange={onChange}
                      disabled={!editMode}
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 ${
                        !editMode ? 'bg-gray-50 text-gray-600 border-gray-200' : 'bg-white border-gray-300'
                      }`}
                      placeholder="Enter your full name"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                      <FaEnvelope className="inline mr-2 text-gray-400" />
                      Email Address
                    </label>
                    <input 
                      name="email" 
                      value={form.email} 
                      onChange={onChange}
                      disabled={!editMode || !isViewingOther}
                      className={`w-full px-4 py-3 border-2 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 ${
                        !editMode || !isViewingOther ? 'bg-gray-50 text-gray-600 border-gray-200' : 'bg-white border-gray-300'
                      }`}
                      placeholder="Enter your email"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                        <FaPhone className="inline mr-2 text-gray-400" />
                        Phone Number
                      </label>
                      <div className="mt-1 flex items-center">
                        <span className="inline-flex items-center px-3 h-12 rounded-l-md border-2 border-r-0 border-gray-200 bg-gray-50 text-gray-500">+251</span>
                        <input
                          name="phone"
                          value={form.phone ? String(form.phone).replace(/^\+251/, '').replace(/^0/, '') : ''}
                          onChange={(e) => {
                            let local = String(e.target.value || '').replace(/\D/g, '');
                            if (local.startsWith('0')) local = local.slice(1);
                            local = local.slice(0, 9);
                            const normalized = local === '' ? '' : '+251' + local;
                            setForm(prev => ({ ...prev, phone: normalized }));
                          }}
                          disabled={!editMode}
                          className={`flex-1 h-12 px-3 border-2 border-l-0 rounded-r-md focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200 ${
                            !editMode ? 'bg-gray-50 text-gray-600 border-gray-200' : 'bg-white border-gray-300'
                          }`}
                          placeholder="912345678"
                        />
                      </div>
                  </div>
                </div>

                {/* Vehicle Information removed per request */}
                
                {editMode && (
                  <div className="flex justify-end pt-6">
                    <button 
                      type="submit"
                      disabled={loading}
                      className="bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 px-8 rounded-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-semibold disabled:opacity-50 shadow-lg"
                    >
                      <FaSave className="inline mr-2" />
                      {loading ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                )}
              </form>
            </div>

            {/* Security Settings */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-8">
              <div className="flex items-center space-x-3 mb-8">
                <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                  <FaLock className="text-red-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Security Settings</h3>
              </div>
              
              <form onSubmit={handlePasswordChange} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="relative">
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                      Current Password
                    </label>
                    <input 
                      type={showPw.current ? 'text' : 'password'} 
                      value={pwForm.currentPassword} 
                      onChange={(e) => setPwForm({...pwForm, currentPassword: e.target.value})}
                      className="w-full px-4 py-3 pr-12 border-2 border-gray-300 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200"
                      placeholder="Enter current password"
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowPw(prev => ({...prev, current: !prev.current}))}
                      className="absolute right-4 top-12 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showPw.current ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                  
                  <div className="relative">
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                      New Password
                    </label>
                    <input 
                      type={showPw.new ? 'text' : 'password'} 
                      value={pwForm.newPassword} 
                      onChange={(e) => setPwForm({...pwForm, newPassword: e.target.value})}
                      className="w-full px-4 py-3 pr-12 border-2 border-gray-300 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200"
                      placeholder="Enter new password"
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowPw(prev => ({...prev, new: !prev.new}))}
                      className="absolute right-4 top-12 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showPw.new ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                  
                  <div className="relative md:col-span-2">
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                      Confirm New Password
                    </label>
                    <input 
                      type={showPw.confirm ? 'text' : 'password'} 
                      value={pwForm.confirmPassword} 
                      onChange={(e) => setPwForm({...pwForm, confirmPassword: e.target.value})}
                      className="w-full px-4 py-3 pr-12 border-2 border-gray-300 rounded-xl focus:ring-4 focus:ring-blue-100 focus:border-blue-500 transition-all duration-200"
                      placeholder="Confirm new password"
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowPw(prev => ({...prev, confirm: !prev.confirm}))}
                      className="absolute right-4 top-12 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      {showPw.confirm ? <FaEyeSlash /> : <FaEye />}
                    </button>
                  </div>
                </div>
                
                <div className="flex justify-end pt-6">
                  <button 
                    type="submit"
                    disabled={loading}
                    className="bg-gradient-to-r from-red-600 to-red-700 text-white py-3 px-8 rounded-xl hover:from-red-700 hover:to-red-800 transition-all duration-200 font-semibold disabled:opacity-50 shadow-lg"
                  >
                    <FaLock className="inline mr-2" />
                    {loading ? 'Updating...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>

            {/* Notification Preferences removed per request */}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
