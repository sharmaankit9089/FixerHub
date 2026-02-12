const express = require("express");
const router = express.Router();

const {
  applyToJob,
  getApplicationsForJob,
  updateApplicationStatus,
  getMyApplications
} = require("../controllers/applicationController");

const { protect, authorize } = require("../middleware/authMiddleware");

router.post(
  "/apply",
  protect,
  authorize("fixer"),
  applyToJob
);

router.get(
  "/job/:jobId",
  protect,
  authorize("customer"),
  getApplicationsForJob
);

router.put(
  "/:applicationId",
  protect,
  authorize("customer"),
  updateApplicationStatus
);

router.get(
  "/my",
  protect,
  authorize("fixer"),
  getMyApplications
);

module.exports = router;
