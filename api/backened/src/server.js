
require("dotenv").config();

const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const authRoutes = require("./routes/auth");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cookieParser());

app.use(cors({
    origin: process.env.FRONTEND_URL,
    credentials: true
}));

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        service: "Arscripts API",
        status: "online"
    });
});

app.use("/api/auth", authRoutes);

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Arscripts API running on port ${PORT}`);
});
