
const express = require("express");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");

const router = express.Router();

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false
});

const SESSION_COOKIE = "arscripts_session";
const STATE_COOKIE = "arscripts_oauth_state";

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/"
};

function clearStateCookie(res) {
    res.clearCookie(STATE_COOKIE, {
        ...cookieOptions,
        path: "/api/auth"
    });
}

// Start Discord login
router.get("/discord", loginLimiter, (req, res) => {
    const state = crypto.randomBytes(32).toString("hex");

    res.cookie(STATE_COOKIE, state, {
        ...cookieOptions,
        path: "/api/auth",
        maxAge: 10 * 60 * 1000
    });

    const params = new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID,
        redirect_uri: process.env.DISCORD_REDIRECT_URI,
        response_type: "code",
        scope: "identify",
        state
    });

    res.redirect(
        `https://discord.com/oauth2/authorize?${params.toString()}`
    );
});

// Discord OAuth callback
router.get("/callback", async (req, res) => {
    try {
        const { code, state, iss, error } = req.query;
        const savedState = req.cookies[STATE_COOKIE];

        if (error || !code || !state || !savedState) {
            return res.status(400).send("Discord login was cancelled or invalid.");
        }

        const received = Buffer.from(String(state));
        const saved = Buffer.from(String(savedState));

        if (
            received.length !== saved.length ||
            !crypto.timingSafeEqual(received, saved)
        ) {
            return res.status(403).send("Invalid OAuth state.");
        }

        if (iss && iss !== "https://discord.com") {
            return res.status(403).send("Invalid OAuth issuer.");
        }

        clearStateCookie(res);

        const tokenResponse = await fetch(
            "https://discord.com/api/v10/oauth2/token",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams({
                    client_id: process.env.DISCORD_CLIENT_ID,
                    client_secret: process.env.DISCORD_CLIENT_SECRET,
                    grant_type: "authorization_code",
                    code: String(code),
                    redirect_uri: process.env.DISCORD_REDIRECT_URI
                })
            }
        );

        const tokens = await tokenResponse.json();

        if (!tokenResponse.ok || !tokens.access_token) {
            console.error("Discord token exchange failed.");
            return res.status(401).send("Discord authentication failed.");
        }

        const userResponse = await fetch(
            "https://discord.com/api/v10/users/@me",
            {
                headers: {
                    Authorization: `Bearer ${tokens.access_token}`
                }
            }
        );

        const user = await userResponse.json();

        if (!userResponse.ok || !user.id) {
            return res.status(401).send("Could not verify Discord account.");
        }

        const session = jwt.sign(
            {
                id: user.id,
                username: user.username,
                global_name: user.global_name || null,
                avatar: user.avatar || null
            },
            process.env.SESSION_SECRET,
            {
                expiresIn: "7d",
                issuer: "arscripts",
                audience: "arscripts-website"
            }
        );

        res.cookie(SESSION_COOKIE, session, {
            ...cookieOptions,
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        res.redirect(`${process.env.FRONTEND_URL}/?login=success`);

    } catch (error) {
        console.error("OAuth callback error:", error.message);
        clearStateCookie(res);
        res.status(500).send("Authentication service error.");
    }
});

// Check current login
router.get("/me", (req, res) => {
    const token = req.cookies[SESSION_COOKIE];

    if (!token) {
        return res.status(401).json({
            authenticated: false
        });
    }

    try {
        const user = jwt.verify(token, process.env.SESSION_SECRET, {
            issuer: "arscripts",
            audience: "arscripts-website"
        });

        return res.json({
            authenticated: true,
            user: {
                id: user.id,
                username: user.username,
                global_name: user.global_name,
                avatar: user.avatar
            }
        });
    } catch {
        res.clearCookie(SESSION_COOKIE, cookieOptions);

        return res.status(401).json({
            authenticated: false
        });
    }
});

// Logout
router.post("/logout", (req, res) => {
    res.clearCookie(SESSION_COOKIE, cookieOptions);

    res.json({
        success: true,
        message: "Logged out successfully."
    });
});

module.exports = router;
