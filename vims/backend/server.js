import { fileURLToPath } from "url";
import { dirname } from "path";
import path from "path";
import dotenv from "dotenv";
import connectDB from "./config/db.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const shouldLoadEnv = !process.env.CHAPA_SECRET_KEY && !process.env.MONGO_URI && !process.env.EMAIL_USER;
if (shouldLoadEnv) {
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
} else {
  console.log('🔍 .env variables already loaded by external bootstrap');
}

import express from "express";
import cors from "cors";
import fs from "fs";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";
import { createServer } from "http";

const app = express();
const server = createServer(app);
let io = null;
try {
  const { Server } = await import("socket.io");
  io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || "http://localhost:3000",
      methods: ["GET", "POST"]
    }
  });
  global.io = io;
  console.log("✅ Socket.IO initialized");
} catch (error) {
  console.log("⚠️ Socket.IO not available, continuing without real-time features");
}
connectDB();
app.use(express.json({ limit: "20mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With"
  ]
}));
app.use((req, res, next) => {
  console.log(`➡️ ${req.method} ${req.originalUrl}`);
  next();
});
try {
  const { sanitizeInput } = await import("./middleware/securityMiddleware.js");
  const { trackAPIRequest, performanceMonitor } = await import("./middleware/analyticsMiddleware.js");
  
  app.use(sanitizeInput);
  app.use(performanceMonitor);
  app.use(trackAPIRequest);
  console.log("✅ Advanced middleware loaded");
} catch (error) {
  console.log("⚠️ Advanced middleware not available, using basic setup");
}
// Enhanced static file serving with proper CORS and caching
app.use("/uploads", express.static(path.join(process.cwd(), "uploads"), {
  setHeaders: (res, filePath) => {
    // Set CORS headers for file access
    res.setHeader('Access-Control-Allow-Origin', process.env.FRONTEND_URL || 'http://localhost:3000');
    res.setHeader('Access-Control-Allow-Methods', 'GET');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    
    // Set appropriate content type based on file extension
    const ext = path.extname(filePath).toLowerCase();
    if (['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.tiff'].includes(ext)) {
      res.setHeader('Content-Type', `image/${ext.substring(1)}`);
    } else if (['.mp4', '.avi', '.mov', '.wmv', '.flv', '.webm', '.mkv'].includes(ext)) {
      res.setHeader('Content-Type', `video/${ext.substring(1)}`);
    } else if (['.mp3', '.wav', '.ogg', '.m4a'].includes(ext)) {
      res.setHeader('Content-Type', `audio/${ext.substring(1)}`);
    } else if (ext === '.pdf') {
      res.setHeader('Content-Type', 'application/pdf');
    }
    
    // Set cache headers for better performance
    res.setHeader('Cache-Control', 'public, max-age=86400'); // 24 hours
  }
}));

// Additional static file routes for different upload directories
app.use("/uploads/accident-reports", express.static(path.join(process.cwd(), "uploads", "accident-reports")));
app.use("/uploads/accidents", express.static(path.join(process.cwd(), "uploads", "accidents")));
app.use("/uploads/claims", express.static(path.join(process.cwd(), "uploads", "claims")));
app.use("/uploads/contracts", express.static(path.join(process.cwd(), "uploads", "contracts")));
app.use("/uploads/avatars", express.static(path.join(process.cwd(), "uploads", "avatars")));

// File existence check endpoint for debugging
app.get("/api/files/check/:folder/:filename", (req, res) => {
  const { folder, filename } = req.params;
  const filePath = path.join(process.cwd(), "uploads", folder, filename);
  
  try {
    const exists = fs.existsSync(filePath);
    const stats = exists ? fs.statSync(filePath) : null;
    
    res.json({
      exists,
      path: filePath,
      size: stats?.size || 0,
      modified: stats?.mtime || null,
      url: `${req.protocol}://${req.get('host')}/uploads/${folder}/${filename}`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
import authRoutes from "./routes/authRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import staffRoutes from "./routes/staffRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import complaintRoutes from "./routes/complaintRoutes.js";
import noticeRoutes from "./routes/noticeRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import payoutRoutes from "./routes/payoutRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import documentRoutes from "./routes/documentRoutes.js";
import accidentReportRoutes from "./routes/accidentReportRoutes.js";
import contractRoutes from "./routes/contractRoutes.js";
import statsRoutes from "./routes/statsRoutes.js";
import policyRoutes from "./routes/policyRoutes.js";
import paymentReminderRoutes from "./routes/paymentReminderRoutes.js";
// import contractRenewalRoutes from "./routes/contractRenewalRoutes.js";
import chapaPaymentRoutes from "./routes/chapaPaymentRoutes.js";
import paymentWorkflowRoutes from "./routes/paymentWorkflowRoutes.js";
import receiptRoutes from "./routes/receiptRoutes.js";
import systemStatsRoutes from "./routes/systemStatsRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import compensationPaymentRoutes from "./routes/compensationPaymentRoutes.js";
import chapaTestRoutes from "./routes/chapaTestRoutes.js";

import { sendPasswordResetToken, passwordReset } from "./controllers/authController.js";
import { getPublicUsersSummary } from "./controllers/userController.js";
app.use("/api/auth", authRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/admin", adminRoutes);
app.get("/api/users/summary", getPublicUsersSummary);
app.use("/api/users", userRoutes);
app.use("/api/stats", statsRoutes);
app.get("/api/policies/templates", async (req, res) => {
  try {
    const { getPolicies } = await import("./controllers/policyController.js");
    await getPolicies(req, res);
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch policies" });
  }
});

app.post("/api/policies/recommend", async (req, res) => {
  try {
    const { getRecommendedPolicies } = await import("./controllers/policyController.js");
    await getRecommendedPolicies(req, res);
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to get recommendations" });
  }
});
app.use("/api/payments", paymentRoutes);
app.use("/api/receipts", receiptRoutes);
app.use("/api/payouts", payoutRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/notices", noticeRoutes);
app.use("/api/policies", policyRoutes);
app.use("/api/payment-reminders", paymentReminderRoutes);
// app.use("/api/contracts", contractRenewalRoutes);
app.use("/api/payments/chapa", chapaPaymentRoutes);
app.use("/api/payment-workflow", paymentWorkflowRoutes);
app.use("/api/system", systemStatsRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/compensation-payments", compensationPaymentRoutes);
app.use("/api/chapa-test", chapaTestRoutes);
try {
  app.use("/api/analytics", analyticsRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/documents", documentRoutes);
  app.use("/api/claims", accidentReportRoutes);
  app.use("/api/contracts", contractRoutes);
  console.log("✅ Advanced routes loaded");
} catch (error) {
  console.log("⚠️ Advanced routes not available");
}
try {
  const { specs, swaggerUi } = await import("./config/swagger.js");
  if (process.env.NODE_ENV !== 'production') {
    app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(specs, {
      explorer: true,
      customCss: '.swagger-ui .topbar { display: none }',
      customSiteTitle: 'VIMS API Documentation'
    }));
    console.log("✅ API Documentation available at /api/docs");
  }
} catch (error) {
  console.log("⚠️ API Documentation not available");
}

app.get("/api/debug/token", (req, res) => {
  const getToken = () => {
    if (req.headers.authorization?.startsWith("Bearer "))
      return req.headers.authorization.replace("Bearer ", "");
    return req.cookies?.authToken || req.query?.token || null;
  };

  const token = getToken();
  if (!token) return res.json({ success: false, message: "No token found" });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    res.json({ success: true, decoded });
  } catch (err) {
    res.json({ success: false, message: err.message });
  }
});
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Server running",
    time: new Date().toISOString(),
  });
});
if (process.env.NODE_ENV === "production") {
  const frontendPath = path.join(__dirname, "../frontend/build");
  app.use(express.static(frontendPath));

  app.get("*", (req, res) => {
    res.sendFile(path.join(frontendPath, "index.html"));
  });
} else {
  console.log("💻 Development: BE 5000 / FE 3000");
}
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    path: req.originalUrl,
  });
});
app.use((err, req, res, next) => {
  const status = err.statusCode || 500;
  console.error("❌ ========== GLOBAL ERROR HANDLER ==========");
  console.error("❌ ERROR:", err.message);
  console.error("❌ ERROR NAME:", err.name);
  console.error("❌ ERROR STACK:", err.stack);
  console.error("❌ REQUEST:", req.method, req.originalUrl);
  console.error("❌ ========== END ERROR ==========");

  // Ensure we always send a response
  if (!res.headersSent) {
    res.status(status).json({
      success: false,
      message: err.message || 'An unexpected error occurred',
      error: err.name || 'ServerError',
      stack: process.env.NODE_ENV === "production" ? null : err.stack,
    });
  }
});
if (io) {
  io.on('connection', (socket) => {
    console.log('User connected to socket:', socket.id);
    socket.on('join_user_room', (userId) => {
      socket.join(`user_${userId}`);
      console.log('User joined notification room:', userId);
    });
    socket.on('disconnect', () => {
      console.log('User disconnected from socket:', socket.id);
    });
  });
}
try {
  const NotificationService = (await import("./services/NotificationService.js")).default;
  const AnalyticsService = (await import("./services/AnalyticsService.js")).default;
  const ContractRenewalJobs = (await import("./jobs/contractRenewalJobs.js")).default;
  
  // Initialize and start contract renewal background jobs
  try {
    ContractRenewalJobs.initialize();
    ContractRenewalJobs.start();
    console.log("✅ Contract Renewal System initialized and started");
  } catch (error) {
    console.error("❌ Failed to initialize Contract Renewal System:", error);
  }
  
  setInterval(async () => {
    try {
      await NotificationService.processPendingNotifications();
    } catch (error) {
      console.error('Background notification processing failed:', error.message);
    }
  }, 5 * 60 * 1000);
  setInterval(async () => {
    try {
      await NotificationService.cleanupExpiredNotifications();
      await AnalyticsService.cleanupOldData();
    } catch (error) {
      console.error('Background cleanup failed:', error.message);
    }
  }, 24 * 60 * 60 * 1000);

  console.log("✅ Background tasks initialized");
} catch (error) {
  console.log("⚠️ Background tasks not available");
}
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  server.close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});

const DEFAULT_PORT = parseInt(process.env.PORT, 10) || 5000;
let PORT = DEFAULT_PORT;

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use.`);
    if (PORT === DEFAULT_PORT) {
      const fallbackPort = DEFAULT_PORT + 1;
      console.log(`🔁 Attempting to start on port ${fallbackPort} instead...`);
      PORT = fallbackPort;
      server.listen(PORT);
      return;
    }
    console.error(`❌ Failed to bind to fallback port ${PORT}. Please stop the process using this port or set a different PORT.`);
    process.exit(1);
  }
  console.error('❌ Server error:', error);
});

server.listen(PORT, () => {
  console.log(`🚀 VIMS Server running on port ${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/api/docs`);
  console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`💻 Development: Backend ${PORT} / Frontend 3000`);
});
