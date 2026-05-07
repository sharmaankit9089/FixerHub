const express = require("express");
const router = express.Router();

// Destructuring is key here to match the named exports in middleware
const { protect, authorize } = require("../middleware/authMiddleware");
const { createJob, getMyJobs, getAvailableJobs, markWorkDone, completeJob, updateJob, deleteJob } = require("../controllers/jobController");
router.post(
  "/create",
  protect,
  authorize("customer"),
  createJob
);

router.put(
  "/update/:jobId",
  protect,
  authorize("customer"),
  updateJob
);

router.delete(
  "/delete/:jobId",
  protect,
  authorize("customer"),
  deleteJob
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