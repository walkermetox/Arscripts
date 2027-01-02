
require("dotenv").config();

const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");

const authRoutes = require("./routes/auth");
const accountRoutes = require("./routes/account");

const app = express();
const PORT = process.env.PORT || 3000;

// Repository root: api/backend/src -> repository root
const FRONTEND_ROOT = path.resolve(__dirname, "../../..");

const allowedOrigins = [
    "https://arscripts.space",
    "https://www.arscripts.space"
];

app.set("trust proxy", 1);

app.use(helmet());

app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(new Error("Origin not allowed by CORS."));
    },
    credentials: true
}));

app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

// API rate limiting
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-7",
    legacyHeaders: false
});

app.use("/api", apiLimiter);

// Health check
app.get("/health", (req, res) => {
    res.json({ status: "ok" });
});

// Existing authentication and account routes
app.use("/api/auth", authRoutes);
app.use("/api/account", accountRoutes);

// Detect common wget requests to protected frontend paths
app.use((req, res, next) => {
    const protectedPath =
        req.path === "/login" ||
        req.path.startsWith("/login/") ||
        req.path === "/dashboard" ||
        req.path.startsWith("/dashboard/");

    if (!protectedPath) {
        return next();
    }

    const userAgent = req.get("user-agent") || "";

    if (/\bwget\b/i.test(userAgent)) {
        return res.redirect(302, "https://arscripts.space/");
    }

    next();
});

// Frontend HTML routes
app.get("/", (req, res) => {
    res.sendFile(path.join(FRONTEND_ROOT, "index.html"));
});

app.get(["/login", "/login/"], (req, res) => {
    res.sendFile(path.join(FRONTEND_ROOT, "login/index.html"));
});

app.get(["/dashboard", "/dashboard/"], (req, res) => {
    res.sendFile(path.join(FRONTEND_ROOT, "dashboard/index.html"));
});

// Only expose required frontend asset directories.
// Do not expose the entire repository through express.static().
app.use(
    "/login/css",
    express.static(path.join(FRONTEND_ROOT, "login/css"), {
        dotfiles: "deny",
        index: false
    })
);

app.use(
    "/dashboard/css",
    express.static(path.join(FRONTEND_ROOT, "dashboard/css"), {
        dotfiles: "deny",
        index: false
    })
);

app.use(
    "/dashboard/js",
    express.static(path.join(FRONTEND_ROOT, "dashboard/js"), {
        dotfiles: "deny",
        index: false
    })
);

// Not found
app.use((req, res) => {
    res.status(404).json({ error: "Route not found." });
});

// Error handler
app.use((err, req, res, next) => {
    console.error("Server error:", err.message);
    res.status(500).json({ error: "Internal server error." });
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Arscripts server running on port ${PORT}`);
});
