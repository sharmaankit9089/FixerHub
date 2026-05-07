const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const { getUserStats } = require("../controllers/statController");

router.get("/", protect, getUserStats);

module.exports = router;
