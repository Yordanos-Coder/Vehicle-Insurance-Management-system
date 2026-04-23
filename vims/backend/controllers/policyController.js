import Policy from '../models/policy.js';
import mongoose from 'mongoose';
import { insurancePolicies } from '../scripts/seedPolicies.js';
const generatePolicyNumber = () => {
  const prefix = 'POL';
  const timestamp = Date.now().toString().slice(-8);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${prefix}-${timestamp}-${random}`;
};
export const createPolicy = async (req, res) => {
  try {
    const {
      code,
      title,
      category,
      subCategory,
      description,
      premium,
      premiumRatePercent,
      compensation,
      shortTermRules,
      coverageType,
      status
    } = req.body;
    const existingPolicy = await Policy.findOne({ code });
    if (existingPolicy) {
      return res.status(400).json({
        success: false,
        message: 'Policy code already exists'
      });
    }

    const policy = new Policy({
      code,
      title,
      category,
      subCategory,
      description,
      premium,
      premiumRatePercent,
      compensation: compensation || {
        death: 0,
        injury: 0,
        propertyDamage: 0
      },
      shortTermRules: shortTermRules || {
        upTo1MonthPct: 25,
        upTo2MonthPct: 40,
        upTo3MonthPct: 55
      },
      coverageType: coverageType || 'comprehensive',
      status: status || 'active'
    });

    const createdPolicy = await policy.save();
    
    res.status(201).json({
      success: true,
      message: 'Policy template created successfully',
      data: createdPolicy
    });
  } catch (error) {
    console.error('Create policy error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create policy'
    });
  }
};
export const getPolicies = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 100,
      status,
      category,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const query = {};
    if (status) {
      query.status = status;
    }
    if (category && category !== 'all') {
      query.category = category;
    }
    if (search) {
      query.$or = [
        { code: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { category: { $regex: search, $options: 'i' } },
        { subCategory: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);

    const totalDocs = await Policy.countDocuments(query);
    const totalPages = Math.max(1, Math.ceil(totalDocs / limitNum));

    const docs = await Policy.find(query)
      .sort(sort)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);
    if (page && limit) {
      const result = {
        docs,
        totalDocs,
        totalPages,
        page: pageNum,
        limit: limitNum,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1
      };
      res.json({ success: true, data: result });
    } else {

      res.json({ success: true, data: docs });
    }
  } catch (error) {
    console.error('Get policies error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch policies',
      error: error.message
    });
  }
};
export const getPolicyById = async (req, res) => {
  try {
    const policy = await Policy.findById(req.params.id)
      .populate('customerId', 'name email phone address')
      .populate('agentId', 'name email phone')
      .populate('claims.claimId', 'claimNumber amount status date');

    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found'
      });
    }

    res.json({
      success: true,
      data: policy
    });
  } catch (error) {
    console.error('Get policy error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch policy'
    });
  }
};
export const updatePolicy = async (req, res) => {
  try {
    const {
      code,
      title,
      category,
      subCategory,
      description,
      premium,
      premiumRatePercent,
      compensation,
      shortTermRules,
      coverageType,
      status
    } = req.body;

    const policy = await Policy.findById(req.params.id);

    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found'
      });
    }
    if (code && code !== policy.code) {
      const existingPolicy = await Policy.findOne({ code, _id: { $ne: req.params.id } });
      if (existingPolicy) {
        return res.status(400).json({
          success: false,
          message: 'Policy code already exists'
        });
      }
    }
    if (code) policy.code = code;
    if (title) policy.title = title;
    if (category) policy.category = category;
    if (subCategory !== undefined) policy.subCategory = subCategory;
    if (description !== undefined) policy.description = description;
    if (premium !== undefined) policy.premium = premium;
    if (premiumRatePercent !== undefined) policy.premiumRatePercent = premiumRatePercent;
    if (compensation) policy.compensation = { ...policy.compensation, ...compensation };
    if (shortTermRules) policy.shortTermRules = { ...policy.shortTermRules, ...shortTermRules };
    if (coverageType) policy.coverageType = coverageType;
    if (status) policy.status = status;

    const updatedPolicy = await policy.save();

    res.json({
      success: true,
      message: 'Policy template updated successfully',
      data: updatedPolicy
    });
  } catch (error) {
    console.error('Update policy error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update policy'
    });
  }
};
export const deletePolicy = async (req, res) => {
  try {
    const policy = await Policy.findById(req.params.id);

    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found'
      });
    }
    policy.status = 'cancelled';
    await policy.save();

    res.json({
      success: true,
      message: 'Policy cancelled successfully'
    });
  } catch (error) {
    console.error('Delete policy error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete policy'
    });
  }
};
export const getPolicyStats = async (req, res) => {
  try {
    const stats = await Policy.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalPremium: { $sum: '$premium.amount' }
        }
      },
      {
        $group: {
          _id: null,
          totalPolicies: { $sum: '$count' },
          totalPremium: { $sum: '$totalPremium' },
          byStatus: {
            $push: {
              status: '$_id',
              count: '$count',
              premium: '$totalPremium'
            }
          }
        }
      },
      {
        $addFields: {
          activePolicies: {
            $sum: {
              $map: {
                input: {
                  $filter: {
                    input: '$byStatus',
                    as: 'status',
                    cond: { $eq: ['$$status.status', 'active'] }
                  }
                },
                as: 'active',
                in: '$$active.count'
              }
            }
          },
          revenue: {
            $sum: {
              $map: {
                input: {
                  $filter: {
                    input: '$byStatus',
                    as: 'status',
                    cond: { $eq: ['$$status.status', 'active'] }
                  }
                },
                as: 'active',
                in: '$$active.premium'
              }
            }
          }
        }
      },
      {
        $project: {
          _id: 0,
          totalPolicies: 1,
          totalPremium: 1,
          activePolicies: 1,
          revenue: 1,
          byStatus: 1
        }
      }
    ]);
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    const expiringPolicies = await Policy.countDocuments({
      status: 'active',
      expiryDate: { $lte: thirtyDaysFromNow, $gte: new Date() }
    });

    const result = {
      ...stats[0],
      expiringPolicies
    };

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics'
    });
  }
};
export const addClaimToPolicy = async (req, res) => {
  try {
    const { claimId, date, amount, status } = req.body;

    const policy = await Policy.findById(req.params.id);
    
    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found'
      });
    }

    policy.claims.push({
      claimId,
      date: new Date(date),
      amount,
      status: status || 'pending'
    });

    await policy.save();

    res.json({
      success: true,
      message: 'Claim added to policy',
      data: policy
    });
  } catch (error) {
    console.error('Add claim error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to add claim'
    });
  }
};
export const uploadDocument = async (req, res) => {
  try {
    const { name, url } = req.body;

    if (!url) {
      return res.status(400).json({
        success: false,
        message: 'Document URL is required'
      });
    }

    const policy = await Policy.findById(req.params.id);
    
    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Policy not found'
      });
    }

    policy.documents.push({
      name: name || 'Document',
      url,
      uploadedAt: new Date()
    });

    await policy.save();

    res.json({
      success: true,
      message: 'Document uploaded successfully',
      data: policy.documents
    });
  } catch (error) {
    console.error('Upload document error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload document'
    });
  }
};
export const getPoliciesByCustomer = async (req, res) => {
  try {
    const policies = await Policy.find({ 
      customerId: req.params.customerId 
    })
    .sort({ createdAt: -1 })
    .populate('agentId', 'name email');

    res.json({
      success: true,
      data: policies
    });
  } catch (error) {
    console.error('Get customer policies error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch customer policies'
    });
  }
};
export const seedPolicies = async (req, res) => {
  try {

    await Policy.deleteMany({ 
      policyNumber: { $exists: false },
      customer: { $exists: false }
    });
    const insertedPolicies = await Policy.insertMany(insurancePolicies);

    res.json({
      success: true,
      message: `Successfully seeded ${insertedPolicies.length} insurance policies`,
      data: {
        count: insertedPolicies.length,
        categories: [...new Set(insurancePolicies.map(p => p.category))]
      }
    });
  } catch (error) {
    console.error('Seed policies error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to seed policies'
    });
  }
};
export const getRecommendedPolicies = async (req, res) => {
  try {
    const PolicyMatchingServiceModule = await import('../services/PolicyMatchingService.js');
    const PolicyMatchingService = PolicyMatchingServiceModule.default;
    
    const vehicleDetails = req.body;
    if (!vehicleDetails.vehicleType) {
      return res.status(400).json({
        success: false,
        message: 'Vehicle type is required'
      });
    }
    const recommendedPolicies = await PolicyMatchingService.getRecommendedPolicies(vehicleDetails);
    const requirements = PolicyMatchingService.getPolicyRequirements(vehicleDetails);
    const coverageRecommendations = PolicyMatchingService.getCoverageRecommendations(vehicleDetails);

    res.json({
      success: true,
      data: {
        recommendedPolicies,
        requirements,
        coverageRecommendations,
        vehicleDetails
      }
    });
  } catch (error) {
    console.error('Policy recommendation error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get policy recommendations'
    });
  }
};