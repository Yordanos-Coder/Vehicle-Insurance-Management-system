import User from "../../models/user.js";
import Contract from "../../models/Contract.js";
import Notice from "../../models/Notice.js";
import Accident from "../../models/Accident.js";
import Complaint from "../../models/Complaint.js";
import Claim from "../../models/claim.js";
import Policy from "../../models/policy.js";
import Payment from "../../models/Payment.js";
import { getUserById } from "../../services/user.services.js";
import { getFileUrl, deleteFiles } from "../../middleware/uploadMiddleware.js";
import pathModule from 'path';
export const getOwnProfile = async (req, res) => {
  try {
    const user = await getUserById(req.user._id);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        error_msg: "User not found"
      });
    }

    const userProfile = {
      _id: user._id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      plateNumber: user.plateNumber,
      vehicleType: user.vehicleType,
      vehicleModel: user.vehicleModel,
      manufactureYear: user.manufactureYear,
      insuranceType: user.insuranceType,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    };

    return res.status(200).json({
      success: true,
      data: {
        user: userProfile
      },
      message: "Profile retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get Profile Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to retrieve profile",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const updateOwnProfile = async (req, res) => {
  try {
    const { fullName, phone, vehicleType, vehicleModel } = req.body;
    
    const user = await getUserById(req.user._id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error_msg: "User not found"
      });
    }
    const updateData = {};
    if (fullName) updateData.fullName = fullName.trim();
    if (phone) updateData.phone = phone.trim();
    if (vehicleType) updateData.vehicleType = vehicleType.trim();
    if (vehicleModel) updateData.vehicleModel = vehicleModel.trim();
    
    updateData.updatedAt = new Date();

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    const userResponse = {
      _id: updatedUser._id,
      fullName: updatedUser.fullName,
      email: updatedUser.email,
      phone: updatedUser.phone,
      plateNumber: updatedUser.plateNumber,
      vehicleType: updatedUser.vehicleType,
      vehicleModel: updatedUser.vehicleModel,
      manufactureYear: updatedUser.manufactureYear,
      insuranceType: updatedUser.insuranceType,
      role: updatedUser.role,
      isActive: updatedUser.isActive,
      createdAt: updatedUser.createdAt,
      updatedAt: updatedUser.updatedAt,
    };

    return res.status(200).json({
      success: true,
      data: {
        user: userResponse,
      },
      message: "Profile updated successfully",
    });

  } catch (err) {
    console.error("❌ Update Profile Error:", err.message);
    
    if (err.name === 'ValidationError') {
      return res.status(400).json({ 
        error_msg: "Validation failed",
        details: err.message 
      });
    }

    return res.status(500).json({ 
      error_msg: "Failed to update profile",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const viewApprovalStatus = async (req, res) => {
  try {
    const customerId = req.user._id;
    
    const contracts = await Contract.find({ customerId })
      .select('status policyNumber insuranceType premium startDate endDate createdAt updatedAt')
      .sort({ createdAt: -1 });

    const approvalStatus = contracts.map(contract => ({
      contractId: contract._id,
      policyNumber: contract.policyNumber,
      insuranceType: contract.insuranceType,
      premium: contract.premium,
      status: contract.status,
      startDate: contract.startDate,
      endDate: contract.endDate,
      appliedDate: contract.createdAt,
      lastUpdated: contract.updatedAt
    }));
    const stats = {
      total: contracts.length,
      approved: contracts.filter(c => c.status === 'approved').length,
      pending: contracts.filter(c => c.status === 'pending').length,
      rejected: contracts.filter(c => c.status === 'rejected').length,
      active: contracts.filter(c => c.status === 'active').length
    };

    return res.status(200).json({
      success: true,
      data: {
        contracts: approvalStatus,
        stats
      },
      message: "Approval status retrieved successfully"
    });

  } catch (err) {
    console.error("❌ View Approval Status Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to retrieve approval status",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getContractDetails = async (req, res) => {
  try {
    const { id } = req.params;
    
    const contract = await Contract.findOne({
      _id: id,
      customerId: req.user._id
    });

    if (!contract) {
      return res.status(404).json({
        success: false,
        error_msg: "Contract not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        contract
      },
      message: "Contract details retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get Contract Details Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to retrieve contract details",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const viewNotices = async (req, res) => {
  try {
    const { page = 1, limit = 10, type, priority } = req.query;
    
    let filter = { 
      $or: [
        { targetRoles: { $in: ['customer'] } },
        { customerId: req.user._id }
      ]
    };
    if (type) filter.type = type;
    if (priority) filter.priority = priority;

    const notices = await Notice.find(filter)
      .select('title content type priority readBy createdAt updatedAt')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);
    const noticesNormalized = notices.map(n => {
      const obj = n.toObject ? n.toObject() : { ...n };
      obj.message = obj.content;
      return obj;
    });
    await Notice.updateMany(
      { 
        _id: { $in: notices.map(n => n._id) },
        readBy: { $ne: req.user._id }
      },
      { $push: { readBy: req.user._id } }
    );

    const total = await Notice.countDocuments(filter);

    return res.status(200).json({
      success: true,
      data: {
        notices: noticesNormalized,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalNotices: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      },
      message: "Notices retrieved successfully"
    });

  } catch (err) {
    console.error("❌ View Notices Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to retrieve notices",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getNoticeDetails = async (req, res) => {
  try {
    const { id } = req.params;
    
    const notice = await Notice.findOne({
      _id: id,
      $or: [
        { targetRoles: { $in: ['customer'] } },
        { customerId: req.user._id }
      ]
    });

    if (!notice) {
      return res.status(404).json({
        success: false,
        error_msg: "Notice not found"
      });
    }
    if (!notice.readBy.includes(req.user._id)) {
      notice.readBy.push(req.user._id);
      await notice.save();
    }
    const noticeObj = notice.toObject ? notice.toObject() : { ...notice };
    noticeObj.message = noticeObj.content;

    return res.status(200).json({
      success: true,
      data: {
        notice: noticeObj
      },
      message: "Notice details retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get Notice Details Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to retrieve notice details",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const submitAccidentReport = async (req, res) => {
  try {

    if (Array.isArray(req.files)) {
      const byField = {};
      for (const f of req.files) {
        if (!byField[f.fieldname]) byField[f.fieldname] = [];
        byField[f.fieldname].push(f);
      }
      req.files = byField;
    }

    const {
      accidentDate,
      location,
      description,
      damageDescription,
      otherPartyInfo,
      witnesses,
      estimatedDamageCost
    } = req.body;
    if (!accidentDate || !location || !description) {

      if (req.files) {
        const allFiles = [
          ...(req.files.damagePhotos || []),
          ...(req.files.scenePhotos || []),
          ...(req.files.trafficReports || [])
        ].map(file => file.filename);
        deleteFiles(allFiles);
      }
      
      return res.status(400).json({
        success: false,
        error_msg: "Accident date, location, and description are required"
      });
    }

    const customer = await getUserById(req.user._id);
    if (!customer) {

      if (req.files) {
        const allFiles = [
          ...(req.files.damagePhotos || []),
          ...(req.files.scenePhotos || []),
          ...(req.files.trafficReports || [])
        ].map(file => file.filename);
        deleteFiles(allFiles);
      }
      
      return res.status(404).json({
        success: false,
        error_msg: "Customer not found"
      });
    }
    const damagePhotos = (req.files.damagePhotos || []).map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      path: file.path,
      size: file.size,
      mimetype: file.mimetype,
      url: getFileUrl(file.filename)
    }));

    const scenePhotos = (req.files.scenePhotos || []).map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      path: file.path,
      size: file.size,
      mimetype: file.mimetype,
      url: getFileUrl(file.filename)
    }));

    const trafficReports = (req.files.trafficReports || []).map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      path: file.path,
      size: file.size,
      mimetype: file.mimetype,
      url: getFileUrl(file.filename)
    }));

    const accidentReport = await Accident.create({
      customerId: req.user._id,
      customerName: customer.fullName,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      vehiclePlate: customer.plateNumber,
      vehicleModel: `${customer.vehicleType} ${customer.vehicleModel}`,
      accidentDate: new Date(accidentDate),
      location: location.trim(),
      description: description.trim(),
      damageDescription: damageDescription?.trim(),
      otherPartyInfo: otherPartyInfo ? JSON.parse(otherPartyInfo) : {},
      witnesses: witnesses ? JSON.parse(witnesses) : [],
      estimatedDamageCost: estimatedDamageCost || 0,
      photos: {
        damagePhotos,
        scenePhotos,
        trafficReports
      },
      status: 'pending',
      createdBy: req.user._id,
      reportDate: new Date()
    });

    // Try to create a corresponding Claim so the report appears in customer's Claims list
    let createdClaim = null;
    try {
      // Prefer policyId from an active Contract
      let policyId = null;
      try {
        const contract = await Contract.findOne({ customerId: req.user._id, status: 'active', policyId: { $exists: true } }).sort({ createdAt: -1 }).lean();
        if (contract && contract.policyId) policyId = contract.policyId;
      } catch (e) {
        // ignore
      }

      // Fallback: find an active Policy for the user
      if (!policyId) {
        const policy = await Policy.findOne({ customer: req.user._id, status: 'active' }).lean();
        if (policy && policy._id) policyId = policy._id;
      }

      if (policyId) {
        const claimDocs = [];
        const pushPhotoDocs = (arr) => {
          (arr || []).forEach(p => {
            if (p && (p.url || p.path || p.filename)) {
              claimDocs.push({ type: 'photos', filename: p.filename || '', originalName: p.originalName || '', url: p.url || p.path || '' });
            }
          });
        };
        pushPhotoDocs(damagePhotos);
        pushPhotoDocs(scenePhotos);
        pushPhotoDocs(trafficReports);

        // Map accident report fields into the claim so they match closely
        const mappedWitnesses = (accidentReport.witnesses || []).map(w => ({
          name: w.name || w.fullName || '',
          phone: w.phone || w.contact || '',
          email: w.email || '' ,
          statement: w.statement || ''
        }));

        createdClaim = await Claim.create({
          customerId: req.user._id,
          policyId,
          type: 'accident',
          status: 'submitted',
          incidentDate: accidentReport.accidentDate,
          reportedDate: accidentReport.reportDate || new Date(),
          location: {
            address: accidentReport.location || '',
            // keep raw location object if available
            ...(typeof accidentReport.location === 'object' ? accidentReport.location : {})
          },
          description: accidentReport.description || accidentReport.damageDescription || '',
          estimatedAmount: accidentReport.estimatedDamageCost || 0,
          thirdPartyInfo: accidentReport.otherPartyInfo || accidentReport.thirdPartyInfo || {},
          witnesses: mappedWitnesses,
          documents: claimDocs,
          // attach a timeline entry referencing the originating accident report
          timeline: [
            {
              event: 'Claim created from Accident Report',
              date: new Date(),
              details: `AccidentReport:${accidentReport._id}`
            }
          ]
        });
      }
    } catch (e) {
      console.warn('Failed to create linked Claim for accident report', e && e.message);
    }

    // If a claim was created, fetch lean version for response
    let claimResponse = null;
    try {
      if (createdClaim) {
        claimResponse = await Claim.findById(createdClaim._id).lean();
      }
    } catch (e) {
      // ignore fetch errors, we'll just omit claim in response
    }

    return res.status(201).json({
      success: true,
      data: {
        accidentReport: {
          _id: accidentReport._id,
          accidentDate: accidentReport.accidentDate,
          location: accidentReport.location,
          status: accidentReport.status,
          reportDate: accidentReport.reportDate,
          photos: {
            damagePhotos: accidentReport.photos.damagePhotos.map(photo => ({
              filename: photo.filename,
              url: photo.url,
              originalName: photo.originalName
            })),
            scenePhotos: accidentReport.photos.scenePhotos.map(photo => ({
              filename: photo.filename,
              url: photo.url,
              originalName: photo.originalName
            })),
            trafficReports: (accidentReport.photos.trafficReports || []).map(photo => ({
              filename: photo.filename,
              url: photo.url,
              originalName: photo.originalName
            }))
          }
        },
        claim: claimResponse
      },
      message: "Accident report submitted successfully with photos. Our team will review it shortly."
    });

  } catch (err) {

    console.error("❌ Submit Accident Report Error:", err.message);
    if (err.stack) console.error(err.stack);
    if (req.files) {
      const allFiles = [
        ...(req.files.damagePhotos || []),
        ...(req.files.scenePhotos || []),
        ...(req.files.trafficReports || [])
      ].map(file => file.filename);
      deleteFiles(allFiles);
    }
    
    return res.status(500).json({
      success: false,
      error_msg: "Failed to submit accident report",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getAccidentReports = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    
    const filter = { customerId: req.user._id };
    if (status) filter.status = status;

    const accidents = await Accident.find(filter)
      .select('accidentDate location description status reportDate photos.damagePhotos photos.scenePhotos photos.trafficReports')
      .sort({ reportDate: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Accident.countDocuments(filter);

    return res.status(200).json({
      success: true,
      data: {
        accidents,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalAccidents: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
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
export const getAccidentReportDetails = async (req, res) => {
  try {
    const { id } = req.params;
    
    const accident = await Accident.findOne({
      _id: id,
      customerId: req.user._id
    });

    if (!accident) {
      return res.status(404).json({
        success: false,
        error_msg: "Accident report not found"
      });
    }
    let photosArr = [];
    try {
      if (accident.photos) {
        const resolvePhoto = (p) => {
          if (!p) return null;
          if (typeof p === 'string') {
            if (p.startsWith('http')) return p;
            return getFileUrl(pathModule.basename(String(p)));
          }
          if (p.url && p.url.startsWith('http')) return p.url;
          if (p.secure_url && p.secure_url.startsWith('http')) return p.secure_url;
          if (p.path) return getFileUrl(pathModule.basename(String(p.path)));
          if (p.filename) return getFileUrl(p.filename);
          return null;
        };

        if (Array.isArray(accident.photos)) {
          photosArr = accident.photos.map(resolvePhoto).filter(Boolean);
        } else if (typeof accident.photos === 'object') {
          const lists = [];
          if (Array.isArray(accident.photos.damagePhotos)) lists.push(...accident.photos.damagePhotos);
          if (Array.isArray(accident.photos.scenePhotos)) lists.push(...accident.photos.scenePhotos);
          if (Array.isArray(accident.photos.trafficReports)) lists.push(...accident.photos.trafficReports);
          photosArr = lists.map(resolvePhoto).filter(Boolean);
        }
      }
    } catch (e) {
      if (process.env.NODE_ENV === 'development') console.debug('Photos normalization error (customer)', e);
      photosArr = [];
    }

    return res.status(200).json({
      success: true,
      data: {
        accidentReport: { ...accident.toObject(), photos: photosArr }
      },
      message: "Accident report retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get Accident Report Details Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to retrieve accident report",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const updateAccidentReport = async (req, res) => {
  try {
    const { id } = req.params;
    const { description, damageDescription, estimatedDamageCost } = req.body;

    const accident = await Accident.findOne({
      _id: id,
      customerId: req.user._id,
      status: 'pending'
    });

    if (!accident) {
      return res.status(404).json({
        success: false,
        error_msg: "Accident report not found or cannot be updated"
      });
    }
    if (description) accident.description = description.trim();
    if (damageDescription) accident.damageDescription = damageDescription.trim();
    if (estimatedDamageCost) accident.estimatedDamageCost = estimatedDamageCost;
    
    accident.updatedAt = new Date();
    await accident.save();

    return res.status(200).json({
      success: true,
      data: {
        accidentReport: {
          _id: accident._id,
          description: accident.description,
          damageDescription: accident.damageDescription,
          estimatedDamageCost: accident.estimatedDamageCost,
          status: accident.status,
          updatedAt: accident.updatedAt
        }
      },
      message: "Accident report updated successfully"
    });

  } catch (err) {
    console.error("❌ Update Accident Report Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to update accident report",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const sendComplaint = async (req, res) => {
  try {

    const { title, description } = req.body;
    const complaintType = req.body.category || req.body.complaintType || null;
    let priority = req.body.priority || 'Medium';
    priority = (typeof priority === 'string' && priority.length)
      ? priority.charAt(0).toUpperCase() + priority.slice(1).toLowerCase()
      : 'Medium';
    if (!title || !description || !complaintType) {
      return res.status(400).json({
        success: false,
        error_msg: "Title, description, and complaint type are required"
      });
    }

    const customer = await getUserById(req.user._id);
    if (!customer) {
      return res.status(404).json({
        success: false,
        error_msg: "Customer not found"
      });
    }
    let vehicleDetails = {};
    let incidentDetails = {};
    try {
      if (req.body.vehicleDetails) vehicleDetails = JSON.parse(req.body.vehicleDetails);
    } catch (e) { vehicleDetails = {}; }
    try {
      if (req.body.incidentDetails) incidentDetails = JSON.parse(req.body.incidentDetails);
    } catch (e) { incidentDetails = {}; }
    let attachments = [];
    if (Array.isArray(req.files) && req.files.length) {
      attachments = req.files
        .filter(f => f.fieldname === 'attachments')
        .map(f => ({ filename: f.filename, url: f.path || f.url || getFileUrl(f.filename), uploadedAt: new Date() }));
    } else if (req.files && req.files.attachments) {
      attachments = req.files.attachments.map(f => ({ filename: f.filename, url: f.path || f.url || getFileUrl(f.filename), uploadedAt: new Date() }));
    }

    const complaint = await Complaint.create({
      user: req.user._id,
      policyNumber: req.body.policyNumber || null,
      complaintType: complaintType ? complaintType.trim() : 'Other',
      title: title.trim(),
      description: description.trim(),
      incidentDetails,
      priority,
      status: 'pending',
      attachments
    });

    return res.status(201).json({
      success: true,
      data: {
        complaint: {
          _id: complaint._id,
          title: complaint.title,
          complaintType: complaint.complaintType,
          status: complaint.status,
          priority: complaint.priority,
          createdAt: complaint.createdAt
        }
      },
      message: "Complaint submitted successfully. We will address it soon."
    });

  } catch (err) {
    console.error("❌ Send Complaint Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to submit complaint",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const viewCustomerComplaints = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, category, complaintType, priority } = req.query;
    const filter = { user: req.user._id };
    if (status) {

      filter.status = { $regex: new RegExp(`^${status}$`, 'i') };
    }
    const typeFilter = category || complaintType;
    if (typeFilter) {
      filter.complaintType = { $regex: new RegExp(`^${typeFilter}$`, 'i') };
    }
    if (priority) {
      const p = priority.charAt(0).toUpperCase() + priority.slice(1).toLowerCase();
      filter.priority = p;
    }

    const complaints = await Complaint.find(filter)
      .select('title description complaintType priority status responses adminNotes createdAt updatedAt')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Complaint.countDocuments(filter);
    const stats = {
      total: total,
      pending: await Complaint.countDocuments({ ...filter, status: 'pending' }),
      in_progress: await Complaint.countDocuments({ ...filter, status: 'in-progress' }),
      resolved: await Complaint.countDocuments({ ...filter, status: 'resolved' })
    };

    return res.status(200).json({
      success: true,
      data: {
        complaints,
        stats,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalComplaints: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      },
      message: "Complaints retrieved successfully"
    });

  } catch (err) {
    console.error("❌ View Complaints Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to retrieve complaints",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getComplaintDetails = async (req, res) => {
  try {
    const { id } = req.params;
    
    const complaint = await Complaint.findOne({
      _id: id,
      customerId: req.user._id
    });

    if (!complaint) {
      return res.status(404).json({
        success: false,
        error_msg: "Complaint not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        complaint
      },
      message: "Complaint details retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get Complaint Details Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to retrieve complaint details",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const initiatePayment = async (req, res) => {
  try {
    const { 
      contractId, 
      amount, 
      paymentMethod = 'card',
      description 
    } = req.body;
    if (!contractId || !amount) {
      return res.status(400).json({
        success: false,
        error_msg: "Contract ID and amount are required"
      });
    }
    const contract = await Contract.findOne({
      _id: contractId,
      customerId: req.user._id
    });

    if (!contract) {
      return res.status(404).json({
        success: false,
        error_msg: "Contract not found or access denied"
      });
    }
    if (!['active', 'approved'].includes(contract.status)) {
      return res.status(400).json({
        success: false,
        error_msg: "Cannot make payment for this contract status"
      });
    }
    const payment = await Payment.create({
      customerId: req.user._id,
      contractId: contractId,
      amount: parseFloat(amount),
      paymentMethod: paymentMethod.toLowerCase(),
      description: description || `Payment for contract ${contract.policyNumber}`,
      status: 'pending',
      initiatedAt: new Date()
    });
    const paymentReference = `PAY-${payment._id.toString().slice(-8).toUpperCase()}`;

    const paymentResponse = {
      paymentId: payment._id,
      paymentReference,
      amount: payment.amount,
      paymentMethod: payment.paymentMethod,
      status: payment.status,
      description: payment.description,
      contractDetails: {
        policyNumber: contract.policyNumber,
        insuranceType: contract.insuranceType
      },
      nextSteps: "Proceed with payment confirmation"
    };

    return res.status(201).json({
      success: true,
      data: {
        payment: paymentResponse
      },
      message: "Payment initiated successfully"
    });

  } catch (err) {
    console.error("❌ Initiate Payment Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to initiate payment",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const confirmPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { transactionId, paymentGateway, paymentDetails } = req.body;
    const payment = await Payment.findOne({
      _id: id,
      customerId: req.user._id
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        error_msg: "Payment not found or access denied"
      });
    }

    if (payment.status === 'completed') {
      return res.status(400).json({
        success: false,
        error_msg: "Payment already completed"
      });
    }
    payment.status = 'completed';
    payment.transactionId = transactionId;
    payment.paymentGateway = paymentGateway;
    payment.paymentDetails = paymentDetails;
    payment.completedAt = new Date();
    await payment.save();
    await Contract.findByIdAndUpdate(payment.contractId, {
      $set: { 
        lastPaymentDate: new Date(),
        lastPaymentAmount: payment.amount
      }
    });

    const confirmedPayment = {
      paymentId: payment._id,
      amount: payment.amount,
      status: payment.status,
      transactionId: payment.transactionId,
      paymentMethod: payment.paymentMethod,
      completedAt: payment.completedAt,
      receiptNumber: `REC-${payment._id.toString().slice(-8).toUpperCase()}`
    };

    return res.status(200).json({
      success: true,
      data: {
        payment: confirmedPayment
      },
      message: "Payment confirmed successfully"
    });

  } catch (err) {
    console.error("❌ Confirm Payment Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to confirm payment",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getPaymentHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, paymentMethod } = req.query;
    
    const filter = { customerId: req.user._id };
    if (status) filter.status = status;
    if (paymentMethod) filter.paymentMethod = paymentMethod;

    const payments = await Payment.find(filter)
      .populate('contractId', 'policyNumber insuranceType')
      .select('amount paymentMethod status description initiatedAt completedAt transactionId')
      .sort({ initiatedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Payment.countDocuments(filter);
    const stats = {
      total: total,
      completed: await Payment.countDocuments({ ...filter, status: 'completed' }),
      pending: await Payment.countDocuments({ ...filter, status: 'pending' }),
      failed: await Payment.countDocuments({ ...filter, status: 'failed' }),
      totalAmount: await Payment.aggregate([
        { $match: { ...filter, status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]).then(result => result[0]?.total || 0)
    };

    return res.status(200).json({
      success: true,
      data: {
        payments,
        stats,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalPayments: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        }
      },
      message: "Payment history retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get Payment History Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to retrieve payment history",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getPaymentDetails = async (req, res) => {
  try {
    const { id } = req.params;
    
    const payment = await Payment.findOne({
      _id: id,
      customerId: req.user._id
    }).populate('contractId', 'policyNumber insuranceType premium startDate endDate');

    if (!payment) {
      return res.status(404).json({
        success: false,
        error_msg: "Payment not found"
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        payment
      },
      message: "Payment details retrieved successfully"
    });

  } catch (err) {
    console.error("❌ Get Payment Details Error:", err.message);
    return res.status(500).json({
      success: false,
      error_msg: "Failed to retrieve payment details",
      details: process.env.NODE_ENV === 'development' ? err.message : "Internal server error"
    });
  }
};
export const getDashboardStats = async (req, res) => {
  try {
    const customerId = req.user._id;

    const [
      totalContracts,
      activeContracts,
      pendingPayments,
      totalComplaints,
      openComplaints,
      accidentReports,
      unreadNotices
    ] = await Promise.all([
      Contract.countDocuments({ customerId }),
      Contract.countDocuments({ customerId, status: 'active' }),
      Payment.countDocuments({ customerId, status: 'pending' }),
      Complaint.countDocuments({ customerId }),
      Complaint.countDocuments({ customerId, status: 'open' }),
      Accident.countDocuments({ customerId }),
      Notice.countDocuments({
        $or: [
            { targetRoles: { $in: ['customer'] } },
            { customerId: customerId }
          ],
        readBy: { $ne: customerId }
      })
    ]);

    const stats = {
      contracts: {
        total: totalContracts,
        active: activeContracts
      },
      payments: {
        pending: pendingPayments
      },
      complaints: {
        total: totalComplaints,
        open: openComplaints
      },
      accidents: {
        total: accidentReports
      },
      notices: {
        unread: unreadNotices
      }
    };

    return res.status(200).json({
      success: true,
      data: {
        stats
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
export const applyContract = async (req, res) => {
  try {
    const { policyId, policyType, startDate, endDate, additionalInfo } = req.body;
    let vehicle = {};
    if (req.body.vehicle) {
      try {
        vehicle = typeof req.body.vehicle === 'string' ? JSON.parse(req.body.vehicle) : req.body.vehicle;
      } catch (e) {

        vehicle = { plateNumber: String(req.body.vehicle || '') };
      }
    }

    if (!vehicle || (!vehicle.plateNumber && !vehicle.make && !vehicle.model) || !policyType && !policyId) {
      return res.status(400).json({ success: false, error_msg: 'Vehicle details and policy selection are required' });
    }
    const carPhotos = (req.files && req.files.carPhotos) ? req.files.carPhotos.map(f => ({
      filename: f.filename,
      originalName: f.originalname || f.originalName || '',
      mimetype: f.mimetype,
      size: f.size,
      url: f.url || f.path || getFileUrl(f.filename)
    })) : [];

    const purchaseLevies = (req.files && req.files.purchaseLevies) ? req.files.purchaseLevies.map(f => ({
      filename: f.filename,
      originalName: f.originalname || f.originalName || '',
      mimetype: f.mimetype,
      size: f.size,
      url: f.url || f.path || getFileUrl(f.filename)
    })) : [];

    const contract = await Contract.create({
      customerId: req.user._id,
      vehicle: {
        make: vehicle.make || '',
        model: vehicle.model || '',
        plateNumber: vehicle.plateNumber || ''
      },
      policyType: policyType || (req.body.policyTitle || ''),
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      additionalInfo: additionalInfo || null,
      carPhotos,
      purchaseLevies,
      status: 'Pending Review'
    });

    return res.status(201).json({ success: true, data: { contract }, message: 'Contract application submitted' });
  } catch (err) {
    console.error('❌ Apply Contract Error:', err.message);
    return res.status(500).json({ success: false, error_msg: 'Failed to submit contract', details: process.env.NODE_ENV === 'development' ? err.message : undefined });
  }
};

export default {
  getOwnProfile,
  updateOwnProfile,
  viewApprovalStatus,
  applyContract,
  getContractDetails,
  viewNotices,
  getNoticeDetails,
  submitAccidentReport,
  getAccidentReports,
  getAccidentReportDetails,
  updateAccidentReport,
  sendComplaint,
  viewCustomerComplaints,
  getComplaintDetails,
  initiatePayment,
  confirmPayment,
  getPaymentHistory,
  getPaymentDetails,
  getDashboardStats
};