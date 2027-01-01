
const express = require("express");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

// Get authenticated user's account
router.get("/", requireAuth, (req, res) => {
    res.json({
        success: true,
        authenticated: true,
        user: {
            id: req.user.id,
            username: req.user.username,
            global_name: req.user.global_name,
            avatar: req.user.avatar
        }
    });
});

module.exports = router;
