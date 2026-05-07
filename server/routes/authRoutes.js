const express = require("express");
const router = express.Router();

// Controllers import
const { register, login, sendOTP, updateProfile, getProfile } = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware"); 

router.post("/send-otp", sendOTP);
router.post("/register", register);
router.post("/login", login);

// Route definition
router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);

module.exports = router;