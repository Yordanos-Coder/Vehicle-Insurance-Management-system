import Policy from '../models/policy.js';

export default class PolicyMatchingService {
  /**
   * Get recommended policies based on vehicle details
   * @param {Object} vehicleDetails - Vehicle information
   * @returns {Array} Matched policies with scores
   */
  static async getRecommendedPolicies(vehicleDetails) {
    try {
      const {
        make,
        model,
        year,
        engineSize,
        vehicleType,
        usage,
        estimatedValue,
        fuelType
      } = vehicleDetails;
      const allPolicies = await Policy.find({ status: 'active' });
      const scoredPolicies = allPolicies.map(policy => {
        const score = this.calculatePolicyScore(policy, vehicleDetails);
        return {
          ...policy.toObject(),
          matchScore: score,
          recommendationReason: this.getRecommendationReason(policy, vehicleDetails),
          estimatedPremium: this.calculateEstimatedPremium(policy, vehicleDetails)
        };
      });
      const matchedPolicies = scoredPolicies
        .filter(policy => policy.matchScore > 0)
        .sort((a, b) => b.matchScore - a.matchScore);

      return matchedPolicies;
    } catch (error) {
      console.error('Policy matching error:', error);
      throw new Error('Failed to match policies');
    }
  }

  /**
   * Calculate policy match score based on vehicle details
   * @param {Object} policy - Policy object
   * @param {Object} vehicleDetails - Vehicle details
   * @returns {number} Score from 0-100
   */
  static calculatePolicyScore(policy, vehicleDetails) {
    let score = 0;
    const { engineSize, vehicleType, usage, year, estimatedValue } = vehicleDetails;
    if (this.matchesVehicleType(policy, vehicleType)) {
      score += 40;
    }
    if (this.matchesEngineSize(policy, engineSize)) {
      score += 25;
    }
    if (this.matchesUsage(policy, usage)) {
      score += 20;
    }
    if (this.matchesVehicleAge(policy, year)) {
      score += 10;
    }
    if (this.matchesValueRange(policy, estimatedValue)) {
      score += 5;
    }

    return Math.min(score, 100);
  }

  /**
   * Check if policy matches vehicle type
   */
  static matchesVehicleType(policy, vehicleType) {
    const typeMapping = {
      'compact': ['Private Car', 'Third Party'],
      'sedan': ['Private Car', 'Third Party'],
      'suv': ['Private Car', 'SUV/4WD', 'Third Party'],
      'pickup': ['Commercial Vehicle', 'Third Party'],
      'van': ['Commercial Vehicle', 'Third Party'],
      'bus': ['Commercial Vehicle', 'Third Party'],
      'truck': ['Commercial Vehicle', 'Third Party'],
      'motorcycle': ['Motorcycle', 'Third Party'],
      'car': ['Private Car', 'Third Party'],
      'hatchback': ['Private Car', 'Third Party'],
      'taxi': ['Commercial Vehicle'],
      'scooter': ['Motorcycle']
    };

    const matchingCategories = typeMapping[vehicleType?.toLowerCase()] || [];
    return matchingCategories.some(category => policy.category === category);
  }

  /**
   * Check if policy matches engine size
   */
  static matchesEngineSize(policy, engineSize) {
    if (!engineSize || !policy.subCategory) return true;

    const size = parseInt(engineSize);
    const subCat = policy.subCategory.toLowerCase();
    if (subCat.includes('≤1000') || subCat.includes('compact')) {
      return size <= 1000;
    }

    if (subCat.includes('1001-1300') || subCat.includes('small')) {
      return size > 1000 && size <= 1300;
    }

    if (subCat.includes('1301-1600') || subCat.includes('medium')) {
      return size > 1300 && size <= 1600;
    }

    if (subCat.includes('1601-2000') || subCat.includes('large')) {
      return size > 1600 && size <= 2000;
    }

    if (subCat.includes('2001-3000') || subCat.includes('executive')) {
      return size > 2000 && size <= 3000;
    }

    if (subCat.includes('>3000') || subCat.includes('luxury')) {
      return size > 3000;
    }

    if (subCat.includes('≤125') || subCat.includes('scooter')) {
      return size <= 125;
    }
    if (subCat.includes('126-250') || subCat.includes('standard')) {
      return size > 125 && size <= 250;
    }
    if (subCat.includes('251-500') || subCat.includes('premium')) {
      return size > 250 && size <= 500;
    }
    if (subCat.includes('>500') || subCat.includes('sport')) {
      return size > 500;
    }

    return true;
  }

  /**
   * Check if policy matches usage type
   */
  static matchesUsage(policy, usage) {
    if (!usage) return true;

    const usageMapping = {
      'personal': ['Private Car', 'SUV/4WD', 'Motorcycle', 'Third Party', 'Special Vehicle'],
      'commercial': ['Commercial Vehicle', 'Agricultural Vehicle', 'Construction Vehicle'],
      'taxi': ['Commercial Vehicle'],
      'rideshare': ['Commercial Vehicle'],
      'business': ['Commercial Vehicle', 'Private Car', 'SUV/4WD']
    };

    const matchingCategories = usageMapping[usage.toLowerCase()] || [];
    return matchingCategories.some(category => policy.category === category);
  }

  /**
   * Check if policy matches vehicle age
   */
  static matchesVehicleAge(policy, year) {
    if (!year) return true;

    const currentYear = new Date().getFullYear();
    const vehicleAge = currentYear - parseInt(year);
    if (policy.subCategory?.toLowerCase().includes('classic')) {
      return vehicleAge >= 25;
    }

    return vehicleAge <= 15;
  }

  /**
   * Check if policy matches value range
   */
  static matchesValueRange(policy, estimatedValue) {
    if (!estimatedValue) return true;

    const value = parseFloat(estimatedValue);
    if (policy.category === 'Third Party') {
      return value <= 1100000;
    }
    if (policy.coverageType === 'comprehensive') {
      return value >= 550000;
    }

    return true;
  }

  /**
   * Get recommendation reason
   */
  static getRecommendationReason(policy, vehicleDetails) {
    const reasons = [];
    
    if (this.matchesVehicleType(policy, vehicleDetails.vehicleType)) {
      reasons.push(`Perfect match for ${vehicleDetails.vehicleType} vehicles`);
    }
    
    if (this.matchesEngineSize(policy, vehicleDetails.engineSize)) {
      reasons.push(`Designed for ${vehicleDetails.engineSize}cc engines`);
    }
    
    if (this.matchesUsage(policy, vehicleDetails.usage)) {
      reasons.push(`Ideal for ${vehicleDetails.usage} use`);
    }

    if (policy.coverageType === 'comprehensive') {
      reasons.push('Comprehensive coverage with maximum protection');
    }

    return reasons.join('. ');
  }

  /**
   * Calculate estimated premium based on vehicle details
   * Note: All premiums are now in Ethiopian Birr (ETB)
   */
  static calculateEstimatedPremium(policy, vehicleDetails) {
    let basePremium = policy.premium || 0;
    const { year, estimatedValue, usage, engineSize } = vehicleDetails;
    if (year) {
      const currentYear = new Date().getFullYear();
      const vehicleAge = currentYear - parseInt(year);
      
      if (vehicleAge <= 2) {
        basePremium *= 1.2;
      } else if (vehicleAge >= 10) {
        basePremium *= 0.8;
      }
    }
    if (estimatedValue) {
      const value = parseFloat(estimatedValue);
      if (value > 2750000) {
        basePremium *= 1.3;
      } else if (value < 550000) {
        basePremium *= 0.7;
      }
    }
    if (usage === 'commercial' || usage === 'taxi') {
      basePremium *= 1.5;
    }
    if (engineSize) {
      const size = parseInt(engineSize);
      if (size > 3000) {
        basePremium *= 1.4;
      } else if (size < 1000) {
        basePremium *= 0.6;
      }
    }

    return Math.round(basePremium);
  }

  /**
   * Get policy requirements based on vehicle details
   */
  static getPolicyRequirements(vehicleDetails) {
    const requirements = {
      mandatory: [],
      recommended: [],
      documents: []
    };

    const { vehicleType, usage, estimatedValue } = vehicleDetails;
    requirements.mandatory.push('Valid driver\'s license');
    requirements.mandatory.push('Vehicle registration certificate');
    requirements.mandatory.push('Vehicle inspection certificate');

    if (usage === 'commercial' || usage === 'taxi') {
      requirements.mandatory.push('Commercial vehicle permit');
      requirements.mandatory.push('Route permit (for public transport)');
    }
    if (parseFloat(estimatedValue) > 1650000) {
      requirements.recommended.push('Comprehensive coverage');
      requirements.recommended.push('Theft protection');
    }

    if (vehicleType === 'motorcycle') {
      requirements.recommended.push('Helmet and safety gear coverage');
    }
    requirements.documents = [
      'Vehicle photos (front, back, sides)',
      'Purchase receipt or invoice',
      'Previous insurance certificate (if any)',
      'Driver\'s license copy',
      'ID card copy'
    ];

    if (usage === 'commercial') {
      requirements.documents.push('Business license');
      requirements.documents.push('Commercial vehicle permit');
    }

    return requirements;
  }

  /**
   * Get vehicle-specific coverage recommendations
   */
  static getCoverageRecommendations(vehicleDetails) {
    const { vehicleType, estimatedValue, year, usage } = vehicleDetails;
    const recommendations = [];

    const currentYear = new Date().getFullYear();
    const vehicleAge = year ? currentYear - parseInt(year) : 0;
    const value = parseFloat(estimatedValue) || 0;
    if (value > 1100000 || vehicleAge <= 5) {
      recommendations.push({
        type: 'Comprehensive Coverage',
        reason: 'High value or new vehicle needs full protection',
        priority: 'high'
      });
    } else if (value > 550000) {
      recommendations.push({
        type: 'Third Party + Fire & Theft',
        reason: 'Good balance of protection and cost',
        priority: 'medium'
      });
    } else {
      recommendations.push({
        type: 'Third Party Only',
        reason: 'Cost-effective basic coverage',
        priority: 'low'
      });
    }
    if (usage === 'commercial') {
      recommendations.push({
        type: 'Business Interruption',
        reason: 'Protect your income during repairs',
        priority: 'high'
      });
    }

    if (vehicleType === 'motorcycle') {
      recommendations.push({
        type: 'Personal Accident Cover',
        reason: 'Enhanced protection for motorcycle riders',
        priority: 'high'
      });
    }

    return recommendations;
  }
}