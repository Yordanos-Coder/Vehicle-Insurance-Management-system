import Notice from "../../models/Notice.js";
export const createNotice = async (req, res) => {
  try {
    console.log('🔍 ========== CREATE NOTICE START ==========');
    console.log('📥 Request body:', JSON.stringify(req.body, null, 2));
    
    const { title, content, priority = 'normal', targetAudience = 'all', targetRoles } = req.body;

    if (!title || !content) {
      console.log('❌ Missing title or content');
      return res.status(400).json({
        success: false,
        error_msg: "Title and content are required"
      });
    }

    const allowed = ['customer', 'staff', 'admin'];
    const normalizeRole = (r) => {
      if (!r) return null;
      let s = String(r).toLowerCase().trim();
      if (s === 'all') return 'all';
      if (s.endsWith('s')) s = s.slice(0, -1);
      if (s === 'customers') s = 'customer';
      if (s === 'admins') s = 'admin';
      return allowed.includes(s) ? s : null;
    };

    let roles = [];
    if (Array.isArray(targetRoles)) {
      roles = targetRoles.map(normalizeRole).filter(Boolean);
      console.log('📋 Target roles from array:', roles);
    } else if (typeof targetAudience === 'string') {
      if (targetAudience === 'all') {
        roles = [...allowed];
        console.log('📋 Target audience is "all", setting roles:', roles);
      } else {
        const r = normalizeRole(targetAudience);
        if (r) roles = [r];
        console.log('📋 Target audience normalized to:', roles);
      }
    }

    console.log('📋 Final target roles:', roles);

    const noticeData = {
      title,
      content,
      priority,
      targetRoles: roles,
      postedBy: req.user._id,
      isActive: true
    };
    
    console.log('💾 Creating notice with data:', JSON.stringify(noticeData, null, 2));

    const notice = await Notice.create(noticeData);
    
    console.log('✅ Notice created successfully');
    console.log('📋 Notice ID:', notice._id);
    console.log('📋 Notice target roles:', notice.targetRoles);
    console.log('📋 Notice is active:', notice.isActive);
    console.log('✅ ========== CREATE NOTICE END ==========');

    return res.status(201).json({
      success: true,
      data: { notice },
      message: "Notice created successfully"
    });

  } catch (err) {
    console.error("❌ Create Notice Error:", err.message);
    console.error("❌ Stack:", err.stack);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, error_msg: 'Validation failed', details: err.message });
    }
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to create notice"
    });
  }
};
export const getNotices = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const notices = await Notice.find()
      .populate('postedBy', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    const noticesNormalized = notices.map(n => {
      const obj = n.toObject ? n.toObject() : { ...n };
      obj.message = obj.content;
      return obj;
    });

    const total = await Notice.countDocuments();

    return res.status(200).json({
      success: true,
      data: {
        notices: noticesNormalized,
        pagination: {
          totalPages: Math.ceil(total / limit),
          currentPage: parseInt(page),
          total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      },
      message: "Notices retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get Notices Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to retrieve notices"
    });
  }
};
export const deleteNotice = async (req, res) => {
  try {
    const { id } = req.params;

    const notice = await Notice.findByIdAndDelete(id);

    if (!notice) {
      return res.status(404).json({
        success: false,
        error_msg: "Notice not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "Notice deleted successfully"
    });

  } catch (err) {
    console.error("❌ Delete Notice Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to delete notice"
    });
  }
};
export const getNoticeById = async (req, res) => {
  try {
    const { id } = req.params;
    const notice = await Notice.findById(id).populate('postedBy', 'fullName email');
    if (!notice) {
      return res.status(404).json({ success: false, error_msg: 'Notice not found' });
    }
    const obj = notice.toObject ? notice.toObject() : { ...notice };
    obj.message = obj.content;
    return res.status(200).json({ success: true, data: { notice: obj }, message: 'Notice retrieved' });
  } catch (err) {
    console.error('❌ Get Notice By ID Error:', err.message);
    return res.status(500).json({ success: false, error_msg: 'Failed to retrieve notice' });
  }
};
export const updateNotice = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, content, priority, targetAudience, targetRoles } = req.body;

    const notice = await Notice.findById(id);
    if (!notice) return res.status(404).json({ success: false, error_msg: 'Notice not found' });

    if (title) notice.title = title;
    if (content) notice.content = content;
    if (priority) notice.priority = priority;
    const allowed = ['customer', 'staff', 'admin'];
    const normalizeRole = (r) => {
      if (!r) return null;
      let s = String(r).toLowerCase().trim();
      if (s === 'all') return 'all';
      if (s.endsWith('s')) s = s.slice(0, -1);
      if (s === 'customers') s = 'customer';
      if (s === 'admins') s = 'admin';
      return allowed.includes(s) ? s : null;
    };

    let roles = [];
    if (Array.isArray(targetRoles)) {
      roles = targetRoles.map(normalizeRole).filter(Boolean);
    } else if (typeof targetAudience === 'string') {
      if (targetAudience === 'all') {
        roles = [...allowed];
      } else {
        const r = normalizeRole(targetAudience);
        if (r) roles = [r];
      }
    }

    if (roles.length) notice.targetRoles = roles;

    await notice.save();

    return res.status(200).json({ success: true, data: { notice }, message: 'Notice updated' });
  } catch (err) {
    console.error('❌ Update Notice Error:', err.message);
    return res.status(500).json({ success: false, error_msg: 'Failed to update notice' });
  }
};
export const getNoticesByTarget = async (req, res) => {
  try {
    console.log('🔍 getNoticesByTarget called');
    const { target } = req.params;
    console.log('📋 Target parameter:', target);
    
    const t = (target || '').toLowerCase();
    if (t === 'all') return getNotices(req, res);
    
    let role = t;
    if (role.endsWith('s')) role = role.slice(0, -1);
    
    console.log('📋 Normalized role:', role);
    
    const allowed = ['customer', 'staff', 'admin'];
    if (!allowed.includes(role)) {
      console.log('❌ Invalid role:', role);
      return res.status(400).json({ success: false, error_msg: 'Invalid target' });
    }

    // Query for notices with the target role and active status
    const query = {
      targetRoles: role,
      $or: [
        { isActive: true },
        { isActive: { $exists: false } }
      ]
    };
    
    console.log('🔍 MongoDB query:', JSON.stringify(query));
    
    const notices = await Notice.find(query)
      .populate('postedBy', 'fullName email')
      .sort({ createdAt: -1 });

    console.log(`✅ Found ${notices.length} notices for role: ${role}`);
    
    if (notices.length > 0) {
      console.log('📋 First notice:', {
        title: notices[0].title,
        targetRoles: notices[0].targetRoles,
        isActive: notices[0].isActive
      });
    }

    const noticesNormalized = notices.map(n => {
      const obj = n.toObject ? n.toObject() : { ...n };
      obj.message = obj.content;
      return obj;
    });

    return res.status(200).json({ 
      success: true, 
      data: { notices: noticesNormalized }, 
      message: `Found ${noticesNormalized.length} notices for ${role}` 
    });
  } catch (err) {
    console.error('❌ Get Notices By Target Error:', err.message);
    console.error('❌ Stack:', err.stack);
    return res.status(500).json({ success: false, error_msg: 'Failed to retrieve notices by target' });
  }
};

  export default {
    createNotice,
    getNotices,
    deleteNotice,
    getNoticeById,
    updateNotice,
    getNoticesByTarget
  };