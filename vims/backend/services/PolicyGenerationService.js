import GeneratedPolicy from '../models/GeneratedPolicy.js';
import Contract from '../models/Contract.js';
import PDFDocument from 'pdfkit';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class PolicyGenerationService {
  
  /**
   * Automatically generate a complete insurance policy from an approved contract
   */
  static async generatePolicyFromContract(contractId, approvedBy) {
    try {
      console.log(`🔄 Starting policy generation for contract: ${contractId}`);
      const contract = await Contract.findById(contractId).populate('customerId');
      if (!contract) {
        throw new Error('Contract not found');
      }
      
      if (contract.status !== 'active') {
        throw new Error('Contract must be active to generate policy');
      }
      const existingPolicy = await GeneratedPolicy.findOne({ contractId });
      if (existingPolicy) {
        console.log(`⚠️ Policy already exists for contract ${contractId}`);
        return existingPolicy;
      }
      const policyNumber = await GeneratedPolicy.generatePolicyNumber();
      const startDate = contract.coverageDetails?.startDate ? 
        new Date(contract.coverageDetails.startDate) : new Date();
      const endDate = new Date(startDate);
      endDate.setFullYear(endDate.getFullYear() + 1);
      const coverageLimits = this.calculateCoverageLimits(
        contract.coverageDetails?.type || 'comprehensive',
        contract.vehicleValueConfirmation?.finalValue || contract.vehicleDetails?.estimatedValue || 0
      );
      const policyTerms = this.generatePolicyTerms(contract.coverageDetails?.type || 'comprehensive');
      const riskProfile = this.assessRiskProfile(contract);
      const policyData = {
        policyNumber,
        contractId: contract._id,
        customerId: contract.customerId._id,
        status: 'active',
        
        validityPeriod: {
          startDate,
          endDate,
          issuedDate: new Date()
        },
        
        vehicleDetails: {
          make: contract.vehicleDetails.make,
          model: contract.vehicleDetails.model,
          year: contract.vehicleDetails.year,
          plateNumber: contract.vehicleDetails.plateNumber,
          vin: contract.vehicleDetails.vin,
          color: contract.vehicleDetails.color,
          chassisNumber: contract.vehicleDetails.chassisNumber,
          engineNumber: contract.vehicleDetails.engineNumber,
          bodyType: contract.vehicleDetails.bodyType,
          horsePower: contract.vehicleDetails.horsePower,
          estimatedValue: contract.vehicleValueConfirmation?.finalValue || 
                         contract.vehicleDetails?.estimatedValue || 0
        },
        
        coverageDetails: {
          type: contract.coverageDetails?.type || 'comprehensive',
          limits: coverageLimits,
          inclusions: this.getCoverageInclusions(contract.coverageDetails?.type || 'comprehensive'),
          exclusions: this.getCoverageExclusions()
        },
        
        premiumDetails: {
          basePremium: contract.premiumAmount || 0,
          taxes: this.calculateTaxes(contract.premiumAmount || 0),
          fees: this.calculateFees(contract.premiumAmount || 0),
          discounts: 0,
          totalPremium: contract.premiumAmount || 0,
          paymentFrequency: 'annual',
          nextPaymentDue: endDate
        },
        
        terms: policyTerms,
        
        approvalDetails: {
          approvedBy,
          approvedAt: new Date(),
          approvalNotes: 'Policy automatically generated upon contract approval',
          underwriterComments: 'Automated underwriting based on contract details'
        },
        
        renewalDetails: {
          isRenewable: true,
          renewalNoticeDate: new Date(endDate.getTime() - (30 * 24 * 60 * 60 * 1000)),
          renewalReminderSent: false,
          renewalCount: 0
        },
        
        riskProfile,
        
        auditTrail: [{
          action: 'created',
          performedBy: approvedBy,
          performedAt: new Date(),
          details: 'Policy automatically generated from approved contract'
        }],
        
        metadata: {
          generationMethod: 'automatic',
          templateVersion: '1.0',
          systemVersion: '2024.1',
          generatedBy: 'PolicyGenerationService'
        }
      };
      const generatedPolicy = new GeneratedPolicy(policyData);
      await generatedPolicy.save();
      await this.generatePolicyDocuments(generatedPolicy);
      contract.generatedPolicyId = generatedPolicy._id;
      contract.policyNumber = policyNumber;
      await contract.save();
      
      console.log(`✅ Policy generated successfully: ${policyNumber}`);
      return generatedPolicy;
      
    } catch (error) {
      console.error('❌ Error generating policy:', error);
      throw error;
    }
  }
  
  /**
   * Calculate coverage limits based on coverage type and vehicle value
   */
  static calculateCoverageLimits(coverageType, vehicleValue) {
    const baseMultiplier = {
      'comprehensive': 1.0,
      'third-party': 0.3,
      'collision': 0.7,
      'fire-theft': 0.5
    };
    
    const multiplier = baseMultiplier[coverageType] || 1.0;
    
    return {
      bodilyInjury: Math.round(vehicleValue * multiplier * 2),
      propertyDamage: Math.round(vehicleValue * multiplier),
      medicalPayments: Math.round(vehicleValue * 0.1),
      uninsuredMotorist: Math.round(vehicleValue * multiplier * 0.5),
      comprehensiveDeductible: coverageType === 'comprehensive' ? Math.round(vehicleValue * 0.02) : 0,
      collisionDeductible: ['comprehensive', 'collision'].includes(coverageType) ? Math.round(vehicleValue * 0.02) : 0
    };
  }
  
  /**
   * Generate policy terms and conditions based on coverage type
   */
  static generatePolicyTerms(coverageType) {
    const generalConditions = [
      'This policy is subject to the terms and conditions outlined herein',
      'Premium payments must be made on time to maintain coverage',
      'Any material changes to the insured vehicle must be reported immediately',
      'Claims must be reported within 7 days of the incident',
      'The insured must cooperate fully with claim investigations',
      'This policy is governed by Ethiopian insurance laws and regulations'
    ];
    
    const specificConditions = {
      comprehensive: [
        'Covers damage from collision, theft, fire, vandalism, and natural disasters',
        'Includes coverage for glass breakage and weather-related damage',
        'Rental car coverage included for up to 30 days during repairs'
      ],
      'third-party': [
        'Covers liability for damage to third-party property and persons',
        'Does not cover damage to the insured vehicle',
        'Minimum coverage as required by Ethiopian law'
      ],
      collision: [
        'Covers damage from collisions with other vehicles or objects',
        'Does not cover theft, fire, or weather-related damage',
        'Deductible applies to all collision claims'
      ],
      'fire-theft': [
        'Covers damage from fire and theft only',
        'Does not cover collision or weather-related damage',
        'Proof of forced entry required for theft claims'
      ]
    };
    
    const warranties = [
      'The insured warrants that all information provided is true and complete',
      'The vehicle is in good mechanical condition at policy inception',
      'The vehicle will be used for the purposes declared in the application',
      'All safety and security measures will be maintained'
    ];
    
    return {
      generalConditions,
      specificConditions: specificConditions[coverageType] || specificConditions.comprehensive,
      warranties,
      obligations: {
        insurer: [
          'Provide coverage as outlined in the policy schedule',
          'Process claims fairly and promptly',
          'Provide policy documents and certificates',
          'Give 30 days notice for policy changes or cancellation'
        ],
        insured: [
          'Pay premiums on time',
          'Report claims promptly and accurately',
          'Maintain the vehicle in good condition',
          'Comply with all policy terms and conditions'
        ]
      }
    };
  }
  
  /**
   * Get coverage inclusions based on coverage type
   */
  static getCoverageInclusions(coverageType) {
    const inclusions = {
      comprehensive: [
        { name: 'Collision Coverage', description: 'Damage from collisions with vehicles or objects', limit: 0 },
        { name: 'Theft Coverage', description: 'Complete or partial theft of the vehicle', limit: 0 },
        { name: 'Fire Coverage', description: 'Damage from fire or explosion', limit: 0 },
        { name: 'Weather Damage', description: 'Damage from hail, flood, or other weather events', limit: 0 },
        { name: 'Vandalism Coverage', description: 'Intentional damage by third parties', limit: 0 },
        { name: 'Glass Coverage', description: 'Windshield and window replacement', limit: 50000 }
      ],
      'third-party': [
        { name: 'Third Party Liability', description: 'Liability for damage to third-party property', limit: 0 },
        { name: 'Bodily Injury Liability', description: 'Liability for injury to third parties', limit: 0 }
      ],
      collision: [
        { name: 'Collision Coverage', description: 'Damage from collisions with vehicles or objects', limit: 0 }
      ],
      'fire-theft': [
        { name: 'Fire Coverage', description: 'Damage from fire or explosion', limit: 0 },
        { name: 'Theft Coverage', description: 'Complete or partial theft of the vehicle', limit: 0 }
      ]
    };
    
    return inclusions[coverageType] || inclusions.comprehensive;
  }
  
  /**
   * Get standard coverage exclusions
   */
  static getCoverageExclusions() {
    return [
      {
        name: 'Racing or Competition',
        description: 'Damage occurring during racing or competitive events',
        reason: 'High-risk activity outside normal vehicle use'
      },
      {
        name: 'Intentional Damage',
        description: 'Damage caused intentionally by the insured',
        reason: 'Fraudulent activity'
      },
      {
        name: 'War and Terrorism',
        description: 'Damage from war, terrorism, or civil unrest',
        reason: 'Excluded perils under standard policy'
      },
      {
        name: 'Nuclear Risks',
        description: 'Damage from nuclear radiation or contamination',
        reason: 'Catastrophic risk exclusion'
      },
      {
        name: 'Unlicensed Driving',
        description: 'Damage while driving without a valid license',
        reason: 'Violation of legal requirements'
      }
    ];
  }
  
  /**
   * Assess risk profile based on contract details
   */
  static assessRiskProfile(contract) {
    let riskScore = 5;
    const riskFactors = [];
    const currentYear = new Date().getFullYear();
    const vehicleAge = currentYear - (contract.vehicleDetails?.year || currentYear);
    
    if (vehicleAge > 10) {
      riskScore += 1;
      riskFactors.push('Vehicle age over 10 years');
    } else if (vehicleAge < 3) {
      riskScore -= 1;
      riskFactors.push('New vehicle (lower risk)');
    }
    const vehicleValue = contract.vehicleValueConfirmation?.finalValue || 
                        contract.vehicleDetails?.estimatedValue || 0;
    
    if (vehicleValue > 2000000) {
      riskScore += 1;
      riskFactors.push('High-value vehicle');
    }
    const coverageType = contract.coverageDetails?.type || 'comprehensive';
    if (coverageType === 'third-party') {
      riskScore += 0.5;
      riskFactors.push('Minimum coverage selected');
    }
    riskScore = Math.max(1, Math.min(10, riskScore));
    
    return {
      riskScore: Math.round(riskScore * 10) / 10,
      riskFactors,
      underwritingNotes: `Automated risk assessment based on vehicle and coverage details. Score: ${riskScore}/10`
    };
  }
  
  /**
   * Calculate taxes (15% VAT in Ethiopia)
   */
  static calculateTaxes(basePremium) {
    return Math.round(basePremium * 0.15);
  }
  
  /**
   * Calculate administrative fees
   */
  static calculateFees(basePremium) {
    return Math.round(basePremium * 0.02);
  }
  
  /**
   * Generate PDF policy documents
   */
  static async generatePolicyDocuments(policy) {
    try {

      const documentsDir = path.join(__dirname, '../../uploads/policies');
      if (!fs.existsSync(documentsDir)) {
        fs.mkdirSync(documentsDir, { recursive: true });
      }
      const policyDocPath = await this.generatePolicyPDF(policy, documentsDir);
      const certificatePath = await this.generateCertificatePDF(policy, documentsDir);
      const schedulePath = await this.generateSchedulePDF(policy, documentsDir);
      policy.documents = {
        policyDocument: {
          filename: path.basename(policyDocPath),
          path: policyDocPath,
          generatedAt: new Date()
        },
        certificate: {
          filename: path.basename(certificatePath),
          path: certificatePath,
          generatedAt: new Date()
        },
        schedule: {
          filename: path.basename(schedulePath),
          path: schedulePath,
          generatedAt: new Date()
        }
      };
      
      await policy.save();
      
      console.log(`📄 Policy documents generated for ${policy.policyNumber}`);
      
    } catch (error) {
      console.error('Error generating policy documents:', error);
      throw error;
    }
  }
  
  /**
   * Generate main policy PDF document
   */
  static async generatePolicyPDF(policy, outputDir) {
    return new Promise((resolve, reject) => {
      try {
        const filename = `policy-${policy.policyNumber}.pdf`;
        const filepath = path.join(outputDir, filename);
        
        const doc = new PDFDocument({ margin: 50 });
        doc.pipe(fs.createWriteStream(filepath));
        doc.fontSize(20).text('VEHICLE INSURANCE POLICY', { align: 'center' });
        doc.moveDown();
        doc.fontSize(14).text(`Policy Number: ${policy.policyNumber}`, { align: 'left' });
        doc.text(`Issue Date: ${policy.validityPeriod.issuedDate.toLocaleDateString()}`);
        doc.text(`Effective Period: ${policy.validityPeriod.startDate.toLocaleDateString()} to ${policy.validityPeriod.endDate.toLocaleDateString()}`);
        doc.moveDown();
        doc.fontSize(16).text('INSURED VEHICLE', { underline: true });
        doc.fontSize(12);
        doc.text(`Make: ${policy.vehicleDetails.make}`);
        doc.text(`Model: ${policy.vehicleDetails.model}`);
        doc.text(`Year: ${policy.vehicleDetails.year}`);
        doc.text(`Plate Number: ${policy.vehicleDetails.plateNumber}`);
        doc.text(`VIN: ${policy.vehicleDetails.vin}`);
        doc.text(`Estimated Value: ${policy.vehicleDetails.estimatedValue.toLocaleString()} ETB`);
        doc.moveDown();
        doc.fontSize(16).text('COVERAGE DETAILS', { underline: true });
        doc.fontSize(12);
        doc.text(`Coverage Type: ${policy.coverageDetails.type.toUpperCase()}`);
        doc.text(`Bodily Injury Limit: ${policy.coverageDetails.limits.bodilyInjury.toLocaleString()} ETB`);
        doc.text(`Property Damage Limit: ${policy.coverageDetails.limits.propertyDamage.toLocaleString()} ETB`);
        doc.moveDown();
        doc.fontSize(16).text('PREMIUM INFORMATION', { underline: true });
        doc.fontSize(12);
        doc.text(`Base Premium: ${policy.premiumDetails.basePremium.toLocaleString()} ETB`);
        doc.text(`Taxes: ${policy.premiumDetails.taxes.toLocaleString()} ETB`);
        doc.text(`Fees: ${policy.premiumDetails.fees.toLocaleString()} ETB`);
        doc.text(`Total Premium: ${policy.premiumDetails.totalPremium.toLocaleString()} ETB`);
        doc.moveDown();
        doc.fontSize(16).text('TERMS AND CONDITIONS', { underline: true });
        doc.fontSize(10);
        policy.terms.generalConditions.forEach(condition => {
          doc.text(`• ${condition}`);
        });
        
        doc.end();
        
        doc.on('end', () => resolve(filepath));
        doc.on('error', reject);
        
      } catch (error) {
        reject(error);
      }
    });
  }
  
  /**
   * Generate certificate PDF
   */
  static async generateCertificatePDF(policy, outputDir) {
    return new Promise((resolve, reject) => {
      try {
        const filename = `certificate-${policy.policyNumber}.pdf`;
        const filepath = path.join(outputDir, filename);
        
        const doc = new PDFDocument({ margin: 50 });
        doc.pipe(fs.createWriteStream(filepath));
        doc.fontSize(24).text('CERTIFICATE OF INSURANCE', { align: 'center' });
        doc.moveDown(2);
        doc.fontSize(14);
        doc.text('This is to certify that the vehicle described below is insured under Policy Number:', { align: 'center' });
        doc.fontSize(18).text(policy.policyNumber, { align: 'center' });
        doc.moveDown();
        
        doc.fontSize(12);
        doc.text(`Vehicle: ${policy.vehicleDetails.year} ${policy.vehicleDetails.make} ${policy.vehicleDetails.model}`);
        doc.text(`Plate Number: ${policy.vehicleDetails.plateNumber}`);
        doc.text(`Coverage: ${policy.coverageDetails.type.toUpperCase()}`);
        doc.text(`Valid From: ${policy.validityPeriod.startDate.toLocaleDateString()}`);
        doc.text(`Valid Until: ${policy.validityPeriod.endDate.toLocaleDateString()}`);
        
        doc.moveDown(3);
        doc.text('VIMS Insurance Company', { align: 'right' });
        doc.text(`Issued: ${policy.validityPeriod.issuedDate.toLocaleDateString()}`, { align: 'right' });
        
        doc.end();
        
        doc.on('end', () => resolve(filepath));
        doc.on('error', reject);
        
      } catch (error) {
        reject(error);
      }
    });
  }
  
  /**
   * Generate schedule PDF
   */
  static async generateSchedulePDF(policy, outputDir) {
    return new Promise((resolve, reject) => {
      try {
        const filename = `schedule-${policy.policyNumber}.pdf`;
        const filepath = path.join(outputDir, filename);
        
        const doc = new PDFDocument({ margin: 50 });
        doc.pipe(fs.createWriteStream(filepath));
        doc.fontSize(18).text('POLICY SCHEDULE', { align: 'center' });
        doc.text(`Policy Number: ${policy.policyNumber}`, { align: 'center' });
        doc.moveDown();
        doc.fontSize(14).text('COVERAGE SCHEDULE', { underline: true });
        doc.fontSize(10);
        
        policy.coverageDetails.inclusions.forEach(inclusion => {
          doc.text(`${inclusion.name}: ${inclusion.description}`);
          if (inclusion.limit > 0) {
            doc.text(`  Limit: ${inclusion.limit.toLocaleString()} ETB`);
          }
        });
        
        doc.moveDown();
        doc.fontSize(14).text('EXCLUSIONS', { underline: true });
        doc.fontSize(10);
        
        policy.coverageDetails.exclusions.forEach(exclusion => {
          doc.text(`${exclusion.name}: ${exclusion.description}`);
        });
        
        doc.end();
        
        doc.on('end', () => resolve(filepath));
        doc.on('error', reject);
        
      } catch (error) {
        reject(error);
      }
    });
  }
}

export default PolicyGenerationService;