import User from "../models/user.js";
import Policy from "../models/policy.js";
import Claim from "../models/claim.js";
import Complaint from "../models/Complaint.js";
import Notification from "../models/Notification.js";
import AuditLog from "../models/AuditLog.js";
const createAuditLog = async (action, targetUser, performedBy, details = {}) => {
  try {
    await AuditLog.create({
      action,
      targetModel: 'User',
      targetId: targetUser._id || targetUser,
      performedBy: performedBy._id || performedBy,
      details,
      ipAddress: details.ipAddress,
      userAgent: details.userAgent
    });
  } catch (error) {
    console.error('Audit log creation failed:', error.message);
  }
};

const sendUserNotification = async (userId, type, title, message, metadata = {}) => {
  try {
    await Notification.create({
      userId,
      type,
      title,
      message,
      metadata,
      status: 'unread'
    });
  } catch (error) {
    console.error('Notification creation failed:', error.message);
  }
};
export const getAllUsers = async (req, res) => {
  try {
    console.log(`📥 [getAllUsers] ${req.method} ${req.originalUrl} - User: ${req.user?._id} Role: ${req.user?.role}`);
    
    const { 
      page = 1, 
      limit = 10, 
      search = '', 
      status = '', 
      role = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
      dateFrom = '',
      dateTo = '',
      verified = ''
    } = req.query;
    const filter = { isDeleted: { $ne: true } };
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { plateNumber: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { 'address.city': { $regex: search, $options: 'i' } },
        { vehicleModel: { $regex: search, $options: 'i' } }
      ];
    }
    if (status === 'active') {
      filter.isActive = true;
      filter.isSuspended = false;
    } else if (status === 'inactive') {
      filter.isActive = false;
      filter.isSuspended = false;
    } else if (status === 'suspended') {
      filter.isSuspended = true;
    } else if (status === 'pending') {
      filter.isActive = false;
      filter.isVerified = false;
    } else if (status === 'verified') {
      filter.isVerified = true;
    }
    if (role && ['admin', 'staff', 'customer'].includes(role)) {
      filter.role = role;
    }
    if (verified === 'true') {
      filter.isVerified = true;
    } else if (verified === 'false') {
      filter.isVerified = false;
    }
    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
      if (dateTo) filter.createdAt.$lte = new Date(dateTo + 'T23:59:59.999Z');
    }
    const sortConfig = {};
    const validSortFields = ['createdAt', 'updatedAt', 'fullName', 'email', 'lastLogin'];
    const validSortField = validSortFields.includes(sortBy) ? sortBy : 'createdAt';
    sortConfig[validSortField] = sortOrder === 'desc' ? -1 : 1;
    const users = await User.find(filter)
      .select('-password -__v -loginAttempts -lockUntil')
      .sort(sortConfig)
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .lean();

    const total = await User.countDocuments(filter);
    const stats = await User.aggregate([
      { $match: filter },
      {
        $facet: {
          roleCounts: [
            { $group: { _id: '$role', count: { $sum: 1 } } }
          ],
          statusCounts: [
            { 
              $group: { 
                _id: {
                  $cond: [
                    { $eq: ['$isSuspended', true] },
                    'suspended',
                    {
                      $cond: [
                        { $eq: ['$isActive', true] },
                        'active',
                        'inactive'
                      ]
                    }
                  ]
                },
                count: { $sum: 1 }
              }
            }
          ],
          verificationStats: [
            { 
              $group: { 
                _id: '$isVerified',
                count: { $sum: 1 }
              }
            }
          ]
        }
      }
    ]);

    return res.status(200).json({
      success: true,
      data: {
        users,
        pagination: {
          totalPages: Math.ceil(total / limit),
          currentPage: parseInt(page),
          totalUsers: total,
          usersPerPage: parseInt(limit),
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        },
        filters: {
          applied: { search, status, role, dateFrom, dateTo, verified },
          available: {
            roles: ['admin', 'staff', 'customer'],
            statuses: ['active', 'inactive', 'suspended', 'pending', 'verified']
          }
        },
        statistics: stats[0]
      },
      message: "Users retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get All Users Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to retrieve users",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id)
      .select('-password -__v -loginAttempts -lockUntil')
      .lean();

    if (!user) {
      return res.status(404).json({
        success: false,
        error_msg: "User not found"
      });
    }
    const [policies, claims, complaints, notifications] = await Promise.all([
      Policy.find({ userId: id })
        .select('policyNumber status premiumAmount startDate endDate createdAt')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Claim.find({ userId: id })
        .select('claimNumber status accidentDate estimatedAmount createdAt')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Complaint.find({ userId: id })
        .select('complaintNumber status priority createdAt')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
      Notification.find({ userId: id })
        .select('type title message status createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean()
    ]);
    const totalPremiums = policies.reduce((sum, policy) => sum + (policy.premiumAmount || 0), 0);
    const totalClaims = claims.reduce((sum, claim) => sum + (claim.estimatedAmount || 0), 0);
    const activePolicies = policies.filter(p => p.status === 'active').length;
    const pendingClaims = claims.filter(c => c.status === 'pending').length;

    return res.status(200).json({
      success: true,
      data: {
        user: {
          ...user,
          statistics: {
            policies: {
              total: policies.length,
              active: activePolicies,
              expired: policies.filter(p => p.status === 'expired').length
            },
            claims: {
              total: claims.length,
              pending: pendingClaims,
              approved: claims.filter(c => c.status === 'approved').length,
              paid: claims.filter(c => c.status === 'paid').length
            },
            complaints: {
              total: complaints.length,
              open: complaints.filter(c => c.status === 'open').length,
              resolved: complaints.filter(c => c.status === 'resolved').length
            },
            financial: {
              totalPremiums,
              totalClaims,
              netRevenue: totalPremiums - totalClaims
            }
          },
          recentActivities: [
            ...policies.map(p => ({ 
              type: 'policy', 
              action: p.status === 'active' ? 'Policy Activated' : 'Policy Created',
              description: `Policy ${p.policyNumber}`,
              date: p.createdAt,
              metadata: { policyId: p._id }
            })),
            ...claims.map(c => ({ 
              type: 'claim', 
              action: 'Claim Submitted',
              description: `Claim for accident on ${new Date(c.accidentDate).toLocaleDateString()}`,
              date: c.createdAt,
              metadata: { claimId: c._id }
            })),
            ...complaints.map(c => ({ 
              type: 'complaint', 
              action: 'Complaint Filed',
              description: `Complaint ${c.complaintNumber}`,
              date: c.createdAt,
              metadata: { complaintId: c._id }
            }))
          ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10),
          recentNotifications: notifications
        }
      },
      message: "User details retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get User By ID Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to retrieve user details",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const approveUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { sendNotification = true } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error_msg: "User not found"
      });
    }
    const updatedUser = await User.findByIdAndUpdate(
      id,
      { 

        status: 'active',
        isActive: true,
        isEmailVerified: true,
        isVerified: true,
        isSuspended: false,
        approvedAt: new Date(),
        approvedBy: req.user._id,
        updatedAt: new Date()
      },
      { new: true }
    ).select('-password -__v');
    await createAuditLog(
      'USER_APPROVED',
      user,
      req.user,
      {
        previousStatus: user.isActive ? 'active' : 'inactive',
        newStatus: 'active',
        ipAddress: req.ip,
        userAgent: req.get('User-Agent')
      }
    );
    if (sendNotification) {
      await sendUserNotification(
        id,
        'account_approved',
        'Account Approved',
        'Your account has been approved and is now active. You can now access all features.',
        {
          approvedBy: req.user.fullName,
          approvedAt: new Date()
        }
      );
    }

    return res.status(200).json({
      success: true,
      data: { user: updatedUser },
      message: "User approved successfully"
    });

  } catch (err) {
    console.error("❌ Approve User Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to approve user",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const bulkApproveUsers = async (req, res) => {
  try {
    const { userIds, sendNotifications = true } = req.body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({
        success: false,
        error_msg: "User IDs array is required"
      });
    }
    const usersBefore = await User.find({ _id: { $in: userIds } });

    const result = await User.updateMany(
      { _id: { $in: userIds } },
      { 

        status: 'active',
        isActive: true,
        isEmailVerified: true,
        isVerified: true,
        isSuspended: false,
        approvedAt: new Date(),
        approvedBy: req.user._id,
        updatedAt: new Date()
      }
    );
    for (const user of usersBefore) {
      await createAuditLog(
        'USER_APPROVED_BULK',
        user,
        req.user,
        {
          bulkOperation: true,
          totalUsers: userIds.length,
          ipAddress: req.ip
        }
      );
    }
    if (sendNotifications) {
      for (const userId of userIds) {
        await sendUserNotification(
          userId,
          'account_approved',
          'Account Approved',
          'Your account has been approved and is now active.',
          {
            approvedBy: req.user.fullName,
            approvedAt: new Date()
          }
        );
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        modifiedCount: result.modifiedCount,
        approvedUsers: userIds,
        skippedUsers: userIds.length - result.modifiedCount
      },
      message: `${result.modifiedCount} users approved successfully`
    });

  } catch (err) {
    console.error("❌ Bulk Approve Users Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to approve users",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const suspendUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, duration, sendNotification = true } = req.body;
    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        error_msg: "Cannot suspend your own account"
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error_msg: "User not found"
      });
    }

    const suspensionData = {
      isSuspended: true,
      isActive: false,
      suspensionReason: reason,
      suspendedAt: new Date(),
      suspendedBy: req.user._id,
      updatedAt: new Date()
    };
    if (duration) {
      const suspendUntil = new Date();
      suspendUntil.setDate(suspendUntil.getDate() + parseInt(duration));
      suspensionData.suspendedUntil = suspendUntil;
    }

    const updatedUser = await User.findByIdAndUpdate(
      id,
      suspensionData,
      { new: true }
    ).select('-password -__v');
    await createAuditLog(
      'USER_SUSPENDED',
      user,
      req.user,
      {
        reason,
        duration,
        previousStatus: 'active',
        newStatus: 'suspended',
        ipAddress: req.ip
      }
    );
    if (sendNotification) {
      await sendUserNotification(
        id,
        'account_suspended',
        'Account Suspended',
        `Your account has been suspended. Reason: ${reason}`,
        {
          reason,
          duration,
          suspendedBy: req.user.fullName,
          suspendedAt: new Date()
        }
      );
    }

    return res.status(200).json({
      success: true,
      data: { user: updatedUser },
      message: "User suspended successfully"
    });

  } catch (err) {
    console.error("❌ Suspend User Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to suspend user",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const reactivateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { sendNotification = true } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error_msg: "User not found"
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      id,
      { 
        isSuspended: false,
        isActive: true,
        suspensionReason: undefined,
        suspendedAt: undefined,
        suspendedBy: undefined,
        suspendedUntil: undefined,
        reactivatedAt: new Date(),
        reactivatedBy: req.user._id,
        updatedAt: new Date()
      },
      { new: true }
    ).select('-password -__v');
    await createAuditLog(
      'USER_REACTIVATED',
      user,
      req.user,
      {
        previousStatus: 'suspended',
        newStatus: 'active',
        ipAddress: req.ip
      }
    );
    if (sendNotification) {
      await sendUserNotification(
        id,
        'account_reactivated',
        'Account Reactivated',
        'Your account has been reactivated and is now active.',
        {
          reactivatedBy: req.user.fullName,
          reactivatedAt: new Date()
        }
      );
    }

    return res.status(200).json({
      success: true,
      data: { user: updatedUser },
      message: "User reactivated successfully"
    });

  } catch (err) {
    console.error("❌ Reactivate User Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to reactivate user",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role, reason, sendNotification = true } = req.body;
    const validRoles = ['admin', 'staff', 'customer'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        error_msg: "Invalid role",
        details: `Role must be one of: ${validRoles.join(', ')}`
      });
    }
    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        error_msg: "Cannot change your own role"
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error_msg: "User not found"
      });
    }

    const previousRole = user.role;

    const updatedUser = await User.findByIdAndUpdate(
      id,
      { 
        role,
        roleUpdatedAt: new Date(),
        roleUpdatedBy: req.user._id,
        roleChangeReason: reason,
        updatedAt: new Date()
      },
      { new: true }
    ).select('-password -__v');
    await createAuditLog(
      'USER_ROLE_CHANGED',
      user,
      req.user,
      {
        previousRole,
        newRole: role,
        reason,
        ipAddress: req.ip
      }
    );
    if (sendNotification) {
      await sendUserNotification(
        id,
        'role_changed',
        'Role Updated',
        `Your account role has been changed from ${previousRole} to ${role}.`,
        {
          previousRole,
          newRole: role,
          changedBy: req.user.fullName,
          changedAt: new Date(),
          reason
        }
      );
    }

    return res.status(200).json({
      success: true,
      data: { user: updatedUser },
      message: `User role updated from ${previousRole} to ${role} successfully`
    });

  } catch (err) {
    console.error("❌ Update User Role Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to update user role",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, permanent = false, sendNotification = true } = req.body;
    if (user.role === 'admin') {
      const activeAdminCount = await User.countDocuments({ role: 'admin', status: 'active' });
      if (activeAdminCount <= 1) {
        return res.status(400).json({
          success: false,
          error_msg: 'Cannot delete the last active administrator account. At least one active admin must remain.'
        });
      }
    }
    if (id === req.user._id.toString()) {
      const requesterIsAdmin = req.user.role === 'admin';
      if (requesterIsAdmin) {
        const activeAdminCount = await User.countDocuments({ role: 'admin', status: 'active' });
        if (activeAdminCount <= 1) {
          return res.status(400).json({
            success: false,
            error_msg: 'Cannot delete your own account because you are the last active administrator.'
          });
        }
      }
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error_msg: "User not found"
      });
    }
    const [activePolicies, pendingClaims] = await Promise.all([
      Policy.countDocuments({ userId: id, status: 'active' }),
      Claim.countDocuments({ userId: id, status: { $in: ['pending', 'under_review'] } })
    ]);

    if (activePolicies > 0 || pendingClaims > 0) {
      return res.status(400).json({
        success: false,
        error_msg: "Cannot delete user with active policies or pending claims",
        details: {
          activePolicies,
          pendingClaims
        }
      });
    }

    let result;
    if (permanent) {

      result = await User.findByIdAndDelete(id);
    } else {

      result = await User.findByIdAndUpdate(id, {
        isActive: false,
        isDeleted: true,
        deletedAt: new Date(),
        deletedBy: req.user._id,
        deletionReason: reason
      });
    }
    await createAuditLog(
      permanent ? 'USER_DELETED_PERMANENTLY' : 'USER_DELETED',
      user,
      req.user,
      {
        permanent,
        reason,
        hadActivePolicies: activePolicies,
        hadPendingClaims: pendingClaims,
        ipAddress: req.ip
      }
    );
    if (sendNotification && !permanent) {
      await sendUserNotification(
        id,
        'account_deleted',
        'Account Deleted',
        'Your account has been deleted from the system.',
        {
          deletedBy: req.user.fullName,
          deletedAt: new Date(),
          reason
        }
      );
    }

    return res.status(200).json({
      success: true,
      message: `User ${permanent ? 'permanently deleted' : 'deleted'} successfully`,
      data: {
        deletedUserId: id,
        deletedAt: new Date(),
        permanent,
        reason
      }
    });

  } catch (err) {
    console.error("❌ Delete User Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to delete user",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const bulkDeleteUsers = async (req, res) => {
  try {
    const { userIds, reason, permanent = false, sendNotifications = true } = req.body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({
        success: false,
        error_msg: "User IDs array is required"
      });
    }
    const filteredUserIds = userIds.filter(id => id !== req.user._id.toString());
    const [problematicUsers] = await Promise.all([
      User.find({
        _id: { $in: filteredUserIds },
        $or: [
          { 'policies.status': 'active' },
          { 'claims.status': { $in: ['pending', 'under_review'] } }
        ]
      }).select('_id fullName')
    ]);

    if (problematicUsers.length > 0 && !permanent) {
      return res.status(400).json({
        success: false,
        error_msg: "Some users have active policies or pending claims",
        details: {
          problematicUsers: problematicUsers.map(u => ({ id: u._id, name: u.fullName })),
          totalProblematic: problematicUsers.length
        }
      });
    }

    let result;
    if (permanent) {
      result = await User.deleteMany({ _id: { $in: filteredUserIds } });
    } else {
      result = await User.updateMany(
        { _id: { $in: filteredUserIds } },
        { 
          isActive: false,
          isDeleted: true,
          deletedAt: new Date(),
          deletedBy: req.user._id,
          deletionReason: reason
        }
      );
    }
    for (const userId of filteredUserIds) {
      await createAuditLog(
        permanent ? 'USER_DELETED_PERMANENTLY_BULK' : 'USER_DELETED_BULK',
        userId,
        req.user,
        {
          bulkOperation: true,
          permanent,
          reason,
          totalUsers: filteredUserIds.length,
          ipAddress: req.ip
        }
      );
    }
    if (sendNotifications && !permanent) {
      for (const userId of filteredUserIds) {
        await sendUserNotification(
          userId,
          'account_deleted',
          'Account Deleted',
          'Your account has been deleted from the system.',
          {
            deletedBy: req.user.fullName,
            deletedAt: new Date(),
            reason
          }
        );
      }
    }

    return res.status(200).json({
      success: true,
      data: {
        modifiedCount: result.modifiedCount || result.deletedCount,
        deletedUsers: filteredUserIds,
        skippedUsers: userIds.length - filteredUserIds.length,
        problematicUsers: problematicUsers?.length || 0
      },
      message: `${result.modifiedCount || result.deletedCount} users ${permanent ? 'permanently deleted' : 'deleted'} successfully`
    });

  } catch (err) {
    console.error("❌ Bulk Delete Users Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to delete users",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getUserStatistics = async (req, res) => {
  try {
    const [
      totalUsers,
      activeUsers,
      pendingUsers,
      suspendedUsers,
      usersByRole,
      recentRegistrations,
      userActivity
    ] = await Promise.all([
      User.countDocuments({ isDeleted: { $ne: true } }),
      User.countDocuments({ isActive: true, isDeleted: { $ne: true } }),
      User.countDocuments({ isActive: false, isSuspended: false, isVerified: false, isDeleted: { $ne: true } }),
      User.countDocuments({ isSuspended: true, isDeleted: { $ne: true } }),
      User.aggregate([
        { $match: { isDeleted: { $ne: true } } },
        { $group: { _id: '$role', count: { $sum: 1 } } }
      ]),
      User.countDocuments({
        createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        isDeleted: { $ne: true }
      }),
      User.aggregate([
        { $match: { isDeleted: { $ne: true } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } },
        { $limit: 30 }
      ])
    ]);

    const userManagementPercentage = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0;

    return res.status(200).json({
      success: true,
      data: {
        overview: {
          totalUsers,
          activeUsers,
          pendingUsers,
          suspendedUsers,
          recentRegistrations,
          userManagementPercentage
        },
        byRole: usersByRole.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {}),
        activity: userActivity,
        summary: {
          activeRate: userManagementPercentage,
          pendingRate: totalUsers > 0 ? Math.round((pendingUsers / totalUsers) * 100) : 0,
          suspensionRate: totalUsers > 0 ? Math.round((suspendedUsers / totalUsers) * 100) : 0,
          growthRate: totalUsers > 0 ? Math.round((recentRegistrations / totalUsers) * 100) : 0
        }
      },
      message: "User statistics retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get User Statistics Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to retrieve user statistics",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const exportUsers = async (req, res) => {
  try {
    const { format = 'json', fields, filters = {} } = req.query;
    const filter = { isDeleted: { $ne: true } };
    
    if (filters.role) filter.role = filters.role;
    if (filters.status) {
      if (filters.status === 'active') {
        filter.isActive = true;
        filter.isSuspended = false;
      } else if (filters.status === 'suspended') {
        filter.isSuspended = true;
      }
    }

    const users = await User.find(filter)
      .select('-password -__v -loginAttempts -lockUntil')
      .lean();
    await createAuditLog(
      'USERS_EXPORTED',
      { _id: 'multiple' },
      req.user,
      {
        format,
        filters,
        totalExported: users.length,
        ipAddress: req.ip
      }
    );

    if (format === 'csv') {

      const fieldsToExport = fields ? fields.split(',') : ['fullName', 'email', 'phone', 'role', 'isActive', 'createdAt'];
      
      const csvHeaders = fieldsToExport.join(',');
      const csvRows = users.map(user => 
        fieldsToExport.map(field => {
          const value = user[field];
          return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
        }).join(',')
      );
      
      const csvContent = [csvHeaders, ...csvRows].join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=users_export_${Date.now()}.csv`);
      return res.send(csvContent);
    }
    return res.status(200).json({
      success: true,
      data: users,
      message: "Users exported successfully",
      metadata: {
        total: users.length,
        exportedAt: new Date(),
        format: 'json',
        exportedBy: req.user.fullName
      }
    });

  } catch (err) {
    console.error("❌ Export Users Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to export users",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getUserActivityLogs = async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const activities = await AuditLog.find({ targetId: id })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .populate('performedBy', 'fullName email role')
      .lean();

    const total = await AuditLog.countDocuments({ targetId: id });

    return res.status(200).json({
      success: true,
      data: {
        activities,
        pagination: {
          totalPages: Math.ceil(total / limit),
          currentPage: parseInt(page),
          totalActivities: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      },
      message: "User activity logs retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get User Activity Logs Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to retrieve user activity logs",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export default {

  getAllUsers,
  getUserById,
  approveUser,
  bulkApproveUsers,
  suspendUser,
  reactivateUser,
  updateUserRole,
  deleteUser,
  bulkDeleteUsers,
  getUserStatistics,
  exportUsers,
  getUserActivityLogs
};
export const getPublicUsersSummary = async (req, res) => {
  try {
    const [totalUsers, activeUsers, sampleUsers] = await Promise.all([
      User.countDocuments({ isDeleted: { $ne: true } }),
      User.countDocuments({ isActive: true, isDeleted: { $ne: true } }),
      User.find({ isDeleted: { $ne: true } })
        .select('fullName email role isActive createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean()
    ]);

    return res.status(200).json({
      success: true,
      data: {
        totalUsers,
        activeUsers,
        recentUsers: sampleUsers
      },
      message: 'Public user summary retrieved successfully'
    });

  } catch (err) {
    console.error('❌ Public Users Summary Error:', err.message);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to retrieve public user summary',
      details: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
  }
};
export const getCurrentUser = async (req, res) => {
  try {
    if (!req.user || !req.user._id) {
      return res.status(401).json({ success: false, error_msg: 'Not authenticated' });
    }

    const user = await User.findById(req.user._id)
      .select('-password -__v -loginAttempts -lockUntil')
      .populate('createdBy', 'fullName email')
      .lean();

    if (!user) return res.status(404).json({ success: false, error_msg: 'User not found' });
    user.avatar = user.profileImage || user.avatarUrl || null;
    user.avatarUrl = user.avatar || user.avatarUrl || null;

    return res.status(200).json({ 
      success: true, 
      data: { user }, 
      message: 'Current user retrieved successfully' 
    });
  } catch (err) {
    console.error('❌ Get Current User Error:', err.message);
    return res.status(500).json({ 
      success: false, 
      error_msg: 'Failed to retrieve current user' 
    });
  }
};
export const getCurrentUserNotifications = async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 5;

    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ status: 1, createdAt: -1 })
      .limit(limit)
      .lean();

    const unreadCount = await Notification.countDocuments({ userId: req.user._id, status: 'unread' });

    return res.status(200).json({ success: true, data: { notifications, unreadCount } });
  } catch (err) {
    console.error('❌ Get current user notifications error:', err.message || err);
    return res.status(500).json({ success: false, error_msg: 'Failed to retrieve notifications' });
  }
};
export const markNotificationsRead = async (req, res) => {
  try {
    const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
    if (ids.length === 0) return res.status(400).json({ success: false, error_msg: 'No notification ids provided' });

    await Notification.updateMany({ _id: { $in: ids }, userId: req.user._id }, { status: 'read', readAt: new Date() });
    return res.status(200).json({ success: true, message: 'Notifications marked as read' });
  } catch (err) {
    console.error('❌ Mark notifications read error:', err.message || err);
    return res.status(500).json({ success: false, error_msg: 'Failed to mark notifications' });
  }
};