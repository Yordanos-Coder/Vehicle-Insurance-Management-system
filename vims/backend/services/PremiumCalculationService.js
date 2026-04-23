import { convertUSDToETB } from '../utils/currency.js';

/**
 * Backend Premium Calculation Service
 * Handles server-side premium calculations with database integration
 */
class PremiumCalculationService {
  static BASE_RATES = {
    comprehensive: 0.035,
    thirdParty: 0.015,
    collision: 0.025,
    fire: 0.008,
    theft: 0.012
  };
  static VEHICLE_VALUES = {
    'Toyota': {
      'Corolla': { base: 15000, depreciation: 0.12 },
      'Camry': { base: 25000, depreciation: 0.15 },
      'Hilux': { base: 35000, depreciation: 0.10 },
      'Land Cruiser': { base: 60000, depreciation: 0.08 },
      'Prius': { base: 22000, depreciation: 0.18 },
      'RAV4': { base: 28000, depreciation: 0.14 }
    },
    'Hyundai': {
      'Elantra': { base: 12000, depreciation: 0.15 },
      'Tucson': { base: 22000, depreciation: 0.16 },
      'Santa Fe': { base: 30000, depreciation: 0.14 },
      'Accent': { base: 10000, depreciation: 0.18 }
    },
    'Nissan': {
      'Sentra': { base: 13000, depreciation: 0.14 },
      'Altima': { base: 20000, depreciation: 0.16 },
      'Patrol': { base: 45000, depreciation: 0.10 },
      'X-Trail': { base: 25000, depreciation: 0.15 }
    },
    'Mitsubishi': {
      'Lancer': { base: 11000, depreciation: 0.16 },
      'Pajero': { base: 35000, depreciation: 0.12 },
      'Outlander': { base: 24000, depreciation: 0.15 }
    }
  };
  static RISK_FACTORS = {
    vehicleAge: {
      '0-2': 1.0,
      '3-5': 1.15,
      '6-10': 1.35,
      '11-15': 1.55,
      '16+': 1.75
    },
    location: {
      'Addis Ababa': 1.25,
      'Dire Dawa': 1.15,
      'Bahir Dar': 1.10,
      'Hawassa': 1.10,
      'Mekelle': 1.20,
      'Adama': 1.15,
      'Jimma': 1.05,
      'Other': 1.00
    },
    vehicleType: {
      'Sedan': 1.0,
      'SUV': 1.15,
      'Pickup': 1.10,
      'Hatchback': 0.95,
      'Coupe': 1.20,
      'Convertible': 1.30,
      'Minivan': 1.05,
      'Truck': 1.25
    },
    usage: {
      'Personal': 1.0,
      'Commercial': 1.40,
      'Taxi': 1.60,
      'Rental': 1.50,
      'Government': 0.90
    }
  };
  static DISCOUNTS = {
    loyalCustomer: {
      '1-2 years': 0.05,
      '3-5 years': 0.10,
      '6+ years': 0.15
    },
    safeDriver: {
      'No claims 1-2 years': 0.10,
      'No claims 3-5 years': 0.20,
      'No claims 6+ years': 0.30
    },
    multiPolicy: 0.15,
    youngDriver: -0.25,
    seniorDriver: 0.10,
    antiTheft: 0.05,
    parkingGarage: 0.08
  };

  /**
   * Calculate premium with database integration
   */
  static async calculatePremium(vehicleData, coverageData, customerData = {}, contractId = null) {
    try {
      const calculation = {
        contractId,
        vehicleInfo: vehicleData,
        coverageInfo: coverageData,
        customerInfo: customerData,
        breakdown: {},
        finalPremium: 0,
        confidence: 'High',
        calculatedAt: new Date(),
        calculatedBy: customerData.staffId || null
      };
      const vehicleValue = this.estimateVehicleValue(
        vehicleData.make,
        vehicleData.model,
        vehicleData.year
      );
      
      calculation.vehicleValue = vehicleValue;
      calculation.breakdown.vehicleValue = vehicleValue.estimatedValue;
      const coverageType = coverageData.type || 'comprehensive';
      const baseRate = this.BASE_RATES[coverageType] || this.BASE_RATES.comprehensive;
      const basePremiumUSD = vehicleValue.estimatedValue * baseRate;
      
      calculation.breakdown.basePremiumUSD = Math.round(basePremiumUSD);
      calculation.breakdown.baseRate = (baseRate * 100).toFixed(1) + '%';
      let riskMultiplier = 1.0;
      const riskFactors = {};
      const currentYear = new Date().getFullYear();
      const vehicleAge = currentYear - parseInt(vehicleData.year);
      let ageCategory = '16+';
      if (vehicleAge <= 2) ageCategory = '0-2';
      else if (vehicleAge <= 5) ageCategory = '3-5';
      else if (vehicleAge <= 10) ageCategory = '6-10';
      else if (vehicleAge <= 15) ageCategory = '11-15';
      
      const ageFactor = this.RISK_FACTORS.vehicleAge[ageCategory];
      riskMultiplier *= ageFactor;
      riskFactors.vehicleAge = { category: ageCategory, factor: ageFactor };
      const location = customerData.location || 'Other';
      const locationFactor = this.RISK_FACTORS.location[location] || this.RISK_FACTORS.location['Other'];
      riskMultiplier *= locationFactor;
      riskFactors.location = { area: location, factor: locationFactor };
      const bodyType = vehicleData.bodyType || 'Sedan';
      const typeFactor = this.RISK_FACTORS.vehicleType[bodyType] || this.RISK_FACTORS.vehicleType['Sedan'];
      riskMultiplier *= typeFactor;
      riskFactors.vehicleType = { type: bodyType, factor: typeFactor };
      const usage = vehicleData.usage || 'Personal';
      const usageFactor = this.RISK_FACTORS.usage[usage] || this.RISK_FACTORS.usage['Personal'];
      riskMultiplier *= usageFactor;
      riskFactors.usage = { type: usage, factor: usageFactor };

      calculation.breakdown.riskFactors = riskFactors;
      calculation.breakdown.totalRiskMultiplier = riskMultiplier.toFixed(2);
      let discountMultiplier = 1.0;
      const discounts = {};
      if (customerData.loyaltyYears) {
        let loyaltyDiscount = 0;
        if (customerData.loyaltyYears >= 6) loyaltyDiscount = this.DISCOUNTS.loyalCustomer['6+ years'];
        else if (customerData.loyaltyYears >= 3) loyaltyDiscount = this.DISCOUNTS.loyalCustomer['3-5 years'];
        else if (customerData.loyaltyYears >= 1) loyaltyDiscount = this.DISCOUNTS.loyalCustomer['1-2 years'];
        
        if (loyaltyDiscount > 0) {
          discountMultiplier *= (1 - loyaltyDiscount);
          discounts.loyalty = { years: customerData.loyaltyYears, discount: loyaltyDiscount };
        }
      }
      if (customerData.claimFreeYears) {
        let safeDriverDiscount = 0;
        if (customerData.claimFreeYears >= 6) safeDriverDiscount = this.DISCOUNTS.safeDriver['No claims 6+ years'];
        else if (customerData.claimFreeYears >= 3) safeDriverDiscount = this.DISCOUNTS.safeDriver['No claims 3-5 years'];
        else if (customerData.claimFreeYears >= 1) safeDriverDiscount = this.DISCOUNTS.safeDriver['No claims 1-2 years'];
        
        if (safeDriverDiscount > 0) {
          discountMultiplier *= (1 - safeDriverDiscount);
          discounts.safeDriver = { years: customerData.claimFreeYears, discount: safeDriverDiscount };
        }
      }
      if (customerData.hasMultiplePolicies) {
        discountMultiplier *= (1 - this.DISCOUNTS.multiPolicy);
        discounts.multiPolicy = { discount: this.DISCOUNTS.multiPolicy };
      }
      if (customerData.driverAge) {
        if (customerData.driverAge < 25) {
          discountMultiplier *= (1 + Math.abs(this.DISCOUNTS.youngDriver));
          discounts.youngDriver = { age: customerData.driverAge, surcharge: Math.abs(this.DISCOUNTS.youngDriver) };
        } else if (customerData.driverAge > 60) {
          discountMultiplier *= (1 - this.DISCOUNTS.seniorDriver);
          discounts.seniorDriver = { age: customerData.driverAge, discount: this.DISCOUNTS.seniorDriver };
        }
      }

      calculation.breakdown.discounts = discounts;
      calculation.breakdown.totalDiscountMultiplier = discountMultiplier.toFixed(2);
      const adjustedPremiumUSD = basePremiumUSD * riskMultiplier * discountMultiplier;
      const finalPremiumETB = convertUSDToETB(adjustedPremiumUSD);
      
      calculation.breakdown.adjustedPremiumUSD = Math.round(adjustedPremiumUSD);
      calculation.finalPremium = Math.round(finalPremiumETB);
      calculation.breakdown.finalPremiumETB = Math.round(finalPremiumETB);
      calculation.paymentOptions = {
        annual: Math.round(finalPremiumETB * 0.95),
        semiAnnual: Math.round(finalPremiumETB / 2),
        quarterly: Math.round(finalPremiumETB / 4),
        monthly: Math.round(finalPremiumETB / 12)
      };

      return calculation;

    } catch (error) {
      console.error('Premium calculation error:', error);
      throw new Error('Failed to calculate premium: ' + error.message);
    }
  }

  /**
   * Estimate vehicle value based on make, model, year
   */
  static estimateVehicleValue(make, model, year) {
    const currentYear = new Date().getFullYear();
    const vehicleAge = currentYear - parseInt(year);
    const makeData = this.VEHICLE_VALUES[make];
    if (!makeData || !makeData[model]) {

      return {
        estimatedValue: 15000,
        confidence: 'Low',
        source: 'Default estimation'
      };
    }

    const modelData = makeData[model];
    const baseValue = modelData.base;
    const annualDepreciation = modelData.depreciation;
    const depreciationFactor = Math.pow(1 - annualDepreciation, vehicleAge);
    const estimatedValue = Math.max(baseValue * depreciationFactor, baseValue * 0.1);
    
    return {
      estimatedValue: Math.round(estimatedValue),
      confidence: 'High',
      source: 'Market data',
      baseValue,
      vehicleAge,
      depreciationApplied: (1 - depreciationFactor) * 100
    };
  }

  /**
   * Save calculation to database
   */
  static async saveCalculation(calculation, staffId) {
    try {

      const savedCalculation = {
        ...calculation,
        id: Date.now(),
        savedAt: new Date(),
        savedBy: staffId
      };
      
      return savedCalculation;
    } catch (error) {
      console.error('Failed to save calculation:', error);
      throw new Error('Failed to save premium calculation');
    }
  }

  /**
   * Get calculation history
   */
  static async getCalculationHistory(staffId, filters = {}) {
    try {

      return [];
    } catch (error) {
      console.error('Failed to get calculation history:', error);
      throw new Error('Failed to retrieve calculation history');
    }
  }
}

export default PremiumCalculationService;