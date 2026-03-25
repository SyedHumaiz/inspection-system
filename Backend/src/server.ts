import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import connectDB from "./config/database";
import authRoutes from "./routes/auth";
import adminRoutes from "./routes/admin";
import managerRoutes from "./routes/manager";
import reportRoutes from "./routes/reports";
import { authenticateToken, authorizeRole } from "./middleware/auth";
import { getManagers, getUsers, createManager, createUser, updateManagerStatus, updateUserStatus } from "./controllers/adminController";

dotenv.config();

const app = express();

connectDB();

app.use(cors({
  origin: "http://localhost:3000",
  credentials: true
}));
app.use(cookieParser());
app.use(express.json());

// Mount API routes under /api to match frontend requests
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);

// Explicit admin endpoints for /api/managers and /api/users (must be before managerRoutes to avoid role conflict)
app.get('/api/managers', authenticateToken, authorizeRole(['admin']), getManagers);
app.post('/api/managers', authenticateToken, authorizeRole(['admin']), createManager);
app.put('/api/managers/:id/status', authenticateToken, authorizeRole(['admin']), updateManagerStatus);

app.get('/api/users', authenticateToken, authorizeRole(['admin']), getUsers);
app.post('/api/users', authenticateToken, authorizeRole(['admin']), createUser);
app.put('/api/users/:id/status', authenticateToken, authorizeRole(['admin']), updateUserStatus);

// Manager-specific routes under same /api/managers base path
app.use("/api/managers", managerRoutes);
app.use("/api/reports", reportRoutes);

app.get("/", (req, res) => {
  res.send("API running");
});

app.listen(5000, () => {
  console.log("Server running on port 5000");
});