
const crypto = require("crypto");
const pool = require("../database/connection");

async function requireAuth(req, res, next) {
    try {
        const sessionToken = req.cookies?.arscripts_session;

        if (!sessionToken || typeof sessionToken !== "string") {
            return res.status(401).json({
                error: "Authentication required."
            });
        }

        const tokenHash = crypto
            .createHash("sha256")
            .update(sessionToken)
            .digest("hex");

        const result = await pool.query(
            `SELECT discord_user_id
             FROM sessions
             WHERE token_hash = $1
               AND revoked_at IS NULL
               AND expires_at > NOW()
             LIMIT 1`,
            [tokenHash]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                error: "Invalid or expired session."
            });
        }

        req.user = {
            discordUserId: result.rows[0].discord_user_id
        };

        next();
    } catch (error) {
        console.error("Authentication middleware error:", error.message);

        return res.status(500).json({
            error: "Authentication verification failed."
        });
    }
}

module.exports = requireAuth;
