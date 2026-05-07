const asyncHandler = require("express-async-handler");
const Job = require("../models/Job");
const Application = require("../models/Application");

// @desc    Get user stats
// @route   GET /api/stats
// @access  Private
const getUserStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const role = req.user.role;

  try {
    let stats = {
      pendingJobs: 0,
      availableJobs: 0,
      ongoingJobs: 0,
      completedJobs: 0,
      totalMoney: 0, // Spent for User, Earned for Fixer
      successRate: 0,
    };

    if (role === "customer") {
      // User specific stats
      const jobs = await Job.find({ customer: userId });
      stats.pendingJobs = jobs.filter(j => j.status === "open").length;
      stats.ongoingJobs = jobs.filter(j => j.status === "in-progress" || j.status === "awaiting-confirmation").length;
      stats.completedJobs = jobs.filter(j => j.status === "completed").length;
      
      const completedJobsIds = jobs.filter(j => j.status === "completed").map(j => j._id);
      const acceptedApps = await Application.find({ job: { $in: completedJobsIds }, status: "accepted" });
      
      stats.totalMoney = acceptedApps.reduce((acc, app) => acc + (app.quote || 0), 0);
    } else if (role === "fixer") {
      // Fixer specific stats
      const myApps = await Application.find({ fixer: userId, status: { $ne: "rejected" } });
      const myAppJobIds = myApps.map(a => a.job);
      
      stats.availableJobs = await Job.countDocuments({
        status: "open",
        professionRequired: req.user.profession,
        pincode: req.user.pincode,
        _id: { $nin: myAppJobIds }
      });

      const acceptedApps = await Application.find({ fixer: userId, status: "accepted" }).populate("job");
      
      stats.ongoingJobs = acceptedApps.filter(app => app.job && (app.job.status === "in-progress" || app.job.status === "awaiting-confirmation")).length;
      stats.completedJobs = acceptedApps.filter(app => app.job && app.job.status === "completed").length;
      
      const completedApps = acceptedApps.filter(app => app.job && app.job.status === "completed");
      stats.totalMoney = completedApps.reduce((acc, app) => acc + (app.quote || 0), 0);

      const totalBids = await Application.countDocuments({ fixer: userId });
      const acceptedBids = await Application.countDocuments({ fixer: userId, status: "accepted" });
      stats.successRate = totalBids > 0 ? ((acceptedBids / totalBids) * 100).toFixed(1) : 0;
    }

    res.status(200).json(stats);
  } catch (error) {
    res.status(500);
    throw new Error("Server error fetching stats");
  }
});

module.exports = { getUserStats };
