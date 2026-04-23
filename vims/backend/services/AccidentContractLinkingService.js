/**
 * Accident-Contract Linking Service
 * Automatically links accidents to contracts in a professional way
 */

import AccidentReport from '../models/AccidentReport.js';
import Contract from '../models/Contract.js';
import User from '../models/user.js';

class AccidentContractLinkingService {
  
  /**
   * Find the best matching contract for an accident
   * @param {Object} accident - Accident report document
   * @returns {Object|null} - Best matching contract or null
   */
  async findBestMatchingContract(accident) {
    try {
      const customerId = accident.customerId?._id || accident.customerId;
      
      if (!customerId) {
        console.log('⚠️ No customer ID for accident:', accident._id);
        return null;
      }

      // Get all contracts for this customer
      const contracts = await Contract.find({ customerId })
        .populate('policyId', 'title policyNumber coverageType')
        .sort({ createdAt: -1 });

      if (contracts.length === 0) {
        console.log('❌ No contracts found for customer:', customerId);
        return null;
      }

      console.log(`🔍 Found ${contracts.length} contract(s) for customer`);

      // Scoring system for contract matching
      let bestMatch = null;
      let highestScore = 0;

      for (const contract of contracts) {
        let score = 0;

        // Score 1: Contract status (highest priority)
        if (contract.status === 'active') score += 100;
        else if (contract.status === 'approved') score += 90;
        else if (contract.status === 'payment_completed') score += 50;
        else continue; // Skip inactive contracts

        // Score 2: Vehicle plate number match (very important)
        const accidentPlate = accident.insuredVehicle?.registrationNumber || 
                             accident.primaryVehicle?.plateNumber ||
                             accident.vehicle?.plateNumber;
        
        const contractPlate = contract.vehicle?.plateNumber || 
                             contract.vehicleDetails?.plateNumber;

        if (accidentPlate && contractPlate && accidentPlate === contractPlate) {
          score += 50; // Perfect match!
          console.log('✅ Perfect plate match:', accidentPlate);
        }

        // Score 3: Vehicle make/model match
        const accidentMake = accident.insuredVehicle?.make || accident.primaryVehicle?.make;
        const accidentModel = accident.insuredVehicle?.model || accident.primaryVehicle?.model;
        const contractMake = contract.vehicle?.make || contract.vehicleDetails?.make;
        const contractModel = contract.vehicle?.model || contract.vehicleDetails?.model;

        if (accidentMake && contractMake && accidentMake.toLowerCase() === contractMake.toLowerCase()) {
          score += 10;
        }
        if (accidentModel && contractModel && accidentModel.toLowerCase() === contractModel.toLowerCase()) {
          score += 10;
        }

        // Score 4: Coverage dates (accident should be within coverage period)
        if (contract.coverageDetails?.startDate && contract.coverageDetails?.endDate) {
          const accidentDate = new Date(accident.incidentDate || accident.createdAt);
          const startDate = new Date(contract.coverageDetails.startDate);
          const endDate = new Date(contract.coverageDetails.endDate);

          if (accidentDate >= startDate && accidentDate <= endDate) {
            score += 30; // Accident within coverage period
            console.log('✅ Accident within coverage period');
          }
        }

        // Score 5: Most recent contract (tiebreaker)
        const daysSinceCreation = Math.floor((new Date() - new Date(contract.createdAt)) / (1000 * 60 * 60 * 24));
        score += Math.max(0, 10 - daysSinceCreation); // Newer contracts get higher score

        console.log(`📊 Contract ${contract.contractNumber}: Score ${score}`);

        if (score > highestScore) {
          highestScore = score;
          bestMatch = contract;
        }
      }

      if (bestMatch) {
        console.log(`✅ Best match: ${bestMatch.contractNumber} (Score: ${highestScore})`);
      } else {
        console.log('❌ No suitable contract found');
      }

      return bestMatch;

    } catch (error) {
      console.error('❌ Error finding matching contract:', error);
      return null;
    }
  }

  /**
   * Link a contract to an accident
   * @param {String} accidentId - Accident ID
   * @param {String} contractId - Contract ID
   * @returns {Object} - Updated accident
   */
  async linkContractToAccident(accidentId, contractId) {
    try {
      const accident = await AccidentReport.findByIdAndUpdate(
        accidentId,
        { 
          policyId: contractId,
          contractId: contractId, // Support both field names
          updatedAt: new Date()
        },
        { new: true }
      ).populate('policyId');

      console.log(`✅ Linked contract ${contractId} to accident ${accidentId}`);
      return accident;

    } catch (error) {
      console.error('❌ Error linking contract to accident:', error);
      throw error;
    }
  }

  /**
   * Auto-link contracts to all accidents without contracts
   * @returns {Object} - Statistics about linking operation
   */
  async autoLinkAllAccidents() {
    try {
      console.log('🔄 Starting auto-link process for all accidents...');

      // Find accidents without contracts
      const accidents = await AccidentReport.find({
        $or: [
          { policyId: { $exists: false } },
          { policyId: null },
          { contractId: { $exists: false } },
          { contractId: null }
        ]
      }).populate('customerId', 'fullName email');

      console.log(`📋 Found ${accidents.length} accidents without contracts`);

      const stats = {
        total: accidents.length,
        linked: 0,
        failed: 0,
        noContract: 0
      };

      for (const accident of accidents) {
        try {
          const bestContract = await this.findBestMatchingContract(accident);

          if (bestContract) {
            await this.linkContractToAccident(accident._id, bestContract._id);
            stats.linked++;
            console.log(`✅ ${stats.linked}/${stats.total} - Linked accident ${accident.reportNumber || accident._id.toString().slice(-6)}`);
          } else {
            stats.noContract++;
            console.log(`⚠️ ${stats.noContract}/${stats.total} - No contract for accident ${accident.reportNumber || accident._id.toString().slice(-6)}`);
          }
        } catch (error) {
          stats.failed++;
          console.error(`❌ Failed to link accident ${accident._id}:`, error.message);
        }
      }

      console.log('\n📊 Auto-link Summary:');
      console.log(`   Total accidents: ${stats.total}`);
      console.log(`   ✅ Successfully linked: ${stats.linked}`);
      console.log(`   ⚠️ No contract found: ${stats.noContract}`);
      console.log(`   ❌ Failed: ${stats.failed}`);

      return stats;

    } catch (error) {
      console.error('❌ Error in auto-link process:', error);
      throw error;
    }
  }

  /**
   * Link contract to accident when accident is created
   * @param {Object} accidentData - New accident data
   * @returns {Object} - Accident with linked contract
   */
  async linkContractOnAccidentCreation(accidentData) {
    try {
      // Find best matching contract
      const bestContract = await this.findBestMatchingContract(accidentData);

      if (bestContract) {
        accidentData.policyId = bestContract._id;
        accidentData.contractId = bestContract._id;
        console.log(`✅ Auto-linked contract ${bestContract.contractNumber} to new accident`);
      } else {
        console.log('⚠️ No contract found for new accident');
      }

      return accidentData;

    } catch (error) {
      console.error('❌ Error linking contract on accident creation:', error);
      return accidentData; // Return accident data even if linking fails
    }
  }

  /**
   * Get contract linking status for an accident
   * @param {String} accidentId - Accident ID
   * @returns {Object} - Linking status and suggestions
   */
  async getContractLinkingStatus(accidentId) {
    try {
      const accident = await AccidentReport.findById(accidentId)
        .populate('customerId', 'fullName email')
        .populate('policyId');

      if (!accident) {
        return {
          status: 'error',
          message: 'Accident not found'
        };
      }

      if (accident.policyId) {
        return {
          status: 'linked',
          message: 'Contract already linked',
          contract: accident.policyId
        };
      }

      // Find potential contracts
      const bestContract = await this.findBestMatchingContract(accident);

      if (bestContract) {
        return {
          status: 'available',
          message: 'Contract available for linking',
          suggestedContract: bestContract,
          canAutoLink: true
        };
      }

      return {
        status: 'no_contract',
        message: 'No suitable contract found for this customer',
        canAutoLink: false
      };

    } catch (error) {
      console.error('❌ Error getting contract linking status:', error);
      return {
        status: 'error',
        message: error.message
      };
    }
  }
}

export default new AccidentContractLinkingService();
