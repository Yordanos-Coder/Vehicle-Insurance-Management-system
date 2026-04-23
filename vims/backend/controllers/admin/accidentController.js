import AccidentReport from '../../models/AccidentReport.js';
import User from '../../models/user.js';
import AccidentContractLinkingService from '../../services/AccidentContractLinkingService.js';

export const getAccidents = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, severity, search, sortBy = 'reportDate', sortOrder = 'desc', startDate, endDate } = req.query;
    
    const query = {};
    
    if (status) {
      if (status === 'paid') {
        // Filter for accidents with completed payments
        query.$or = [
          { paymentStatus: 'completed' },
          { isPaid: true }
        ];
      } else {
        query.status = status;
      }
    }
    
    if (severity) {
      query['damage.severity'] = severity;
    }
    
    if (search) {
      query.$or = [
        { reportNumber: { $regex: search, $options: 'i' } },
        { reportedBy: { $regex: search, $options: 'i' } },
        { 'policyHolder.name': { $regex: search, $options: 'i' } },
        { 'insuredVehicle.registrationNumber': { $regex: search, $options: 'i' } },
        { 'primaryVehicle.plateNumber': { $regex: search, $options: 'i' } }
      ];
    }
    
    if (startDate || endDate) {
      query.reportDate = {};
      if (startDate) query.reportDate.$gte = new Date(startDate);
      if (endDate) query.reportDate.$lte = new Date(endDate);
    }
    
    const skip = (page - 1) * limit;
    
    // Build sort object
    const sortObj = {};
    sortObj[sortBy] = sortOrder === 'asc' ? 1 : -1;
    
    const accidents = await AccidentReport.find(query)
      .populate('customerId', 'fullName email phone')
      .populate({
        path: 'policyId',
        select: 'contractNumber policyNumber policyType coverageType status vehicle vehicleDetails coverageDetails'
      })
      .populate({
        path: 'compensationPaymentId',
        select: 'transactionReference compensationAmount netPayableAmount status'
      })
      .sort(sortObj)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();
    
    const totalCount = await AccidentReport.countDocuments(query);
    const totalPages = Math.ceil(totalCount / limit);
    
    // Get statistics
    const statistics = {
      totalReports: await AccidentReport.countDocuments(),
      pendingReview: await AccidentReport.countDocuments({ status: 'submitted' }),
      underReview: await AccidentReport.countDocuments({ status: 'under_review' }),
      approved: await AccidentReport.countDocuments({ status: 'approved' }),
      rejected: await AccidentReport.countDocuments({ status: 'rejected' }),
      closed: await AccidentReport.countDocuments({ status: 'closed' }),
      paid: await AccidentReport.countDocuments({ 
        $or: [
          { paymentStatus: 'completed' },
          { isPaid: true }
        ]
      })
    };
    
    res.status(200).json({
      success: true,
      data: {
        accidents,
        currentPage: parseInt(page),
        totalPages,
        totalCount,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
        statistics
      }
    });
  } catch (error) {
    console.error('Error fetching accidents:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to fetch accident reports',
      error: error.message
    });
  }
};

export const getAccidentDetail = async (req, res) => {
  try {
    const { id } = req.params;
    
    const accident = await AccidentReport.findById(id)
      .populate('customerId', 'fullName email phone personalInfo')
      .populate('policyId')
      .populate({
        path: 'contractId',
        populate: [
          { path: 'customerId', select: 'fullName email phone' },
          { path: 'policyId', select: 'title policyNumber coverageType premium' }
        ]
      })
      .populate('payout.paidBy', 'fullName email')
      .populate('payout.verifiedBy', 'fullName email');
    
    if (!accident) {
      return res.status(404).json({
        success: false,
        error_msg: 'Accident report not found'
      });
    }
    
    // Flatten the data structure for easier access in the frontend
    const flattenedAccident = {
      _id: accident._id,
      reportNumber: accident.reportNumber,
      reportDate: accident.reportDate,
      reportTime: accident.reportTime,
      reportedBy: accident.reportedBy,
      status: accident.status,
      
      // Customer information
      customerFullName: accident.customerId?.fullName || accident.policyHolder?.name,
      customerEmail: accident.customerId?.email || accident.policyHolder?.email,
      customerPhone: accident.customerId?.phone || accident.policyHolder?.phone,
      
      // Policy holder information
      policyHolderName: accident.policyHolder?.name,
      policyHolderEmail: accident.policyHolder?.email,
      policyHolderPhone: accident.policyHolder?.phone,
      policyHolderAddress: accident.policyHolder?.address,
      policyHolderAge: accident.policyHolder?.age,
      policyHolderSex: accident.policyHolder?.sex,
      policyHolderOccupation: accident.policyHolder?.occupation,
      policyHolderMaritalStatus: accident.policyHolder?.maritalStatus,
      
      // Incident information
      incidentDate: accident.incidentDate,
      incidentTime: accident.incidentTime,
      accidentDate: accident.incidentDate, // Alias for compatibility
      
      // Location information
      locationText: accident.location?.address,
      location: accident.location?.address,
      locationCity: accident.location?.city,
      locationRegion: accident.location?.region,
      locationNearestLandmark: accident.location?.nearestLandmark,
      locationRoadType: accident.location?.roadType,
      locationIntersection: accident.location?.intersection,
      locationTrafficSignals: accident.location?.trafficSignals,
      
      // Weather information
      weatherCondition: accident.weather?.condition,
      weatherTemperature: accident.weather?.temperature,
      weatherVisibility: accident.weather?.visibility,
      weatherRoadSurface: accident.weather?.roadSurface,
      weatherLighting: accident.weather?.lighting,
      
      // Vehicle information
      vehicleMake: accident.insuredVehicle?.make || accident.primaryVehicle?.make,
      vehicleModel: accident.insuredVehicle?.model || accident.primaryVehicle?.model,
      vehicleYear: accident.insuredVehicle?.yearOfManufacture || accident.primaryVehicle?.year,
      vehicleColor: accident.insuredVehicle?.color || accident.primaryVehicle?.color,
      vehicleBodyType: accident.insuredVehicle?.bodyType,
      vehicleEngineCapacity: accident.insuredVehicle?.engineCapacity,
      vehicleHorsePower: accident.insuredVehicle?.horsePower,
      vehicleFuelType: accident.insuredVehicle?.fuelType,
      vehicleSeatingCapacity: accident.insuredVehicle?.seatingCapacity,
      vehicleValue: accident.insuredVehicle?.vehicleValue,
      vehicleSumInsured: accident.insuredVehicle?.sumInsured,
      plateNumber: accident.insuredVehicle?.registrationNumber || accident.primaryVehicle?.plateNumber,
      vehiclePlate: accident.insuredVehicle?.registrationNumber || accident.primaryVehicle?.plateNumber,
      policyNumber: accident.insuredVehicle?.policyNumber || accident.primaryVehicle?.policyNumber,
      engineNumber: accident.insuredVehicle?.engineNumber,
      chassisNumber: accident.insuredVehicle?.chassisNumber,
      vehicleVin: accident.primaryVehicle?.vin,
      vehicleOwnerName: accident.primaryVehicle?.ownerName,
      vehicleOwnerPhone: accident.primaryVehicle?.ownerPhone,
      
      // Driver information
      driverName: accident.driverDetails?.name || accident.primaryVehicle?.driverName,
      driverAge: accident.driverDetails?.age,
      driverSex: accident.driverDetails?.sex,
      driverPhone: accident.driverDetails?.phone || accident.primaryVehicle?.driverPhone,
      driverLicenseNumber: accident.driverDetails?.licenseNumber || accident.primaryVehicle?.driverLicense,
      driverLicenseType: accident.driverDetails?.licenseType,
      driverLicenseIssueDate: accident.driverDetails?.licenseIssueDate,
      driverLicenseExpiryDate: accident.driverDetails?.licenseExpiryDate,
      driverExperience: accident.driverDetails?.drivingExperience,
      driverRelationship: accident.driverDetails?.relationship,
      driverAddress: accident.driverDetails?.address,
      driverOccupation: accident.driverDetails?.occupation,
      driverGrade: accident.driverDetails?.grade,
      
      // Damage information
      damageSeverity: accident.damage?.severity,
      damageDescription: accident.damage?.description,
      damageEstimatedCost: accident.damage?.estimatedCost,
      damageTowingRequired: accident.damage?.towingRequired,
      damageDriveable: accident.damage?.driveable,
      damageAirbagDeployment: accident.damage?.airbagDeployment,
      damageStructuralDamage: accident.damage?.structuralDamage,
      damageAreas: accident.damage?.damageAreas,
      
      // Incident details
      description: accident.incident?.description || accident.accidentDetails?.howDidAccidentHappen,
      incidentType: accident.incident?.type,
      
      // Accident details - comprehensive mapping
      accidentSpeed: accident.accidentDetails?.whatWasTheSpeedOfVehicle || accident.accidentDetails?.vehicleSpeed,
      severity: accident.damage?.severity,
      wasAtFault: accident.accidentDetails?.wasYouAtFault,
      wereYouAlone: accident.accidentDetails?.wereYouAlone,
      numberOfPassengers: accident.accidentDetails?.howManyPassengers,
      brakeFunctionality: accident.accidentDetails?.brakeFunctionality,
      wereYouInVehicle: accident.accidentDetails?.wereYouInVehicle,
      wasVehicleDamaged: accident.accidentDetails?.wasVehicleDamaged,
      damageExtent: accident.accidentDetails?.extentOfDamage,
      
      // Police information
      policeInformed: accident.accidentDetails?.wasPoliceInformed || (accident.police?.called ? 'yes' : 'no'),
      policeStationName: accident.accidentDetails?.policeStationName || accident.police?.station,
      policeReportNumber: accident.accidentDetails?.policeReportNumber || accident.police?.reportNumber,
      policeOfficerName: accident.police?.officerName,
      policeOfficerBadge: accident.police?.officerBadge,
      
      // Injury information
      wasThereInjury: accident.accidentDetails?.wasThereAnyInjury || (accident.injuries?.occurred ? 'yes' : 'no'),
      injuryNature: accident.accidentDetails?.natureOfInjury,
      injuryDescription: accident.accidentDetails?.natureOfInjury,
      
      // Third party information
      thirdPartyInvolved: accident.accidentDetails?.wasOtherVehicleInvolved || accident.accidentDetails?.otherVehicleInvolved,
      thirdPartyVehiclePlate: accident.accidentDetails?.otherVehicleDetails?.registrationNumber || accident.accidentDetails?.otherVehicleDetails?.plateNumber,
      thirdPartyVehicleMake: accident.accidentDetails?.otherVehicleDetails?.make,
      thirdPartyVehicleModel: accident.accidentDetails?.otherVehicleDetails?.model,
      thirdPartyDriverName: accident.accidentDetails?.otherVehicleDetails?.driverName,
      thirdPartyInsuranceCompany: accident.accidentDetails?.otherVehicleDetails?.insuranceCompany,
      thirdPartyPolicyNumber: accident.accidentDetails?.otherVehicleDetails?.policyNumber,
      
      // Additional information
      additionalInfo: accident.accidentDetails?.anyOtherRelevantInformation,
      
      // Contract Information
      contractId: accident.contractId?._id,
      contract: accident.contractId ? {
        _id: accident.contractId._id,
        contractNumber: accident.contractId.contractNumber,
        status: accident.contractId.status,
        policyType: accident.contractId.policyType,
        vehicle: accident.contractId.vehicle || accident.contractId.vehicleDetails,
        coverageDetails: accident.contractId.coverageDetails,
        ownerDetails: accident.contractId.ownerDetails,
        customer: accident.contractId.customerId,
        policy: accident.contractId.policyId,
        startDate: accident.contractId.coverageDetails?.startDate,
        endDate: accident.contractId.coverageDetails?.endDate,
        premium: accident.contractId.coverageDetails?.premium,
        isActive: accident.contractId.status === 'active',
        isExpired: accident.contractId.status === 'expired',
        isPendingPayment: accident.contractId.status === 'payment_pending' || accident.contractId.status === 'pending_review'
      } : null,
      
      // Payout Information
      payout: accident.payout,
      payoutStatus: accident.payout?.status || 'not_initiated',
      payoutAmount: accident.payout?.amount,
      payoutReference: accident.payout?.paymentReference,
      payoutPaidAt: accident.payout?.paidAt,
      payoutPaidBy: accident.payout?.paidBy,
      canProcessPayout: accident.contractId?.status === 'active' && 
                        accident.status === 'approved' && 
                        (!accident.payout || accident.payout.status === 'not_initiated'),
      
      // Keep original nested structures for detailed views
      accidentDetails: accident.accidentDetails,
      insuredVehicle: accident.insuredVehicle,
      primaryVehicle: accident.primaryVehicle,
      driverDetails: accident.driverDetails,
      policyHolder: accident.policyHolder,
      location: accident.location,
      weather: accident.weather,
      damage: accident.damage,
      incident: accident.incident,
      thirdParties: accident.thirdParties,
      witnesses: accident.accidentDetails?.witnessDetails || accident.witnesses,
      injuries: accident.injuries,
      police: accident.police,
      evidence: accident.evidence,
      assessment: accident.assessment,
      financial: accident.financial,
      workflow: accident.workflow,
      communications: accident.communications
    };
    
    res.status(200).json({
      success: true,
      data: {
        accident: flattenedAccident
      }
    });
  } catch (error) {
    console.error('Error fetching accident detail:', error);
    res.status(500).json({
      success: false,
      error_msg: 'Failed to fetch accident details',
      error: error.message
    });
  }
};

export const updateAccidentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;
    
    const accident = await AccidentReport.findById(id);
    
    if (!accident) {
      return res.status(404).json({
        success: false,
        message: 'Accident report not found'
      });
    }
    
    accident.status = status;
    
    // Update workflow timestamps
    if (status === 'under_review' && !accident.workflow.reviewedAt) {
      accident.workflow.reviewedAt = new Date();
    } else if (status === 'approved' && !accident.workflow.approvedAt) {
      accident.workflow.approvedAt = new Date();
    } else if (status === 'closed' && !accident.workflow.closedAt) {
      accident.workflow.closedAt = new Date();
    }
    
    if (notes) {
      await accident.addCommunication({
        type: 'status_update',
        direction: 'internal',
        subject: `Status changed to ${status}`,
        content: notes,
        userId: req.user.id
      });
    }
    
    await accident.save();
    
    res.status(200).json({
      success: true,
      message: 'Status updated successfully',
      data: { accident }
    });
  } catch (error) {
    console.error('Error updating accident status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update status',
      error: error.message
    });
  }
};

export const bulkUpdateStatus = async (req, res) => {
  try {
    const { ids, status } = req.body;
    
    const result = await AccidentReport.updateMany(
      { _id: { $in: ids } },
      { $set: { status } }
    );
    
    res.status(200).json({
      success: true,
      message: `Bulk status updated successfully. ${result.modifiedCount} reports updated.`,
      data: { modifiedCount: result.modifiedCount }
    });
  } catch (error) {
    console.error('Error in bulk status update:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update statuses',
      error: error.message
    });
  }
};

export const bulkAssignToStaff = async (req, res) => {
  try {
    const { ids, staffId } = req.body;
    
    const result = await AccidentReport.updateMany(
      { _id: { $in: ids } },
      { $set: { 'workflow.assignedAdjustor': staffId } }
    );
    
    res.status(200).json({
      success: true,
      message: `Bulk assignment completed successfully. ${result.modifiedCount} reports assigned.`,
      data: { modifiedCount: result.modifiedCount }
    });
  } catch (error) {
    console.error('Error in bulk assignment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to assign reports',
      error: error.message
    });
  }
};

export const exportAccidents = async (req, res) => {
  try {
    const { status, startDate, endDate } = req.query;
    
    const query = {};
    
    if (status) {
      query.status = status;
    }
    
    if (startDate || endDate) {
      query.reportDate = {};
      if (startDate) query.reportDate.$gte = new Date(startDate);
      if (endDate) query.reportDate.$lte = new Date(endDate);
    }
    
    const accidents = await AccidentReport.find(query)
      .populate('customerId', 'fullName email phone')
      .sort({ reportDate: -1 });
    
    res.status(200).json({
      success: true,
      data: accidents
    });
  } catch (error) {
    console.error('Error exporting accidents:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to export accidents',
      error: error.message
    });
  }
};

export const getAccidentStatistics = async (req, res) => {
  try {
    const totalReports = await AccidentReport.countDocuments();
    
    const statusBreakdown = await AccidentReport.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);
    
    const severityBreakdown = await AccidentReport.aggregate([
      { $group: { _id: '$damage.severity', count: { $sum: 1 } } }
    ]);
    
    const monthlyTrends = await AccidentReport.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$reportDate' },
            month: { $month: '$reportDate' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 12 }
    ]);
    
    res.status(200).json({
      success: true,
      data: {
        totalReports,
        statusBreakdown,
        severityBreakdown,
        monthlyTrends
      }
    });
  } catch (error) {
    console.error('Error fetching accident statistics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics',
      error: error.message
    });
  }
};


/**
 * Auto-link contracts to accidents
 * POST /api/admin/accidents/auto-link-contracts
 */
export const autoLinkContracts = async (req, res) => {
  try {
    console.log('🔄 Starting auto-link process...');
    
    const stats = await AccidentContractLinkingService.autoLinkAllAccidents();
    
    return res.status(200).json({
      success: true,
      data: stats,
      message: `Successfully linked ${stats.linked} accidents to contracts`
    });
    
  } catch (error) {
    console.error('❌ Auto-link error:', error);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to auto-link contracts',
      details: error.message
    });
  }
};

/**
 * Link specific contract to accident
 * PUT /api/admin/accidents/:id/link-contract
 */
export const linkContractToAccident = async (req, res) => {
  try {
    const { id } = req.params;
    const { contractId } = req.body;
    
    if (!contractId) {
      return res.status(400).json({
        success: false,
        error_msg: 'Contract ID is required'
      });
    }
    
    const accident = await AccidentContractLinkingService.linkContractToAccident(id, contractId);
    
    return res.status(200).json({
      success: true,
      data: accident,
      message: 'Contract linked successfully'
    });
    
  } catch (error) {
    console.error('❌ Link contract error:', error);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to link contract',
      details: error.message
    });
  }
};

/**
 * Get contract linking suggestions for an accident
 * GET /api/admin/accidents/:id/contract-suggestions
 */
export const getContractSuggestions = async (req, res) => {
  try {
    const { id } = req.params;
    
    const status = await AccidentContractLinkingService.getContractLinkingStatus(id);
    
    return res.status(200).json({
      success: true,
      data: status,
      message: 'Contract linking status retrieved'
    });
    
  } catch (error) {
    console.error('❌ Get suggestions error:', error);
    return res.status(500).json({
      success: false,
      error_msg: 'Failed to get contract suggestions',
      details: error.message
    });
  }
};
