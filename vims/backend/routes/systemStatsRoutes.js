import express from 'express';
import { getSystemStatistics, getDetailedAnalytics } from '../controllers/systemStatsController.js';

const router = express.Router();

/**
 * @swagger
 * /api/system/statistics:
 *   get:
 *     summary: Get system statistics
 *     description: Retrieve real-time system statistics including user counts, contracts, payments, etc.
 *     tags: [System Statistics]
 *     responses:
 *       200:
 *         description: System statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     mainStats:
 *                       type: object
 *                       properties:
 *                         happyCustomers:
 *                           type: number
 *                         vehiclesInsured:
 *                           type: number
 *                         claimsProcessed:
 *                           type: number
 *                         customerSatisfaction:
 *                           type: string
 *       500:
 *         description: Server error
 */
router.get('/statistics', getSystemStatistics);

/**
 * @swagger
 * /api/system/analytics:
 *   get:
 *     summary: Get detailed analytics
 *     description: Retrieve detailed analytics including trends and distributions
 *     tags: [System Statistics]
 *     responses:
 *       200:
 *         description: Analytics retrieved successfully
 *       500:
 *         description: Server error
 */
router.get('/analytics', getDetailedAnalytics);

export default router;