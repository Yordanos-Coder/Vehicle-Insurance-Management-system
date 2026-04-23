import User from "../../models/user.js";
import Policy from "../../models/policy.js";
import Contract from "../../models/Contract.js";
import Claim from "../../models/claim.js";
import Accident from "../../models/Accident.js";
import AccidentReport from "../../models/AccidentReport.js";
import Vehicle from "../../models/vehicle.js";
import { getFileUrl } from '../../middleware/uploadMiddleware.js';
import pathModule from 'path';
import CustomerInfo from "../../models/CustomerInfo.js";
import Notice from "../../models/Notice.js";
import Complaint from "../../models/Complaint.js";
export const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = '', role = '' } = req.query;
    const filter = {};
    if (search) {
      filter.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { plateNumber: { $regex: search, $options: 'i' } }
      ];
    }
    if (status === 'active') {
      filter.status = 'active';
    } else if (status === 'pending') {
      filter.status = 'pending';
    } else if (status === 'suspended') {
      filter.status = 'suspended';
    } else if (status) {
      filter.status = status;
    }
    
    if (role) filter.role = role;

    const users = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(filter);

    return res.status(200).json({
      success: true,
      data: {
        users,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        total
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
export const bulkApproveUsers = async (req, res) => {
  try {
    const { userIds } = req.body;

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({
        success: false,
        error_msg: "User IDs array is required"
      });
    }

    const result = await User.updateMany(
      { _id: { $in: userIds } },
      { 
        isActive: true,
        isSuspended: false,
        updatedAt: new Date()
      }
    );

    return res.status(200).json({
      success: true,
      data: {
        modifiedCount: result.modifiedCount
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
export const approveUser = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findByIdAndUpdate(
      id,
      { 
        isActive: true,
        isSuspended: false,
        updatedAt: new Date()
      },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        error_msg: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: { user },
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
export const suspendUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        error_msg: "Cannot suspend your own account"
      });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { 
        isSuspended: true,
        isActive: false,
        updatedAt: new Date()
      },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        error_msg: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: { user },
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

    const user = await User.findByIdAndUpdate(
      id,
      { 
        isSuspended: false,
        isActive: true,
        updatedAt: new Date()
      },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        error_msg: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: { user },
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
export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        error_msg: "Cannot delete your own account"
      });
    }

    const user = await User.findByIdAndDelete(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        error_msg: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      message: "User deleted successfully"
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
export const updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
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

    const user = await User.findByIdAndUpdate(
      id,
      { 
        role,
        updatedAt: new Date()
      },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        error_msg: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: { user },
      message: `User role updated to ${role}`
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
export const getUserDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id).select('-password');

    if (!user) {
      return res.status(404).json({
        success: false,
        error_msg: "User not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: { user },
      message: "User details retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get User Details Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to retrieve user details",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getContracts = async (req, res) => {
  try {
    const { page = 1, limit = 10, status = '', customerId = '' } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    if (customerId) filter.customerId = customerId;

    console.log('🔍 Fetching contracts with filter:', filter);

    const contracts = await Contract.find(filter)
      .populate('customerId', 'fullName email phone')
      .populate('policyId', 'title policyNumber coverageType')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Contract.countDocuments(filter);

    console.log(`✅ Found ${contracts.length} contracts (Total: ${total})`);

    return res.status(200).json({
      success: true,
      data: contracts,
      pagination: {
        totalPages: Math.ceil(total / limit),
        currentPage: parseInt(page),
        total,
        limit: parseInt(limit)
      },
      message: "Contracts retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get Contracts Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to retrieve contracts",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const approveContract = async (req, res) => {
  try {
    const { id } = req.params;

    const contract = await Contract.findByIdAndUpdate(
      id,
      { 
        status: 'Active',
        'workflow.approvedAt': new Date(),
        'workflow.approvedBy': req.user._id,
        updatedAt: new Date()
      },
      { new: true }
    ).populate('customerId', 'fullName email phone');

    if (!contract) {
      return res.status(404).json({
        success: false,
        error_msg: "Contract not found"
      });
    }
    try {
      const PolicyGenerationService = (await import('../../services/PolicyGenerationService.js')).default;
      const generatedPolicy = await PolicyGenerationService.generatePolicyFromContract(id, req.user._id);
      
      console.log(`✅ Policy automatically generated: ${generatedPolicy.policyNumber} for contract ${id}`);
      
      return res.status(200).json({
        success: true,
        data: { 
          contract,
          generatedPolicy: {
            policyNumber: generatedPolicy.policyNumber,
            status: generatedPolicy.status
          }
        },
        message: "Contract approved and policy generated successfully"
      });
      
    } catch (policyError) {
      console.error('❌ Policy generation failed:', policyError.message);
      return res.status(200).json({
        success: true,
        data: { contract },
        message: "Contract approved successfully. Policy generation will be retried.",
        warning: 'Policy generation failed but can be retried manually.'
      });
    }

  } catch (err) {
    console.error("❌ Approve Contract Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to approve contract",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getAccidentReports = async (req, res) => {
  try {
    const { page = 1, limit = 10, status = '', search = '', severity = '', startDate = '', endDate = '' } = req.query;
    
    const filter = {};
    if (status) filter.status = status;
    if (severity) filter['damage.severity'] = severity;
    
    // Date range filter
    if (startDate || endDate) {
      filter.incidentDate = {};
      if (startDate) filter.incidentDate.$gte = new Date(startDate);
      if (endDate) filter.incidentDate.$lte = new Date(endDate);
    }
    
    // Search filter
    if (search) {
      filter.$or = [
        { reportNumber: { $regex: search, $options: 'i' } },
        { 'policyHolder.name': { $regex: search, $options: 'i' } },
        { 'insuredVehicle.registrationNumber': { $regex: search, $options: 'i' } },
        { 'primaryVehicle.plateNumber': { $regex: search, $options: 'i' } },
        { 'location.address': { $regex: search, $options: 'i' } }
      ];
    }
    
    const [accidentReportsRaw, claimsRaw, accidentsRaw] = await Promise.all([
      AccidentReport.find(filter)
        .populate('customerId', 'fullName email phone')
        .populate('policyId', 'policyNumber title')
        .lean(),
      Claim.find(filter).populate('user', 'fullName email phone plateNumber').lean(),
      Accident.find(filter)
        .populate({ path: 'customerId', populate: { path: 'user', select: 'fullName email phone' } })
        .populate({ path: 'vehicleId', select: 'make model plateNumber' })
        .lean()
    ]);
    const combined = [
      ...(accidentReportsRaw || []).map(item => ({ ...item, _source: 'accidentReport' })),
      ...(claimsRaw || []).map(item => ({ ...item, _source: 'claim' })),
      ...(accidentsRaw || []).map(item => ({ ...item, _source: 'accident' }))
    ];
    const missingCustomerIds = new Set();
    const missingVehicleIds = new Set();
    combined.forEach(it => {
      try {
        if (it._source === 'accident') {
          const cid = it.customerId;
          if (cid && !(typeof cid === 'object' && (cid.fullName || cid.user))) {

            missingCustomerIds.add(String(cid));
          }
          const vid = it.vehicleId;
          if (vid && !(typeof vid === 'object' && (vid.make || vid.plateNumber))) {
            missingVehicleIds.add(String(vid));
          }
        }
      } catch (e) {}
    });

    let customerInfoMap = {};
    let vehicleMap = {};
    if (missingCustomerIds.size > 0) {
      const ids = Array.from(missingCustomerIds);
      const custs = await CustomerInfo.find({ _id: { $in: ids } }).populate('user', 'fullName email phone').lean();
      customerInfoMap = (custs || []).reduce((acc, c) => { acc[String(c._id)] = c; return acc; }, {});
    }

    try {
      console.log('DEBUG getAccidentReports - missingCustomerIds:', Array.from(missingCustomerIds).slice(0,10));
      console.log('DEBUG getAccidentReports - missingVehicleIds:', Array.from(missingVehicleIds).slice(0,10));
      console.log('DEBUG getAccidentReports - customerInfoMap keys:', Object.keys(customerInfoMap).slice(0,10));
      console.log('DEBUG getAccidentReports - vehicleMap keys:', Object.keys(vehicleMap).slice(0,10));
      console.log('DEBUG getAccidentReports - combined sample count:', combined.length);
      if (combined.length > 0) console.log('DEBUG getAccidentReports - combined[0] keys:', Object.keys(combined[0] || {}).slice(0,20));
    } catch (e) {
      console.error('DEBUG getAccidentReports - debug log error', e && e.message);
    }
    if (missingVehicleIds.size > 0) {
      const vids = Array.from(missingVehicleIds);
      const vehs = await Vehicle.find({ _id: { $in: vids } }).lean();
      vehicleMap = (vehs || []).reduce((acc, v) => { acc[String(v._id)] = v; return acc; }, {});
    }
    const normalized = combined.map(orig => {
      const item = { ...orig };
      const date = item.incidentDate || item.accidentDate || item.createdAt || item.reportDate || item.submittedAt || item.date || null;
      const accidentId = item.reportNumber || item.accidentId || item.claimId || (item._id ? String(item._id) : null);
      
      let customer = { fullName: 'N/A', email: null, phone: null };
      
      try {
        // For AccidentReport records, extract customer data from policyHolder
        if (item._source === 'accidentReport') {
          // First try populated customerId
          if (item.customerId && typeof item.customerId === 'object') {
            customer.fullName = item.customerId.fullName || 'N/A';
            customer.email = item.customerId.email || null;
            customer.phone = item.customerId.phone || null;
          }
          // Then try policyHolder data (this is where customer form data is stored)
          else if (item.policyHolder) {
            customer.fullName = item.policyHolder.name || 'N/A';
            customer.email = item.policyHolder.email || null;
            customer.phone = item.policyHolder.phone || null;
          }
          // Fallback to reportedBy
          else if (item.reportedBy) {
            customer.fullName = item.reportedBy;
          }
        }
        // Handle other sources (claims, accidents)
        else if (item._source === 'accident' && item.customerId) {
          let cust = item.customerId;
          if (cust && (typeof cust === 'string' || cust._id)) {
            const key = String(cust._id || cust);
            if (customerInfoMap[key]) cust = customerInfoMap[key];
          }
          if (cust.user) {
            const u = cust.user;
            customer.fullName = u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'N/A';
            customer.email = u.email || null;
            customer.phone = u.phone || null;
          } else {
            customer.fullName = cust.fullName || cust.name || 'N/A';
            customer.email = cust.email || null;
            customer.phone = cust.phone || null;
          }
        } else if (item.user) {
          const u = item.user;
          customer.fullName = u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'N/A';
          customer.email = u.email || null;
          customer.phone = u.phone || null;
        }
      } catch (e) {
        console.error('Error extracting customer data:', e);
      }
      
      let vehicle = { make: null, model: null, plateNumber: null };
      
      try {
        // For AccidentReport records, extract vehicle data from insuredVehicle or primaryVehicle
        if (item._source === 'accidentReport') {
          // Try insuredVehicle first (this is where customer form data is stored)
          if (item.insuredVehicle) {
            vehicle.make = item.insuredVehicle.make || null;
            vehicle.model = item.insuredVehicle.model || null;
            vehicle.plateNumber = item.insuredVehicle.registrationNumber || null;
          }
          // Fallback to primaryVehicle
          else if (item.primaryVehicle) {
            vehicle.make = item.primaryVehicle.make || null;
            vehicle.model = item.primaryVehicle.model || null;
            vehicle.plateNumber = item.primaryVehicle.plateNumber || null;
          }
        }
        // Handle other sources
        else if (item.vehicleId) {
          let vid = item.vehicleId;
          if (vid && (typeof vid === 'string' || vid._id)) {
            const vkey = String(vid._id || vid);
            if (vehicleMap[vkey]) vid = vehicleMap[vkey];
          }
          vehicle.make = vid.make || null;
          vehicle.model = vid.model || null;
          vehicle.plateNumber = vid.plateNumber || vid.plate || null;
        } else if (item.vehicle) {
          vehicle.make = item.vehicle.make || null;
          vehicle.model = item.vehicle.model || null;
          vehicle.plateNumber = item.vehicle.plateNumber || item.vehicle.plate || null;
        }
      } catch (e) {
        console.error('Error extracting vehicle data:', e);
      }
      
      let location = 'N/A';
      try {
        // For AccidentReport records, extract location from location.address or accidentDetails
        if (item._source === 'accidentReport') {
          if (item.location && item.location.address) {
            location = item.location.address;
          } else if (item.accidentDetails && item.accidentDetails.placeOfAccident) {
            location = item.accidentDetails.placeOfAccident;
          }
        } else {
          if (typeof item.location === 'string' && item.location.trim()) {
            location = item.location;
          } else if (item.location && typeof item.location === 'object') {
            location = item.location.address || (item.location.lat && item.location.lng ? `${item.location.lat},${item.location.lng}` : 'N/A');
          } else if (item.address) {
            location = item.address;
          }
        }
      } catch (e) {
        console.error('Error extracting location data:', e);
      }
      
      // Extract severity and damage information
      const severity = item.damage?.severity || item.severity || item.severityLevel || null;
      const estimatedDamage = item.damage?.estimatedCost || item.estimatedDamage || item.estimated_damage || item.damageEstimate || null;
      const status = item.status || 'pending';
      
      // Count photos from evidence
      let photosCount = 0;
      try {
        if (item.evidence && item.evidence.photos && Array.isArray(item.evidence.photos)) {
          photosCount = item.evidence.photos.length;
        } else if (Array.isArray(item.photos)) {
          photosCount = item.photos.length;
        } else if (item.photos && typeof item.photos === 'object') {
          photosCount = (Array.isArray(item.photos.damagePhotos) ? item.photos.damagePhotos.length : 0)
            + (Array.isArray(item.photos.scenePhotos) ? item.photos.scenePhotos.length : 0)
            + (Array.isArray(item.photos.trafficReports) ? item.photos.trafficReports.length : 0);
        }
      } catch (e) { 
        photosCount = 0; 
      }

      const hasPhotos = photosCount > 0;

      // build canonical nested objects matching frontend expectations
      const reportObj = {
        _id: item._id || accidentId || 'N/A',
        reportId: accidentId || (item.reportNumber || null) || 'N/A',
        status: status || 'N/A'
      };

      const incidentDateObj = (dt) => {
        if (!dt) return { date: 'N/A', time: 'N/A' };
        try {
          const d = new Date(dt);
          if (isNaN(d.getTime())) return { date: 'N/A', time: 'N/A' };
          const iso = d.toISOString();
          const [datePart, timePart] = iso.split('T');
          return { date: datePart, time: (timePart || 'N/A').slice(0,8) };
        } catch (e) {
          return { date: 'N/A', time: 'N/A' };
        }
      };

      const incidentObj = {
        ...incidentDateObj(date),
        location: location || 'N/A'
      };

      const customerObj = {
        fullName: (customer && customer.fullName) || 'N/A',
        phone: (customer && customer.phone) || 'N/A',
        email: (customer && customer.email) || 'N/A'
      };

      const vehicleObj = {
        vehicleName: (vehicle && ((vehicle.make && vehicle.model) ? `${vehicle.make} ${vehicle.model}` : (vehicle.make || vehicle.model))) || 'N/A',
        plateNumber: vehicle && (vehicle.plateNumber || vehicle.plate || item.vehiclePlate) || 'N/A'
      };

      return {
        ...item,
        // canonical identifiers — provide multiple aliases for frontend compatibility
        accidentId,
        report: reportObj,
        reportId: reportObj.reportId,
        reportNumber: reportObj.reportId,
        id: item._id || item.id || reportObj._id,
        _id: item._id || item.id || reportObj._id,

        // incident, customer and vehicle nested objects matching spec
        incident: incidentObj,
        customer: customerObj,
        vehicle: vehicleObj,

        // flat convenience fields retained for compatibility
        date: incidentObj.date !== 'N/A' ? incidentObj.date : 'N/A',
        time: incidentObj.time !== 'N/A' ? incidentObj.time : 'N/A',
        location: incidentObj.location,

        customerFullName: customerObj.fullName,
        customerEmail: customerObj.email,
        customerPhone: customerObj.phone,

        vehicleMake: vehicle.make || 'N/A',
        vehicleModel: vehicle.model || 'N/A',
        vehiclePlate: vehicleObj.plateNumber,

        severity,
        status: status || 'N/A',
        estimatedDamage,
        photosCount,
        hasPhotos
      };
    });
    // Sort by most recent first
    normalized.sort((a, b) => new Date(b.createdAt || b.reportDate || b.submittedAt || b.incidentDate) - new Date(a.createdAt || a.reportDate || a.submittedAt || a.incidentDate));

    // Calculate statistics
    const stats = {
      byStatus: [],
      bySeverity: [],
      total: normalized.length
    };
    
    // Group by status
    const statusCounts = {};
    const severityCounts = {};
    
    normalized.forEach(item => {
      const status = item.status || 'pending';
      statusCounts[status] = (statusCounts[status] || 0) + 1;
      
      if (item.severity) {
        severityCounts[item.severity] = (severityCounts[item.severity] || 0) + 1;
      }
    });
    
    stats.byStatus = Object.entries(statusCounts).map(([status, count]) => ({ _id: status, count }));
    stats.bySeverity = Object.entries(severityCounts).map(([severity, count]) => ({ _id: severity, count }));

    const total = normalized.length;
    const start = (page - 1) * limit;
    const paginated = normalized.slice(start, start + Number(limit));

    const totalPages = Math.ceil(total / limit);
    const pagination = {
      totalPages,
      currentPage: Number(page),
      total,
      limit: Number(limit)
    };

    return res.status(200).json({
      success: true,
      data: {
        // keep original key for backward compatibility
        accidents: paginated,
        // add common aliases some frontend components expect
        reports: paginated,
        stats,
        pagination,
        totalPages: pagination.totalPages,
        currentPage: pagination.currentPage,
        total: pagination.total
      },
      message: "Accident reports retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get Accident Reports Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to retrieve accident reports",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const updateAccidentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'under_review', 'approved', 'rejected', 'settled', 'submitted', 'closed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error_msg: "Invalid status",
        details: `Status must be one of: ${validStatuses.join(', ')}`
      });
    }
    let accident = await AccidentReport.findByIdAndUpdate(
      id,
      { 
        status,
        updatedAt: new Date()
      },
      { new: true }
    ).populate('customerId', 'fullName email phone');

    if (!accident) {

      accident = await Claim.findByIdAndUpdate(
        id,
        { 
          status,
          updatedAt: new Date()
        },
        { new: true }
      ).populate('user', 'fullName email phone plateNumber');
    }

    if (!accident) {
      return res.status(404).json({
        success: false,
        error_msg: "Accident report not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: { accident },
      message: `Accident status updated to ${status}`
    });

  } catch (err) {
    console.error("❌ Update Accident Status Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to update accident status",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const createNotice = async (req, res) => {
  try {

    const { title, content, priority = 'normal', targetAudience = 'all', targetRoles } = req.body;

    if (!title || !content) {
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
    } else if (typeof targetAudience === 'string') {
      if (targetAudience === 'all') {
        roles = [...allowed];
      } else {
        const r = normalizeRole(targetAudience);
        if (r) roles = [r];
      }
    }

    const noticePayload = {
      title,
      content,
      priority,
      targetRoles: roles,
      postedBy: req.user._id
    };

    const notice = await Notice.create(noticePayload);

    return res.status(201).json({
      success: true,
      data: { notice },
      message: "Notice created successfully"
    });

  } catch (err) {
    console.error("❌ Create Notice Error:", err.message);

    if (err.name === 'ValidationError') {
      return res.status(400).json({ success: false, error_msg: 'Validation failed', details: err.message });
    }
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to create notice",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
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
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        total
      },
      message: "Notices retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get Notices Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to retrieve notices",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getComplaints = async (req, res) => {
  try {
    const { page = 1, limit = 10, status = '' } = req.query;
    
    const filter = {};
    if (status) filter.status = status;

    const complaints = await Complaint.find(filter)
      .populate('user', 'fullName email phone')
      .populate('assignedTo', 'fullName email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Complaint.countDocuments(filter);

    return res.status(200).json({
      success: true,
      data: {
        complaints,
        totalPages: Math.ceil(total / limit),
        currentPage: page,
        total
      },
      message: "Complaints retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get Complaints Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to retrieve complaints",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const resolveComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const { resolutionNotes } = req.body;

    const complaint = await Complaint.findByIdAndUpdate(
      id,
      { 
        status: 'resolved',
        resolutionNotes,
        resolvedAt: new Date(),
        resolvedBy: req.user._id,
        updatedAt: new Date()
      },
      { new: true }
    ).populate('user', 'fullName email phone');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        error_msg: "Complaint not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: { complaint },
      message: "Complaint resolved successfully"
    });

  } catch (err) {
    console.error("❌ Resolve Complaint Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to resolve complaint",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const assignComplaintToStaff = async (req, res) => {
  try {
    const { id } = req.params;
    const { staffId } = req.body;
    const staff = await User.findOne({ _id: staffId, role: 'staff' });
    if (!staff) {
      return res.status(404).json({
        success: false,
        error_msg: "Staff member not found"
      });
    }

    const complaint = await Complaint.findByIdAndUpdate(
      id,
      { 
        assignedTo: staffId,
        status: 'assigned',
        updatedAt: new Date()
      },
      { new: true }
    ).populate('user', 'fullName email phone')
     .populate('assignedTo', 'fullName email');

    if (!complaint) {
      return res.status(404).json({
        success: false,
        error_msg: "Complaint not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: { complaint },
      message: "Complaint assigned to staff successfully"
    });

  } catch (err) {
    console.error("❌ Assign Complaint Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to assign complaint",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getSystemAnalytics = async (req, res) => {
  try {

    const userStats = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);
    const policyStats = await Policy.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
    const claimStats = await Claim.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
    const monthlyRegistrations = await User.aggregate([
      {
        $match: {
          createdAt: { $gte: new Date(new Date().getFullYear(), 0, 1) }
        }
      },
      {
        $group: {
          _id: { $month: '$createdAt' },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { '_id': 1 }
      }
    ]);

    return res.status(200).json({
      success: true,
      data: {
        userStats,
        policyStats,
        claimStats,
        monthlyRegistrations
      },
      message: "System analytics retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get System Analytics Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to retrieve system analytics",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getDashboardStats = async (req, res) => {
  try {

    const PaymentReminder = (await import('../../models/PaymentReminder.js')).default;
    const PaymentTransaction = (await import('../../models/PaymentTransaction.js')).default;
    const Contract = (await import('../../models/Contract.js')).default;
    const AccidentReport = (await import('../../models/AccidentReport.js')).default;
    const totalUsers = await User.countDocuments();
    const totalPolicies = await Policy.countDocuments();
    const totalClaims = await Claim.countDocuments();
    const totalComplaints = await Complaint.countDocuments();
    const totalContracts = await Contract.countDocuments();
    const activeUsers = await User.countDocuments({ 
      $or: [
        { isActive: true },
        { status: 'active', isActive: { $ne: false } }
      ]
    });
    const activePolicies = await Policy.countDocuments({ status: 'active' });
    const activeContracts = await Contract.countDocuments({ 
      status: { $in: ['active', 'payment_completed', 'paid'] } 
    });
    const pendingComplaints = await Complaint.countDocuments({ status: 'pending' });
    const pendingPolicies = await Policy.countDocuments({ status: 'pending' });
    const pendingClaims = await Claim.countDocuments({ status: 'pending' });
    const pendingContracts = await Contract.countDocuments({ 
      status: { $in: ['pending_review', 'draft', 'premium_calculated', 'payment_pending'] } 
    });
    const [paidPaymentReminders, completedPaymentTransactions, contractRevenue] = await Promise.all([

      PaymentReminder.aggregate([
        { $match: { status: 'paid' } },
        { $group: { _id: null, totalRevenue: { $sum: '$paymentAmount' } } }
      ]),
      PaymentTransaction.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, totalRevenue: { $sum: '$amount' } } }
      ]),
      Contract.aggregate([
        { 
          $match: { 
            premiumAmount: { $exists: true, $gt: 0 },
            paymentStatus: 'paid'
          } 
        },
        { $group: { _id: null, totalRevenue: { $sum: '$premiumAmount' } } }
      ])
    ]);
    const totalRevenue = (
      (paidPaymentReminders[0]?.totalRevenue || 0) +
      (completedPaymentTransactions[0]?.totalRevenue || 0) +
      (contractRevenue[0]?.totalRevenue || 0)
    );
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const [recentClaimAccidents, recentAccidentReports] = await Promise.all([
      Claim.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
      AccidentReport.countDocuments({ createdAt: { $gte: thirtyDaysAgo } })
    ]);
    const recentAccidents = recentClaimAccidents + recentAccidentReports;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayRegistrations = await User.countDocuments({
      createdAt: { $gte: today }
    });
    const thisMonth = new Date();
    thisMonth.setDate(1);
    thisMonth.setHours(0, 0, 0, 0);
    
    const [monthlyUsers, monthlyContracts, monthlyRevenue] = await Promise.all([
      User.countDocuments({ createdAt: { $gte: thisMonth } }),
      Contract.countDocuments({ createdAt: { $gte: thisMonth } }),
      PaymentReminder.aggregate([
        { 
          $match: { 
            status: 'paid',
            updatedAt: { $gte: thisMonth }
          } 
        },
        { $group: { _id: null, monthlyRevenue: { $sum: '$paymentAmount' } } }
      ])
    ]);
    const systemHealth = Math.min(100, Math.max(0, 
      100 - (pendingComplaints * 2) - (pendingClaims * 1.5) + (activeUsers > 0 ? 10 : 0)
    ));

    return res.status(200).json({
      success: true,
      data: {

        totalUsers,
        activeUsers,
        totalPolicies,
        activePolicies,
        totalContracts,
        activeContracts,
        totalClaims,
        pendingClaims,
        totalComplaints,
        pendingComplaints,
        totalRevenue,
        monthlyRevenue: monthlyRevenue[0]?.monthlyRevenue || 0,
        recentAccidents,
        todayRegistrations,
        monthlyUsers: monthlyUsers,
        monthlyContracts: monthlyContracts,
        systemHealth: Math.round(systemHealth),
        contractsToApprove: pendingContracts
      },
      message: "Dashboard statistics retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get Dashboard Stats Error:", err.message);
    return res.status(500).json({ 
      success: false,
      error_msg: "Failed to retrieve dashboard statistics",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getRecentActivities = async (req, res) => {
  try {

    const recentUsers = await User.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select("fullName email role createdAt");

    const recentPolicies = await Policy.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select("policyNumber status createdAt");

    const recentClaims = await Claim.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select("status createdAt");

    const recentComplaints = await Complaint.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .select("status createdAt");
    const activities = [
      ...recentUsers.map((u) => ({
        type: "User Registration",
        message: `${u.fullName} registered as ${u.role}`,
        date: u.createdAt,
      })),
      ...recentPolicies.map((p) => ({
        type: "Policy",
        message: `Policy ${p.policyNumber} created (${p.status})`,
        date: p.createdAt,
      })),
      ...recentClaims.map((c) => ({
        type: "Claim",
        message: `Claim submitted (${c.status})`,
        date: c.createdAt,
      })),
      ...recentComplaints.map((c) => ({
        type: "Complaint",
        message: `Complaint logged (${c.status})`,
        date: c.createdAt,
      })),
    ];
    activities.sort((a, b) => new Date(b.date) - new Date(a.date));
    const latestActivities = activities.slice(0, 10);

    return res.status(200).json({
      success: true,
      data: latestActivities,
      message: "Recent activities retrieved successfully",
    });
  } catch (err) {
    console.error("❌ Get Recent Activities Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to retrieve recent activities",
      details:
        process.env.NODE_ENV === "development"
          ? err.message
          : "Internal server error",
    });
  }
};
export const getClaims = async (req, res) => {
  try {
    const { page = 1, limit = 10, status = '', search = '' } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { claimNumber: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    const mockClaims = [
      {
        _id: '1',
        claimNumber: 'CLM-001',
        status: 'pending',
        amount: 5000,
        description: 'Vehicle damage claim',
        createdAt: new Date(),
        customer: { fullName: 'John Doe', email: 'john@example.com' }
      },
      {
        _id: '2',
        claimNumber: 'CLM-002',
        status: 'approved',
        amount: 3000,
        description: 'Theft claim',
        createdAt: new Date(),
        customer: { fullName: 'Jane Smith', email: 'jane@example.com' }
      }
    ];

    return res.status(200).json({
      success: true,
      data: {
        claims: mockClaims,
        totalPages: 1,
        currentPage: 1,
        total: mockClaims.length
      },
      message: "Claims retrieved successfully"
    });
  } catch (err) {
    console.error("❌ Get Claims Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to retrieve claims"
    });
  }
};
export const getPayments = async (req, res) => {
  try {
    const { page = 1, limit = 10, status = '', search = '' } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { transactionId: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }
    const mockPayments = [
      {
        _id: '1',
        transactionId: 'TXN-001',
        amount: 1200,
        status: 'completed',
        type: 'premium',
        description: 'Monthly premium payment',
        createdAt: new Date(),
        customer: { fullName: 'John Doe', email: 'john@example.com' }
      },
      {
        _id: '2',
        transactionId: 'TXN-002',
        amount: 800,
        status: 'pending',
        type: 'premium',
        description: 'Annual premium payment',
        createdAt: new Date(),
        customer: { fullName: 'Jane Smith', email: 'jane@example.com' }
      }
    ];

    return res.status(200).json({
      success: true,
      data: {
        payments: mockPayments,
        totalPages: 1,
        currentPage: 1,
        total: mockPayments.length
      },
      message: "Payments retrieved successfully"
    });
  } catch (err) {
    console.error("❌ Get Payments Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to retrieve payments"
    });
  }
};
export const getPolicies = async (req, res) => {
  try {
    const { page = 1, limit = 10, status = '', search = '' } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { policyNumber: { $regex: search, $options: 'i' } },
        { type: { $regex: search, $options: 'i' } }
      ];
    }
    const mockPolicies = [
      {
        _id: '1',
        policyNumber: 'POL-001',
        type: 'Comprehensive',
        status: 'active',
        premium: 1200,
        coverage: 50000,
        createdAt: new Date(),
        customer: { fullName: 'John Doe', email: 'john@example.com' }
      },
      {
        _id: '2',
        policyNumber: 'POL-002',
        type: 'Third Party',
        status: 'pending',
        premium: 800,
        coverage: 25000,
        createdAt: new Date(),
        customer: { fullName: 'Jane Smith', email: 'jane@example.com' }
      }
    ];

    return res.status(200).json({
      success: true,
      data: {
        policies: mockPolicies,
        totalPages: 1,
        currentPage: 1,
        total: mockPolicies.length
      },
      message: "Policies retrieved successfully"
    });
  } catch (err) {
    console.error("❌ Get Policies Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to retrieve policies"
    });
  }
};
export default {

  getAllUsers,
  bulkApproveUsers,
  approveUser,
  suspendUser,
  reactivateUser,
  deleteUser,
  updateUserRole,
  getUserDetails,
  getContracts,
  approveContract,
  getAccidentReports,
  updateAccidentStatus,
  getClaims,
  getPayments,
  getPolicies,
  createNotice,
  getNotices,
  getComplaints,
  resolveComplaint,
  assignComplaintToStaff,
  getSystemAnalytics,
  getDashboardStats,
  getRecentActivities
};
export const getAccidentDetail = async (req, res) => {
  try {
    const { id } = req.params;
    let record = await AccidentReport.findById(id)
      .populate('customerId', 'fullName email phone')
      .populate('policyId', 'policyNumber title')
      .lean();

    let source = 'accidentReport';
    
    if (!record) {
      record = await Claim.findById(id)
        .populate('user', 'fullName email phone')
        .lean();
      source = 'claim';
    }

    if (!record) {
      record = await Accident.findById(id)
        .populate({ path: 'customerId', populate: { path: 'user', select: 'fullName email phone' } })
        .populate({ path: 'vehicleId', select: 'make model plateNumber' })
        .lean();
      source = 'accident';
    }

    if (!record) {
      return res.status(404).json({ success: false, error_msg: 'Accident record not found' });
    }

    const baseUrl = process.env.SERVER_BASE_URL || `http://localhost:${process.env.PORT || 5000}`;
    
    const constructFileUrl = (file) => {
      if (!file) return null;
      
      if (typeof file === 'string') {
        if (file.startsWith('http')) return file;
        if (file.startsWith('/')) return `${baseUrl}${file}`;
        return `${baseUrl}/uploads/accident-reports/${file}`;
      }
      
      if (file.url) {
        if (file.url.startsWith('http')) return file.url;
        if (file.url.startsWith('/')) return `${baseUrl}${file.url}`;
        return `${baseUrl}/${file.url}`;
      }
      
      if (file.secure_url && file.secure_url.startsWith('http')) {
        return file.secure_url;
      }
      
      if (file.path) {
        let cleanPath = file.path;
        if (cleanPath.startsWith('./')) cleanPath = cleanPath.substring(2);
        if (cleanPath.startsWith('/')) return `${baseUrl}${cleanPath}`;
        return `${baseUrl}/${cleanPath}`;
      }
      
      if (file.filename) {
        return `${baseUrl}/uploads/accident-reports/${file.filename}`;
      }
      
      return null;
    };

    const processEvidenceFiles = (evidence) => {
      const processedEvidence = { photos: [], videos: [], documents: [], audioRecordings: [] };
      
      if (evidence?.photos && Array.isArray(evidence.photos)) {
        processedEvidence.photos = evidence.photos.map(photo => ({
          ...photo,
          url: constructFileUrl(photo),
          displayName: photo.originalName || photo.filename || 'Photo',
          type: 'image'
        })).filter(photo => photo.url);
      }
      
      if (evidence?.videos && Array.isArray(evidence.videos)) {
        processedEvidence.videos = evidence.videos.map(video => ({
          ...video,
          url: constructFileUrl(video),
          displayName: video.originalName || video.filename || 'Video',
          type: 'video'
        })).filter(video => video.url);
      }
      
      if (evidence?.documents && Array.isArray(evidence.documents)) {
        processedEvidence.documents = evidence.documents.map(doc => ({
          ...doc,
          url: constructFileUrl(doc),
          displayName: doc.originalName || doc.filename || 'Document',
          type: 'document'
        })).filter(doc => doc.url);
      }
      
      if (evidence?.audioRecordings && Array.isArray(evidence.audioRecordings)) {
        processedEvidence.audioRecordings = evidence.audioRecordings.map(audio => ({
          ...audio,
          url: constructFileUrl(audio),
          displayName: audio.originalName || audio.filename || 'Audio',
          type: 'audio'
        })).filter(audio => audio.url);
      }
      
      return processedEvidence;
    };

    let photosArr = [];
    let processedEvidence = { photos: [], videos: [], documents: [], audioRecordings: [] };
    
    if (record.evidence) {
      processedEvidence = processEvidenceFiles(record.evidence);
    }
    
    if (record.photos) {
      if (Array.isArray(record.photos)) {
        photosArr = record.photos.map(constructFileUrl).filter(Boolean);
      } else if (typeof record.photos === 'object') {
        const lists = [];
        if (Array.isArray(record.photos.damagePhotos)) lists.push(...record.photos.damagePhotos);
        if (Array.isArray(record.photos.scenePhotos)) lists.push(...record.photos.scenePhotos);
        if (Array.isArray(record.photos.trafficReports)) lists.push(...record.photos.trafficReports);
        photosArr = lists.map(constructFileUrl).filter(Boolean);
      }
    }

    // Fallback: some older records stored videos inside `photos` arrays (with mimetype 'video/...').
    // If we didn't find any evidence.videos via `record.evidence`, scan legacy photo lists
    // and include video entries so the UI can display them.
    try {
      if (processedEvidence.videos.length === 0 && record.photos) {
        const legacyLists = [];
        if (Array.isArray(record.photos)) legacyLists.push(...record.photos);
        else if (typeof record.photos === 'object') {
          if (Array.isArray(record.photos.damagePhotos)) legacyLists.push(...record.photos.damagePhotos);
          if (Array.isArray(record.photos.scenePhotos)) legacyLists.push(...record.photos.scenePhotos);
          if (Array.isArray(record.photos.trafficReports)) legacyLists.push(...record.photos.trafficReports);
        }

        for (const item of legacyLists) {
          try {
            if (item && item.mimetype && item.mimetype.startsWith && item.mimetype.startsWith('video/')) {
              const url = constructFileUrl(item);
              if (!url) continue;
              processedEvidence.videos.push({
                ...item,
                url,
                displayName: item.originalName || item.filename || 'Video',
                type: 'video'
              });
            }
          } catch (e) {
            // ignore individual item errors
          }
        }

        // dedupe by url
        processedEvidence.videos = processedEvidence.videos.filter((v, i, arr) => arr.findIndex(x => x.url === v.url) === i);
      }
    } catch (e) {
      console.warn('Failed to extract legacy videos from photos', e.message);
    }

    // Extract customer information from various sources
    let customerInfo = {
      fullName: null,
      email: null,
      phone: null
    };

    // Try to get customer info from populated customerId
    if (record.customerId) {
      if (typeof record.customerId === 'object') {
        customerInfo.fullName = record.customerId.fullName || record.customerId.name;
        customerInfo.email = record.customerId.email;
        customerInfo.phone = record.customerId.phone;
      }
    }

    // Fallback to policyHolder information
    if (!customerInfo.fullName && record.policyHolder) {
      customerInfo.fullName = record.policyHolder.name;
      customerInfo.email = record.policyHolder.email;
      customerInfo.phone = record.policyHolder.phone;
    }

    // Fallback to reportedBy
    if (!customerInfo.fullName && record.reportedBy) {
      customerInfo.fullName = record.reportedBy;
    }

    // Extract vehicle information from various sources
    let vehicleInfo = {
      make: null,
      model: null,
      year: null,
      plateNumber: null,
      color: null,
      policyNumber: null
    };

    // Try insuredVehicle first
    if (record.insuredVehicle) {
      vehicleInfo.make = record.insuredVehicle.make;
      vehicleInfo.model = record.insuredVehicle.model;
      vehicleInfo.year = record.insuredVehicle.yearOfManufacture || record.insuredVehicle.year;
      vehicleInfo.plateNumber = record.insuredVehicle.registrationNumber;
      vehicleInfo.color = record.insuredVehicle.color;
      vehicleInfo.policyNumber = record.insuredVehicle.policyNumber;
    }

    // Fallback to primaryVehicle
    if (!vehicleInfo.make && record.primaryVehicle) {
      vehicleInfo.make = record.primaryVehicle.make;
      vehicleInfo.model = record.primaryVehicle.model;
      vehicleInfo.year = record.primaryVehicle.year;
      vehicleInfo.plateNumber = record.primaryVehicle.plateNumber;
      vehicleInfo.color = record.primaryVehicle.color;
      vehicleInfo.policyNumber = record.primaryVehicle.policyNumber;
    }

    // Fallback to populated vehicleId
    if (!vehicleInfo.make && record.vehicleId && typeof record.vehicleId === 'object') {
      vehicleInfo.make = record.vehicleId.make;
      vehicleInfo.model = record.vehicleId.model;
      vehicleInfo.plateNumber = record.vehicleId.plateNumber;
    }

    // Extract driver information
    let driverInfo = {
      name: null,
      age: null,
      phone: null,
      licenseNumber: null,
      licenseType: null,
      experience: null,
      relationship: null
    };

    if (record.driverDetails) {
      driverInfo.name = record.driverDetails.name;
      driverInfo.age = record.driverDetails.age;
      driverInfo.phone = record.driverDetails.phone;
      driverInfo.licenseNumber = record.driverDetails.licenseNumber;
      driverInfo.licenseType = record.driverDetails.licenseType;
      driverInfo.experience = record.driverDetails.drivingExperience;
      driverInfo.relationship = record.driverDetails.relationship;
    }

    // Fallback to primaryVehicle driver info
    if (!driverInfo.name && record.primaryVehicle) {
      driverInfo.name = record.primaryVehicle.driverName;
      driverInfo.phone = record.primaryVehicle.driverPhone;
      driverInfo.licenseNumber = record.primaryVehicle.driverLicense;
    }

    const normalized = {
      // keep original raw record fields available
      ...record,
      _id: record._id,
      source,

      // canonical date/time/report identifiers
      reportNumber: record.reportNumber || null,
      reportDate: record.reportDate || null,
      reportTime: record.reportTime || record.incidentTime || null,
      accidentDate: record.incidentDate || record.accidentDate || record.reportDate || record.submittedAt || null,
      incidentTime: record.incidentTime || null,

      // location / description
      location: typeof record.location === 'string' ? record.location : (record.location?.address || ''),
      locationText: typeof record.location === 'string' ? record.location : (record.location?.address || ''),
      description: record.accidentDetails?.howDidAccidentHappen || record.incident?.description || record.description || record.details || '',

      // status and workflow
      status: record.status || 'Reported',
      severity: record.damage?.severity || record.severity || null,
      workflow: record.workflow || {},

      // Normalized customer information for frontend
      customerFullName: customerInfo.fullName,
      customerName: customerInfo.fullName,
      customerEmail: customerInfo.email,
      customerPhone: customerInfo.phone,
      policyHolderName: customerInfo.fullName,
      policyHolderEmail: customerInfo.email,
      policyHolderPhone: customerInfo.phone,
      policyHolderAge: record.policyHolder?.age || null,
      policyHolderSex: record.policyHolder?.sex || null,
      policyHolderAddress: record.policyHolder?.address || null,
      policyHolderOccupation: record.policyHolder?.occupation || null,

      // Normalized vehicle information for frontend
      vehicleMake: vehicleInfo.make,
      vehicleModel: vehicleInfo.model,
      vehicleYear: vehicleInfo.year,
      vehicleColor: vehicleInfo.color,
      plateNumber: vehicleInfo.plateNumber,
      vehiclePlate: vehicleInfo.plateNumber,
      policyNumber: vehicleInfo.policyNumber,
      engineNumber: record.insuredVehicle?.engineNumber || null,
      chassisNumber: record.insuredVehicle?.chassisNumber || null,
      vehicleValue: record.insuredVehicle?.vehicleValue || null,
      vehicleType: record.insuredVehicle?.bodyType || null,
      vehicleBodyType: record.insuredVehicle?.bodyType || null,
      vehicleEngineCapacity: record.insuredVehicle?.engineCapacity || null,
      vehicleHorsePower: record.insuredVehicle?.horsePower || null,
      vehicleFuelType: record.insuredVehicle?.fuelType || null,
      vehicleSeatingCapacity: record.insuredVehicle?.seatingCapacity || null,
      vehicleSumInsured: record.insuredVehicle?.sumInsured || null,
      vehicleOwnerName: record.primaryVehicle?.ownerName || null,
      vehicleOwnerPhone: record.primaryVehicle?.ownerPhone || null,
      vehicleVin: record.primaryVehicle?.vin || null,

      // Normalized driver information for frontend
      driverName: driverInfo.name,
      driverAge: driverInfo.age,
      driverSex: record.driverDetails?.sex || null,
      driverPhone: driverInfo.phone,
      driverLicenseNumber: driverInfo.licenseNumber,
      driverLicenseType: driverInfo.licenseType,
      driverExperience: driverInfo.experience,
      driverRelationship: driverInfo.relationship,
      driverAddress: record.driverDetails?.address || null,
      driverOccupation: record.driverDetails?.occupation || null,
      driverLicenseGrade: record.driverDetails?.grade || null,
      driverLicenseIssueDate: record.driverDetails?.licenseIssueDate || null,
      driverLicenseExpiryDate: record.driverDetails?.licenseExpiryDate || null,

      // Accident details for frontend
      date: record.incidentDate || record.accidentDate || record.reportDate || record.submittedAt || null,
      time: record.incidentTime || record.reportTime || null,
      accidentSpeed: record.accidentDetails?.vehicleSpeed || record.accidentDetails?.whatWasTheSpeedOfVehicle || null,
      wasAtFault: record.accidentDetails?.wasYouAtFault || null,
      wereYouAlone: record.accidentDetails?.wereYouAlone || null,
      numberOfPassengers: record.accidentDetails?.howManyPassengers || null,
      wasThereInjury: record.accidentDetails?.wasThereAnyInjury || null,
      injuryNature: record.accidentDetails?.natureOfInjury || null,
      wasVehicleDamaged: record.accidentDetails?.wasVehicleDamaged || null,
      damageExtent: record.accidentDetails?.extentOfDamage || null,
      thirdPartyInvolved: record.accidentDetails?.wasOtherVehicleInvolved || record.accidentDetails?.otherVehicleInvolved || null,
      thirdPartyVehiclePlate: record.accidentDetails?.otherVehicleDetails?.registrationNumber || record.accidentDetails?.otherVehicleDetails?.plateNumber || null,
      thirdPartyVehicleMake: record.accidentDetails?.otherVehicleDetails?.make || null,
      thirdPartyVehicleModel: record.accidentDetails?.otherVehicleDetails?.model || null,
      thirdPartyDriverName: record.accidentDetails?.otherVehicleDetails?.driverName || null,
      thirdPartyInsuranceCompany: record.accidentDetails?.otherVehicleDetails?.insuranceCompany || null,
      thirdPartyPolicyNumber: record.accidentDetails?.otherVehicleDetails?.policyNumber || null,
      policeInformed: record.accidentDetails?.wasPoliceInformed || null,
      policeStationName: record.accidentDetails?.policeStationName || null,
      policeReportNumber: record.accidentDetails?.policeReportNumber || null,
      additionalInfo: record.accidentDetails?.anyOtherRelevantInformation || null,

      // Weather and environmental conditions
      weatherCondition: record.weather?.condition || record.accidentDetails?.weatherConditions || null,
      weatherTemperature: record.weather?.temperature || null,
      weatherVisibility: record.weather?.visibility || null,
      weatherRoadSurface: record.weather?.roadSurface || record.accidentDetails?.roadConditions || null,
      weatherLighting: record.weather?.lighting || null,
      locationRoadType: record.location?.roadType || null,
      locationIntersection: record.location?.intersection || null,
      locationTrafficSignals: record.location?.trafficSignals || record.accidentDetails?.trafficSignals || null,
      locationNearestLandmark: record.location?.nearestLandmark || null,

      // Damage assessment
      damageSeverity: record.damage?.severity || null,
      damageDescription: record.damage?.description || null,
      damageEstimatedCost: record.damage?.estimatedCost || null,
      damageTowingRequired: record.damage?.towingRequired || null,
      damageDriveable: record.damage?.driveable || null,
      damageAirbagDeployment: record.damage?.airbagDeployment || null,
      damageStructuralDamage: record.damage?.structuralDamage || null,
      damageAreas: record.damage?.damageAreas || null,

      // related entities
      customer: record.userId || record.customerId || null,
      policyId: record.policyId || null,
      vehicle: record.vehicleId || record.policyId || null,

      // detailed sections from AccidentReport schema
      policyHolder: record.policyHolder || null,
      insuredVehicle: record.insuredVehicle || null,
      primaryVehicle: record.primaryVehicle || null,
      driverDetails: record.driverDetails || null,
      damage: record.damage || null,
      accidentDetails: record.accidentDetails || record.incident || null,
      incident: record.incident || null,
      thirdParties: record.thirdParties || null,
      injuries: record.injuries || null,
      police: record.police || null,
      witnesses: record.witnesses || null,
      assessment: record.assessment || null,
      communications: record.communications || null,
      financial: record.financial || null,
      signatures: record.signatures || null,

      // media
      photos: photosArr,
      evidence: processedEvidence
    };

    console.log(`✅ Accident detail processed: ${normalized._id}, Evidence files: ${processedEvidence.photos.length} photos, ${processedEvidence.videos.length} videos`);

    return res.status(200).json({ success: true, data: { accident: normalized } });
  } catch (err) {
    console.error('❌ Get Accident Detail Error:', err.message);
    return res.status(500).json({ 
      success: false, 
      error_msg: 'Failed to retrieve accident detail', 
      details: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error' 
    });
  }
};
export const replyToComplaint = async (req, res) => {
  try {
    const { id } = req.params;
    const { message, internal = false } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ success: false, error_msg: 'Reply message is required' });
    }

    const responseObj = {
      user: req.user._id,
      message: message.trim(),
      internalNote: !!internal,
      timestamp: new Date()
    };

    const complaint = await Complaint.findByIdAndUpdate(
      id,
      { $push: { responses: responseObj }, status: internal ? 'In Progress' : 'Awaiting Customer Response', updatedAt: new Date() },
      { new: true }
    ).populate('user', 'fullName email').populate('assignedTo', 'fullName email');

    if (!complaint) {
      return res.status(404).json({ success: false, error_msg: 'Complaint not found' });
    }

    return res.status(200).json({ success: true, data: { complaint }, message: 'Reply added to complaint' });
  } catch (err) {
    console.error('❌ Reply to Complaint Error:', err.message || err);
    return res.status(500).json({ success: false, error_msg: 'Failed to add reply', details: process.env.NODE_ENV === 'development' ? err.message : undefined });
  }
};