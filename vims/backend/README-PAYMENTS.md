Payment system - local test instructions

Required environment variables
- CHAPA_SECRET_KEY: your Chapa secret key (required to call Chapa API)
- SERVER_URL: public URL or http://localhost:5000 for local testing
- CLIENT_URL: frontend URL (e.g., http://localhost:3000)
- (Optional) CHAPA_WEBHOOK_SECRET: a secret used to HMAC-sign webhook payloads. If set, the server will require the signature header `x-chapa-signature`.

1) Start backend

PowerShell:
```powershell
cd 'C:\Users\tmirt\OneDrive\Desktop\myp0\vims\backend'
npm run dev
```

2) Initialize payment (authenticated)
- Replace <TOKEN> with a valid JWT for the customer, and <POLICY_ID> with the policy id.

PowerShell (curl style using Invoke-RestMethod):
```powershell
$body = @{ policyId = '<POLICY_ID>'; paymentType = 'premium_payment' } | ConvertTo-Json
Invoke-RestMethod -Method POST -Uri 'http://localhost:5000/api/payments/initialize' -Headers @{ Authorization = 'Bearer <TOKEN>'; 'Content-Type' = 'application/json' } -Body $body
```

Response (success) will contain:
- data.paymentUrl: the checkout URL to redirect the user to
- data.paymentId: the Payment document id
- data.transactionReference: the server-side tx_ref used

3) Simulate Chapa verify redirect (GET)
- If Chapa redirects to your `SERVER_URL/api/payments/verify`, simulate by visiting:

```
http://localhost:5000/api/payments/verify?tx_ref=<TRANSACTION_REF>&status=success
```

4) Simulate Chapa webhook (POST)
- If you set `CHAPA_WEBHOOK_SECRET`, compute an HMAC-SHA256 of the JSON body using that secret and set header `x-chapa-signature` to the hex digest.

PowerShell compute signature example (Node one-liner recommended):
```powershell
# Using node to compute signature (replace payload.json with your JSON string)
node -e "const crypto=require('crypto'); const s=crypto.createHmac('sha256', process.env.CHAPA_WEBHOOK_SECRET || 'your_secret').update(JSON.stringify({tx_ref:'tx123',status:'success'})).digest('hex'); console.log(s)"
```

Then post the webhook:
```powershell
$payload = @{ tx_ref = '<TRANSACTION_REF>'; status = 'success' } | ConvertTo-Json
Invoke-RestMethod -Method POST -Uri 'http://localhost:5000/api/payments/webhook' -Headers @{ 'Content-Type' = 'application/json'; 'x-chapa-signature' = '<SIGNATURE_HEX>' } -Body $payload
```

Notes
- The server reserves a Payment document before calling Chapa (idempotency). If the Chapa call fails, the Payment will be left in a Failed or Pending state depending on the failure.
- All Chapa responses (init and verify) are saved into `Payment.metadata.chapaResponse` / `Payment.metadata.chapaVerify` / `Payment.metadata.chapaWebhook` for audit.
- If you enable `CHAPA_WEBHOOK_SECRET`, the server will reject webhooks without a valid signature header.

If you want, I can create a small Postman collection and automated scripts to run these flows.
