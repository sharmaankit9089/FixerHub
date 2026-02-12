const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");
const { createJob, getMyJobs, getAvailableJobs, markWorkDone, completeJob } = require("../controllers/jobController");


router.post(
  "/create",
  protect,
  authorize("customer"),
  createJob
);

router.get(
  "/my-jobs",
  protect,
  authorize("customer"),
  getMyJobs
);

router.get(
  "/available",
  protect,
  authorize("fixer"),
  getAvailableJobs
);

router.put(
  "/complete/:jobId",
  protect,
  authorize("customer"),
  completeJob
);

router.put(
  "/work-done/:jobId",
  protect,
  authorize("fixer"),
  markWorkDone
);

module.exports = router;
