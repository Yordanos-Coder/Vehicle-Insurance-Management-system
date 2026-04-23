import crypto from 'node:crypto';

const CHAPA_BASE_URL = process.env.CHAPA_BASE_URL || 'https://api.chapa.co/v1';
const CHAPA_SECRET_KEY = process.env.CHAPA_SECRET_KEY;
const CHAPA_WEBHOOK_SECRET = process.env.CHAPA_WEBHOOK_SECRET || null;

const DEFAULT_TIMEOUT = 30000;
const MAX_RETRIES = 2;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildHeaders(extra = {}) {
  if (!CHAPA_SECRET_KEY) {
  }

  return {
    'Content-Type': 'application/json',
    ...(CHAPA_SECRET_KEY ? { Authorization: `Bearer ${CHAPA_SECRET_KEY}` } : {}),
    ...extra,
  };
}
async function chapaFetch(path, options = {}) {
  const url = `${CHAPA_BASE_URL}${path}`;
  const timeout = options.timeout || DEFAULT_TIMEOUT;
  const maxRetries = typeof options.retries === 'number' ? options.retries : MAX_RETRIES;

  let attempt = 0;
  let lastErr;

  while (attempt <= maxRetries) {
    attempt += 1;
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);

    try {
      const res = await fetch(url, {
        method: options.method || 'GET',
        headers: buildHeaders(options.headers || {}),
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });
      clearTimeout(id);

      let data;
      try {
        data = await res.json();
      } catch (e) {
        const text = await res.text();
        data = { raw: text };
      }

      if (!res.ok) {
        const message = data?.message || `HTTP ${res.status}`;
        const err = new Error(message);
        err.status = res.status;
        err.data = data;
        throw err;
      }

      return data;
    } catch (err) {
      clearTimeout(id);
      lastErr = err;

      const isLast = attempt > maxRetries;
      if (isLast) break;

      const backoff = 200 * Math.pow(2, attempt - 1);
      await sleep(backoff);
    }
  }

  console.error('Chapa fetch failed after retries:', lastErr?.message || lastErr);
  throw lastErr;
}
function normalizeInitResponse(response) {
  if (!response) return { success: false, message: 'No response from Chapa' };

  if (response.status === 'success' && response.data) {
    return {
      success: true,
      checkout_url: response.data.checkout_url,
      tx_ref: response.data.tx_ref || response.data.tx_ref,
      raw: response,
    };
  }
  if (response.data && response.data.checkout_url) {
    return { success: true, checkout_url: response.data.checkout_url, tx_ref: response.data.tx_ref, raw: response };
  }

  return { success: false, message: response.message || 'Unknown Chapa response', raw: response };
}
export const generateChapaPaymentUrl = async (paymentData) => {

  if (!CHAPA_SECRET_KEY) {

    if (process.env.NODE_ENV !== 'development') {
      throw new Error('Missing CHAPA_SECRET_KEY in environment');
    }
    const devTxRef = paymentData?.tx_ref || `dev-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    return {
      success: true,
      checkout_url: `${clientUrl}/payment/mock-checkout?tx_ref=${encodeURIComponent(devTxRef)}`,
      tx_ref: devTxRef,
      raw: { dev: true },
    };
  }

  try {
    const response = await chapaFetch('/transaction/initialize', { method: 'POST', body: paymentData });
    const normalized = normalizeInitResponse(response);
    if (!normalized.success) {
      throw new Error(normalized.message || 'Failed to initialize payment');
    }
    return normalized;
  } catch (error) {
    console.error('Chapa API Error (initialize):', error?.data || error?.message || error);
    throw error;
  }
};
export const verifyChapaTransaction = async (transactionRef) => {
  if (!CHAPA_SECRET_KEY) {
    throw new Error('Missing CHAPA_SECRET_KEY in environment');
  }

  if (!transactionRef) throw new Error('Missing transaction reference');

  try {
    const response = await chapaFetch(`/transaction/verify/${transactionRef}`);
    return response;
  } catch (error) {
    console.error('Chapa Verification Error:', error?.data || error?.message || error);
    throw error;
  }
};
export const generateTransactionRef = () => {
  return `insure-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};
export const verifyWebhookSignature = (rawBody, signatureHeader) => {
  if (!CHAPA_WEBHOOK_SECRET) {

    return false;
  }

  if (!signatureHeader) return false;

  try {
    const payload = typeof rawBody === 'string' ? rawBody : Buffer.isBuffer(rawBody) ? rawBody : JSON.stringify(rawBody);
    const hmac = crypto.createHmac('sha256', CHAPA_WEBHOOK_SECRET).update(payload).digest('hex');
    const sigBuf = Buffer.from(signatureHeader, 'hex');
    const hmacBuf = Buffer.from(hmac, 'hex');
    if (sigBuf.length !== hmacBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, hmacBuf);
  } catch (e) {
    console.error('Webhook signature verification error:', e?.message || e);
    return false;
  }
};