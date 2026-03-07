const express = require("express");
const router = express.Router();

// Controllers import
const { register, login, sendOTP, updateProfile } = require("../controllers/authController");

// Middleware import (Curly braces {} hona bohot zaroori hai)
const { protect } = require("../middleware/authMiddleware"); 

router.post("/send-otp", sendOTP);
router.post("/register", register);
router.post("/login", login);

// Route definition (Dhyaan dein ki protect aur updateProfile bina brackets () ke hone chahiye)
router.put("/profile", protect, updateProfile);

module.exports = router;