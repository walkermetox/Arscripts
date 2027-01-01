
const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));

// Website CORS configuration
app.use((req, res, next) => {
    const allowedOrigins = [
        "https://arscripts.space",
        "https://www.arscripts.space"
    ];

    const origin = req.headers.origin;

    if (allowedOrigins.includes(origin)) {
        res.setHeader("Access-Control-Allow-Origin", origin);
    }

    res.setHeader(
        "Access-Control-Allow-Methods",
        "GET, POST, OPTIONS"
    );

    res.setHeader(
        "Access-Control-Allow-Headers",
        "Content-Type, X-API-Key"
    );

    if (req.method === "OPTIONS") {
        return res.sendStatus(204);
    }

    next();
});

// API authentication middleware
function authenticate(req, res, next) {
    const apiKey = process.env.BOT_API_KEY;
    const providedKey = req.headers["x-api-key"];

    if (!apiKey) {
        return res.status(503).json({
            success: false,
            error: "API authentication is not configured"
        });
    }

    if (!providedKey || providedKey !== apiKey) {
        return res.status(401).json({
            success: false,
            error: "Unauthorized"
        });
    }

    next();
}

// Public health endpoint
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        service: "Arscripts API",
        status: "online"
    });
});

// Protected test endpoint
app.get("/api/test", authenticate, (req, res) => {
    res.json({
        success: true,
        message: "API authentication successful"
    });
});

// Unknown routes
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: "Endpoint not found"
    });
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Arscripts API running on port ${PORT}`);
});
