import express from 'express';
import axios from 'axios';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

/**
 * Test Chapa API connection (Admin only)
 */
router.get('/test-chapa', protect, adminOnly, async (req, res) => {
  try {
    const CHAPA_SECRET_KEY = process.env.CHAPA_SECRET_KEY;
    const CHAPA_BASE_URL = process.env.CHAPA_BASE_URL || 'https://api.chapa.co/v1';

    console.log('🧪 Testing Chapa connection...');
    console.log('Secret Key configured:', !!CHAPA_SECRET_KEY);
    console.log('Secret Key (first 20 chars):', CHAPA_SECRET_KEY?.substring(0, 20) + '...');
    console.log('Base URL:', CHAPA_BASE_URL);

    if (!CHAPA_SECRET_KEY) {
      return res.status(500).json({
        success: false,
        message: 'CHAPA_SECRET_KEY not configured'
      });
    }

    // Test payload
    const txRef = `TEST-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const testPayload = {
      amount: 100,
      currency: 'ETB',
      email: 'testuser@gmail.com',
      first_name: 'Test',
      last_name: 'User',
      phone_number: '0911234567',
      tx_ref: txRef,
      callback_url: `${process.env.BACKEND_URL}/api/compensation-payments/chapa/callback`,
      return_url: `${process.env.FRONTEND_URL}/payment-success`,
      customization: {
        title: 'Test Payment',
        description: 'Testing Chapa integration'
      }
    };

    console.log('📤 Sending test request to Chapa...');

    const chapaResponse = await axios.post(
      `${CHAPA_BASE_URL}/transaction/initialize`,
      testPayload,
      {
        headers: {
          'Authorization': `Bearer ${CHAPA_SECRET_KEY}`,
          'Content-Type': 'application/json'
        },
        timeout: 30000
      }
    );

    console.log('✅ Chapa response:', chapaResponse.data);

    return res.status(200).json({
      success: true,
      message: 'Chapa connection successful',
      data: {
        status: chapaResponse.data.status,
        checkoutUrl: chapaResponse.data.data?.checkout_url,
        txRef: txRef
      }
    });

  } catch (error) {
    console.error('❌ Chapa test failed:', error.message);
    console.error('Response status:', error.response?.status);
    console.error('Response data:', error.response?.data);

    return res.status(500).json({
      success: false,
      message: 'Chapa connection failed',
      error: {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data
      }
    });
  }
});

export default router;
