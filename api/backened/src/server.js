require("dotenv").config();

const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");
const crypto = require("crypto");
const pool = require("./database/connection");

const authRoutes = require("./routes/auth");
const accountRoutes = require("./routes/account");

const app = express();
const PORT = process.env.PORT || 3000;

const allowedOrigins = [
    "https://arscripts.space",
    "https://www.arscripts.space"
];

if (process.env.DISCORD_REDIRECT_URI) {
    allowedOrigins.push(new URL(process.env.DISCORD_REDIRECT_URI).origin);
}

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

const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-7",
    legacyHeaders: false
});

app.use("/api", apiLimiter);

app.get("/health", (req, res) => {
    res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/account", accountRoutes);

// Only send dashboard files to logged-in users
async function requirePageLogin(req, res, next) {
    res.set("Cache-Control", "no-store");

    try {
        const token = req.cookies.arscripts_session;

        if (token) {
            const hash = crypto
                .createHash("sha256")
                .update(token)
                .digest("hex");

            const result = await pool.query(
                `SELECT 1 FROM sessions
                 WHERE token_hash = $1
                   AND revoked_at IS NULL
                   AND expires_at > NOW()`,
                [hash]
            );

            if (result.rows.length) return next();
        }

        return res.redirect(process.env.FRONTEND_URL);
    } catch (error) {
        return next(error);
    }
}

app.use("/dashboard", requirePageLogin,
    express.static(path.join(__dirname, "dashboard")));

app.use((req, res) => {
    res.status(404).json({ error: "Route not found." });
});

app.use((err, req, res, next) => {
    console.error("Server error:", err.message);
    res.status(500).json({ error: "Internal server error." });
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Arscripts API running on port ${PORT}`);
});
