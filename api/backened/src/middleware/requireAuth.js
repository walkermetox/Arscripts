
const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
    const token = req.cookies?.arscripts_session;

    if (!token) {
        return res.status(401).json({
            success: false,
            authenticated: false,
            error: "Login required"
        });
    }

    try {
        const user = jwt.verify(
            token,
            process.env.SESSION_SECRET,
            {
                issuer: "arscripts",
                audience: "arscripts-website"
            }
        );

        req.user = user;

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            authenticated: false,
            error: "Invalid or expired session"
        });
    }
}

module.exports = requireAuth;
