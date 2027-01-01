
const express = require("express");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

// Get authenticated account information
router.get("/", requireAuth, (req, res) => {
    res.json({
        authenticated: true,
        discordUserId: req.user.discordUserId
    });
});

module.exports = router;
