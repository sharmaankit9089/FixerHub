const Job = require("../models/Job");
const Review = require("../models/Review");
const Application = require("../models/Application");

exports.createJob = async (req, res) => {
  try {
    const { title, description, budget, professionRequired, pincode } = req.body;

    const job = new Job({
      customer: req.user._id,
      title,
      description,
      budget,
      professionRequired,
      pincode,
    });

    await job.save();

    res.status(201).json({ message: "Job posted successfully", job });

  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

exports.getMyJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ customer: req.user._id })
      .sort({ createdAt: -1 });

    res.json(jobs);

  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

exports.getAvailableJobs = async (req, res) => {
  try {
    const fixer = req.user;

    const jobs = await Job.find({
      professionRequired: fixer.profession,
      pincode: fixer.pincode,
      status: "open"
    }).sort({ createdAt: -1 });

    res.json(jobs);

  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

exports.completeJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { rating, comment } = req.body;

    const job = await Job.findById(jobId);

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    if (job.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    if (job.status !== "awaiting-confirmation") {
      return res.status(400).json({ message: "Job not in progress" });
    }

    const acceptedApplication = await Application.findOne({
      job: jobId,
      status: "accepted",
    });

    if (!acceptedApplication) {
      return res.status(400).json({ message: "No accepted fixer" });
    }

    const review = new Review({
      job: jobId,
      fixer: acceptedApplication.fixer,
      customer: req.user._id,
      rating,
      comment,
    });

    await review.save();

    job.status = "completed";
    await job.save();

    res.json({ message: "Job completed and review submitted." });

  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

exports.markWorkDone = async (req, res) => {
  try {
    const { jobId } = req.params;

    const job = await Job.findById(jobId);

    if (!job) {
      return res.status(404).json({ message: "Job not found" });
    }

    if (job.status !== "in-progress") {
      return res.status(400).json({ message: "Job not in progress" });
    }

    job.status = "awaiting-confirmation";
    await job.save();

    res.json({ message: "Marked as work completed. Waiting for customer confirmation." });

  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};
