import mongoose from 'mongoose';

const contractSchema = new mongoose.Schema(
	{
		customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
		policyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Policy' },
		contractNumber: { type: String, unique: true },
		vehicle: {
			make: { type: String },
			model: { type: String },
			plateNumber: { type: String },
			year: { type: String },
			vin: { type: String },
			engineNumber: { type: String },
			chassisNumber: { type: String },
			color: { type: String },
			bodyType: { type: String },
			fuelType: { type: String }
		},

		vehicleDetails: {
			make: { type: String },
			model: { type: String },
			year: { type: String },
			plateNumber: { type: String },
			vin: { type: String },
			engineNumber: { type: String },
			chassisNumber: { type: String },
			color: { type: String },
			bodyType: { type: String },
			fuelType: { type: String },
			horsePower: { type: String }
		},

		coverageDetails: {
			type: { type: String },
			duration: { type: String },
			label: { type: String },
			startDate: { type: String },
			endDate: { type: String },
			estimatedValue: { type: String },
			premium: { type: String },
			deductible: { type: String },
			coverageLimit: { type: String }
		},

		ownerDetails: {
			fullName: { type: String },
			phone: { type: String },
			email: { type: String },
			address: { type: String },
			licenseNumber: { type: String }
		},

		additionalCoverage: [{ type: mongoose.Schema.Types.Mixed }],
		terms: {
			paymentMethod: { type: String },
			autoRenewal: { type: Boolean },
			specialConditions: { type: String }
		},

		carPhotos: [
			{
				filename: String,
				originalName: String,
				mimetype: String,
				size: Number,
				url: String
			}
		],
		purchaseLevies: [
			{
				filename: String,
				originalName: String,
				mimetype: String,
				size: Number,
				url: String
			}
		],

		documents: {
			purchaseReceipt: { type: String },
			ownershipCertificate: { type: String },
			salesInvoice: { type: String }
		},
		policyType: { type: String, required: true },

		status: { 
			type: String, 
			enum: ['draft', 'pending_review', 'premium_calculated', 'payment_pending', 'payment_completed', 'admin_review', 'approved', 'rejected', 'active', 'expired'], 
			default: 'draft' 
		},
		workflow: {
			createdAt: { type: Date, default: Date.now },
			signedAt: { type: Date },
			paidAt: { type: Date },
			verifiedAt: { type: Date },
			approvedAt: { type: Date },
			rejectedAt: { type: Date },
			activatedAt: { type: Date },
			createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
			verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
			approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
			rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
		},
		digitalSignature: {
			signed: { type: Boolean, default: false },
			signedAt: { type: Date },
			signatureData: { type: String },
			ipAddress: { type: String },
			userAgent: { type: String }
		},
		vehicleValueConfirmation: {
			customerEstimate: { type: Number },
			staffAdjustment: { type: Number },
			finalValue: { type: Number },
			status: { 
				type: String, 
				enum: ['pending_staff_review', 'staff_adjusted', 'customer_confirmed', 'disputed'], 
				default: 'pending_staff_review' 
			},
			staffNotes: { type: String },
			customerResponse: { type: String },
			adjustedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
			adjustedAt: { type: Date },
			confirmedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
			confirmedAt: { type: Date }
		},
		premiumCalculation: {
			vehicleValue: { type: Number, required: true },
			annualPremiumPercentage: { type: Number, required: true },
			annualPremiumAmount: { type: Number, required: true },
			coverageDetails: {
				thirdPartyLiability: { type: Number },
				comprehensiveCoverage: { type: Number },
				personalAccident: { type: Number },
				medicalExpenses: { type: Number }
			},
			breakdown: {
				basePremium: { type: Number },
				taxes: { type: Number },
				fees: { type: Number },
				total: { type: Number }
			}
		},
		paymentDetails: {
			status: { type: String, enum: ['unpaid', 'pending_verification', 'verified', 'approved'], default: 'unpaid' },
			paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
			verificationNotes: { type: String },
			approvalNotes: { type: String },
			totalPaid: { type: Number, default: 0 },
			outstandingAmount: { type: Number, default: 0 },
			paymentSchedule: [{
				installmentNumber: Number,
				amount: Number,
				dueDate: Date,
				status: {
					type: String,
					enum: ['pending', 'paid', 'overdue'],
					default: 'pending'
				},
				paidDate: Date,
				paidAmount: Number
			}]
		},
		adminDecision: {
			decision: { type: String, enum: ['approved', 'rejected'] },
			notes: { type: String },
			conditions: { type: String },
			decidedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
			decidedAt: { type: Date }
		},
		rejectionReason: {
			category: { type: String, enum: ['payment_issue', 'document_issue', 'policy_violation', 'admin_decision', 'other'] },
			details: { type: String },
			rejectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
			rejectedAt: { type: Date }
		},
		policyNumber: { type: String, unique: true, sparse: true },
		approvedAt: { type: Date },
		rejectedAt: { type: Date },
		notifications: [{
			type: { type: String },
			message: { type: String },
			sentBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
			sentAt: { type: Date, default: Date.now },
			read: { type: Boolean, default: false },
			data: { type: mongoose.Schema.Types.Mixed }
		}],
		approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
		createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
		premiumAmount: { type: Number, default: 0 },
		premiumBreakdown: { type: Object, default: {} },
		paymentStatus: { type: String, enum: ['unpaid', 'pending', 'paid'], default: 'unpaid' },
		policyNumber: { type: String },
		calculatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
		startDate: { type: Date },
		endDate: { type: Date },

		// Contract Renewal Workflow Fields
		renewalWorkflow: {
			// Renewal status tracking
			renewalStatus: {
				type: String,
				enum: ['active', 'approaching_expiry', 'reminder_activated', 'auto_reminder_active', 'grace_period', 'expired', 'renewed'],
				default: 'active'
			},
			
			// One-time reminder activation by staff
			reminderActivated: {
				type: Boolean,
				default: false
			},
			reminderActivatedBy: {
				type: mongoose.Schema.Types.ObjectId,
				ref: 'User'
			},
			reminderActivatedAt: {
				type: Date
			},
			
			// Auto reminder system status
			autoReminderActive: {
				type: Boolean,
				default: false
			},
			autoReminderStartDate: {
				type: Date
			},
			autoReminderStopDate: {
				type: Date
			},
			
			// Renewal payment tracking
			renewalPaymentReceived: {
				type: Boolean,
				default: false
			},
			renewalPaymentDate: {
				type: Date
			},
			renewalPaymentAmount: {
				type: Number
			},
			
			// Grace period management
			gracePeriodDays: {
				type: Number,
				default: 30 // 30 days grace period
			},
			gracePeriodStartDate: {
				type: Date
			},
			gracePeriodEndDate: {
				type: Date
			},
			
			// Expiration handling
			expiredAt: {
				type: Date
			},
			expiredReason: {
				type: String,
				enum: ['grace_period_ended', 'manual_expiration', 'non_payment'],
				default: 'grace_period_ended'
			},
			
			// Archival system
			archived: {
				type: Boolean,
				default: false
			},
			archivedAt: {
				type: Date
			},
			archivedBy: {
				type: mongoose.Schema.Types.ObjectId,
				ref: 'User'
			},
			archivedReason: {
				type: String
			},
			
			// Renewal history
			renewalHistory: [{
				renewalDate: Date,
				previousEndDate: Date,
				newEndDate: Date,
				paymentAmount: Number,
				paymentId: {
					type: mongoose.Schema.Types.ObjectId,
					ref: 'Payment'
				},
				processedBy: {
					type: mongoose.Schema.Types.ObjectId,
					ref: 'User'
				},
				notes: String
			}],
			
			// Auto reminder configuration
			reminderSettings: {
				daysBeforeExpiry: {
					type: Number,
					default: 30 // Start reminders 30 days before expiry
				},
				reminderFrequency: {
					type: Number,
					default: 7 // Send reminder every 7 days
				},
				maxReminders: {
					type: Number,
					default: 5 // Maximum 5 automatic reminders
				},
				remindersSent: {
					type: Number,
					default: 0
				},
				lastReminderSent: {
					type: Date
				}
			},
			
			// Coverage status during renewal process
			coverageStatus: {
				type: String,
				enum: ['active', 'suspended', 'revoked'],
				default: 'active'
			},
			coverageRevokedAt: {
				type: Date
			},
			coverageRevokedReason: {
				type: String
			},
			
			// Event logging for audit trail
			eventLog: [{
				timestamp: {
					type: Date,
					default: Date.now
				},
				eventType: {
					type: String,
					required: true
				},
				data: {
					type: mongoose.Schema.Types.Mixed
				},
				source: {
					type: String,
					default: 'system'
				}
			}],
			
			// Compliance and audit fields
			complianceData: {
				lastAuditDate: {
					type: Date
				},
				auditStatus: {
					type: String,
					enum: ['compliant', 'non_compliant', 'pending_review'],
					default: 'compliant'
				},
				complianceNotes: [{
					note: String,
					addedBy: {
						type: mongoose.Schema.Types.ObjectId,
						ref: 'User'
					},
					addedAt: {
						type: Date,
						default: Date.now
					}
				}]
			}
		},
	},
	{ timestamps: true }
);
const Contract = mongoose.models.Contract || mongoose.model('Contract', contractSchema);
export default Contract;
