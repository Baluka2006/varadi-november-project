const path = require("path");
const dotenv = require("dotenv");
const express = require("express");


dotenv.config({ path: path.resolve(__dirname, "../../.env") });
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config();

const authRouter = require("./routes/authorization");
const lessonsRouter = require("./routes/lessons");
const adminRouter = require("./routes/admin");

const app = express();
const PROJECT_NAME = process.env.PROJECT_NAME || "fullstack";
const PORT = process.env.BACKEND_PORT || process.env.PORT || 3000;
const FRONTEND_PORT = process.env.FRONTEND_PORT || 5173;

if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);


const allowedOrigins = [
  `http://localhost:${FRONTEND_PORT}`,
  `http://127.0.0.1:${FRONTEND_PORT}`,
  process.env.CORS_ORIGIN,
].filter(Boolean);


let corsMiddleware;
try {
  const cors = require("cors");
  corsMiddleware = cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  });
} catch {
  
  corsMiddleware = (req, res, next) => {
    const origin = req.headers.origin;
    if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
      if (origin) {
        res.setHeader("Access-Control-Allow-Origin", origin);
      } else {
        res.setHeader("Access-Control-Allow-Origin", "*");
      }
      res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, DELETE, OPTIONS, PATCH"
      );
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
      res.setHeader("Access-Control-Allow-Credentials", "true");
    }

    if (req.method === "OPTIONS") {
      return res.sendStatus(204);
    }
    next();
  };
}

app.use(corsMiddleware);
app.use(express.json());


app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    projectName: PROJECT_NAME,
    message: "Express API is healthy and operational",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    backendPort: PORT,
    frontendPort: FRONTEND_PORT,
    corsAllowedOrigins: allowedOrigins,
  });
});


app.use("/api", authRouter);
app.use("/api", lessonsRouter);
app.use("/api/admin", adminRouter);


app.use((err, req, res, next) => {
  console.error("[SERVER ERROR]", err);
  res.status(500).json({
    error: "Váratlan szerverhiba történt.",
  });
});

app.listen(PORT, () => {
  console.log(`==============================================`);
  console.log(`🚀 [${PROJECT_NAME}] Express API running on http://localhost:${PORT}`);
  console.log(`🌐 CORS enabled for Frontend Port: ${FRONTEND_PORT}`);
  console.log(`🩺 Health check: http://localhost:${PORT}/api/health`);
  console.log(`==============================================`);
});
