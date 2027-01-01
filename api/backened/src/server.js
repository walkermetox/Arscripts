
require("dotenv").config();

const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const accountRoutes = require("./routes/account");

const app = express();
const PORT = process.env.PORT || 3000;

// Validate essential configuration
const requiredEnv = [
    "DISCORD_CLIENT_ID",
    "DISCORD_CLIENT_SECRET",
    "DISCORD_REDIRECT_URI",
    "SESSION_SECRET",
    "FRONTEND_URL"
];

for (const key of requiredEnv) {
    if (!process.env[key]) {
        console.error(`Missing environment variable: ${key}`);
        process.exit(1);
    }
}

// Middleware
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type"]
}));

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        service: "Arscripts API",
        status: "online"
    });
});

// Discord authentication
app.use("/api/auth", authRoutes);

// Protected account information
app.use("/api/account", accountRoutes);

// Unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: "Endpoint not found"
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error("API error:", err.message);

    res.status(500).json({
        success: false,
        error: "Internal server error"
    });
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Arscripts API running on port ${PORT}`);
});
