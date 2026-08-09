import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.resolve(__dirname, '.env');
console.log('🔍 Loading .env from:', envPath);
const result = dotenv.config({ path: envPath });

if (result.error) {
  console.error('❌ Error loading .env file:', result.error);
} else {
  console.log('✅ .env file loaded successfully');
  console.log('🔍 CHAPA_SECRET_KEY exists:', !!process.env.CHAPA_SECRET_KEY);
  console.log('🔍 CHAPA_PUBLIC_KEY exists:', !!process.env.CHAPA_PUBLIC_KEY);
  console.log('🔍 EMAIL_USER exists:', !!process.env.EMAIL_USER);
  console.log('🔍 EMAIL_PASS exists:', !!process.env.EMAIL_PASS);
  console.log('🔍 MONGO_URI exists:', !!process.env.MONGO_URI);
}

try {
  await import('./server.js');
} catch (error) {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
}
