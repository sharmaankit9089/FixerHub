const express = require("express");
const router = express.Router();

const { getFixerReviews } = require("../controllers/reviewController");
const { protect, authorize } = require("../middleware/authMiddleware");

router.get(
  "/my",
  protect,
  authorize("fixer"),
  getFixerReviews
);

module.exports = router;
