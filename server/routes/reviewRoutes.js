const express = require("express");
const router = express.Router();

const { getFixerReviews, syncRatings } = require("../controllers/reviewController");
const { protect, authorize } = require("../middleware/authMiddleware");

router.get("/my", protect, authorize("fixer"), getFixerReviews);

// NAYA ROUTE (Bina kisi protection ke taaki aap easily run kar sakein)
router.get("/sync-ratings", syncRatings);

module.exports = router;