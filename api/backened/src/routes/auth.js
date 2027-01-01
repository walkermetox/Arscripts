
const express = require("express");
const crypto = require("crypto");
const pool = require("../database/connection");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

const SESSION_COOKIE = "arscripts_session";
const STATE_COOKIE = "discord_oauth_state";
const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
};

function hashToken(token) {
    return crypto.createHash("sha256").update(token).digest("hex");
}

function getFrontendUrl() {
    return process.env.FRONTEND_URL;
}

function isConfigured() {
    return (
        process.env.DISCORD_CLIENT_ID &&
        process.env.DISCORD_CLIENT_SECRET &&
        process.env.DISCORD_REDIRECT_URI &&
        process.env.FRONTEND_URL
    );
}

// Start Discord OAuth2 login
router.get("/discord", (req, res) => {
    if (!isConfigured()) {
        return res.status(500).send("OAuth configuration is incomplete.");
    }

    const state = crypto.randomBytes(32).toString("hex");

    res.cookie(STATE_COOKIE, state, {
        ...cookieOptions,
        maxAge: 10 * 60 * 1000
    });

    const params = new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID,
        redirect_uri: process.env.DISCORD_REDIRECT_URI,
        response_type: "code",
        scope: "identify",
        state
    });

    return res.redirect(
        `https://discord.com/oauth2/authorize?${params.toString()}`
    );
});

// Discord OAuth2 callback
router.get("/callback", async (req, res) => {
    try {
        if (!isConfigured()) {
            return res.status(500).send("OAuth configuration is incomplete.");
        }

        const { code, state } = req.query;
        const savedState = req.cookies[STATE_COOKIE];

        res.clearCookie(STATE_COOKIE, cookieOptions);

        if (
            typeof code !== "string" ||
            typeof state !== "string" ||
            typeof savedState !== "string" ||
            state.length !== savedState.length ||
            !crypto.timingSafeEqual(
                Buffer.from(state),
                Buffer.from(savedState)
            )
        ) {
            return res.status(400).send("Invalid OAuth state.");
        }

        const tokenResponse = await fetch(
            "https://discord.com/api/oauth2/token",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams({
                    client_id: process.env.DISCORD_CLIENT_ID,
                    client_secret: process.env.DISCORD_CLIENT_SECRET,
                    grant_type: "authorization_code",
                    code,
                    redirect_uri: process.env.DISCORD_REDIRECT_URI
                })
            }
        );

        if (!tokenResponse.ok) {
            return res.status(401).send("Discord authentication failed.");
        }

        const tokenData = await tokenResponse.json();

        const userResponse = await fetch(
            "https://discord.com/api/users/@me",
            {
                headers: {
                    Authorization: `Bearer ${tokenData.access_token}`
                }
            }
        );

        if (!userResponse.ok) {
            return res.status(401).send("Unable to retrieve Discord account.");
        }

        const discordUser = await userResponse.json();

        if (!discordUser.id) {
            return res.status(401).send("Invalid Discord account.");
        }

        const sessionToken = crypto.randomBytes(32).toString("hex");
        const tokenHash = hashToken(sessionToken);

        await pool.query(
            `INSERT INTO sessions
                (token_hash, discord_user_id, expires_at)
             VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
            [tokenHash, discordUser.id]
        );

        res.cookie(SESSION_COOKIE, sessionToken, {
            ...cookieOptions,
            maxAge: SESSION_DURATION
        });

        return res.redirect(
    new URL("/dashboard/", getFrontendUrl()).toString()
);
    } catch (error) {
        console.error("Discord OAuth callback error:", error.message);
        return res.status(500).send("Authentication failed.");
    }
});

// Check current authenticated session
router.get("/me", requireAuth, (req, res) => {
    return res.json({
        authenticated: true,
        discordUserId: req.user.discordUserId
    });
});

// Logout and revoke the database session
router.post("/logout", async (req, res) => {
    try {
        const sessionToken = req.cookies[SESSION_COOKIE];

        if (sessionToken) {
            await pool.query(
                `UPDATE sessions
                 SET revoked_at = NOW()
                 WHERE token_hash = $1
                 AND revoked_at IS NULL`,
                [hashToken(sessionToken)]
            );
        }

        res.clearCookie(SESSION_COOKIE, cookieOptions);

        return res.json({ success: true });
    } catch (error) {
        console.error("Logout error:", error.message);
        return res.status(500).json({ error: "Logout failed." });
    }
});

module.exports = router;
