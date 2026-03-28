import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import connectDB from "./config/database";
import authRoutes from "./routes/auth";
import adminRoutes from "./routes/admin";
import managerRoutes from "./routes/manager";
import userRoutes from "./routes/user";
import reportRoutes from "./routes/reports";
import reportConfigRoutes from "./routes/reportConfig";
import { authenticateToken, authorizeRole } from "./middleware/auth";
import { getManagers, getUsers, createManager, createUser, updateManagerStatus, updateUserStatus } from "./controllers/adminController";

dotenv.config();

console.log('[SERVER] Starting backend server initialization...');

const app = express();

connectDB();

console.log('[SERVER] Database connection initiated');

app.use(cors({
  origin: "http://localhost:3000",
  credentials: true
}));
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));

console.log('[SERVER] Middleware configured');

// Request logging middleware - log body for auth routes
app.use((req, res, next) => {
  if (req.path === '/api/auth/login' || req.path === '/api/auth/admin/signup') {
    console.log(`[REQUEST] ${req.method} ${req.path}`);
    console.log(`[REQUEST] Body:`, req.body);
  }
  next();
});

// Mount API routes under /api to match frontend requests
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/user", userRoutes);

console.log('[SERVER] Admin routes mounted at /api/admin');
console.log('[SERVER] User routes mounted at /api/user');

// Explicit admin endpoints for /api/managers and /api/users (must be before managerRoutes to avoid role conflict)
app.get('/api/managers', authenticateToken, authorizeRole(['admin']), getManagers);
app.post('/api/managers', authenticateToken, authorizeRole(['admin']), createManager);
app.put('/api/managers/:id/status', authenticateToken, authorizeRole(['admin']), updateManagerStatus);

app.get('/api/users', authenticateToken, authorizeRole(['admin']), getUsers);
app.post('/api/users', authenticateToken, authorizeRole(['admin']), createUser);
app.put('/api/users/:id/status', authenticateToken, authorizeRole(['admin']), updateUserStatus);

console.log('[SERVER] Explicit admin endpoints registered');


// Manager-specific routes under unique /api/manager base path
app.use("/api/manager", managerRoutes);
app.use("/api/manager/report-config", reportConfigRoutes);
app.use("/api/reports", reportRoutes);

app.get("/", (req, res) => {
  res.send("API running");
});

app.listen(5000, () => {
  console.log('[SERVER] ✅ Server running on port 5000');
});