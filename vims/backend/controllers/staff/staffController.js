import asyncHandler from 'express-async-handler';
import User from '../models/user.js';
import Contract from '../models/Contract.js';
import Complaint from '../models/Complaint.js';
import Accident from '../models/Accident.js';
import Payment from '../models/Payment.js';
const getAllCustomers = asyncHandler(async (req, res) => {
    const customers = await User.find({ role: 'customer' }).select('-password');
    res.status(200).json({ success: true, count: customers.length, data: customers });
});
const viewAllContracts = asyncHandler(async (req, res) => {
    const { status } = req.query;
    const filter = {};
    if (status) {
        filter.status = status;
    } else {
        filter.status = 'pending_review';
    }

    const contracts = await Contract.find(filter)
        .populate('customerId', 'fullName email phone')
        .populate('policyId')
        .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: contracts });
});
const approveContract = asyncHandler(async (req, res) => {
    const contractId = req.params.id;
    const contract = await Contract.findById(contractId);

    if (!contract) {
        res.status(404);
        throw new Error('Contract not found');
    }
    if (!req.user || !req.user._id) {
        res.status(401);
        throw new Error('Staff not authorized');
    }

    contract.status = 'Approved';
    contract.approvedBy = req.user._id;
    await contract.save();

    res.status(200).json({ success: true, message: `Contract ${contractId} approved.` });
});
const getComplaints = asyncHandler(async (req, res) => {
    const complaints = await Complaint.find().populate('user', 'fullName email');
    res.status(200).json({ success: true, data: complaints });
});
const updateComplaintStatus = asyncHandler(async (req, res) => {
    const { status } = req.body;
    if (!status) {
        res.status(400);
        throw new Error('Please provide a new status.');
    }

    const complaint = await Complaint.findByIdAndUpdate(
        req.params.id,
        { status },
        { new: true }
    );

    if (!complaint) {
        res.status(404);
        throw new Error('Complaint not found');
    }

    res.status(200).json({ success: true, data: complaint });
});
const getAccidentReports = asyncHandler(async (req, res) => {
    const reports = await Accident.find({ status: { $ne: 'Closed' } });
    res.status(200).json({ success: true, data: reports });
});
const updateReportStatus = asyncHandler(async (req, res) => {
    const { status, assignedAdjuster } = req.body;
    if (!status) {
        res.status(400);
        throw new Error('Please provide a new status.');
    }

    const report = await Accident.findByIdAndUpdate(
        req.params.id,
        { status, assignedAdjuster },
        { new: true }
    );

    if (!report) {
        res.status(404);
        throw new Error('Accident report not found');
    }

    res.status(200).json({ success: true, data: report });
});
export {
    getAllCustomers,
    viewAllContracts,
    approveContract,
    getComplaints,
    updateComplaintStatus,
    getAccidentReports,
    updateReportStatus,
};