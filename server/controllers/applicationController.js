const Application = require("../models/Application");
const Job = require("../models/Job");

exports.applyToJob = async (req, res) => {
  try {
    const { jobId, quote, pitch } = req.body;

    const job = await Job.findById(jobId);

    if (!job || job.status !== "open") {
      return res.status(400).json({
        message: "This job is no longer accepting applications.",
      });
    }

    const existingApplication = await Application.findOne({
      job: jobId,
      fixer: req.user._id,
    });

    if (existingApplication) {
      if (existingApplication.retryCount >= 1) {
        return res.status(400).json({
          message: "Retry limit reached. You cannot apply again.",
        });
      }

      existingApplication.quote = quote;
      existingApplication.pitch = pitch;
      existingApplication.status = "pending";
      existingApplication.retryCount += 1;

      await existingApplication.save();

      return res.json({ message: "Application updated (retry used)." });
    }

    const newApplication = new Application({
      job: jobId,
      fixer: req.user._id,
      quote,
      pitch,
    });

    await newApplication.save();

    res.status(201).json({ message: "Applied successfully." });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

exports.getApplicationsForJob = async (req, res) => {
  try {
    const { jobId } = req.params;

    const applications = await Application.find({ job: jobId }).populate(
      "fixer",
      "name email profession",
    );

    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

exports.updateApplicationStatus = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { status } = req.body;

    const application =
      await Application.findById(applicationId).populate("job");

    if (!application) {
      return res.status(404).json({ message: "Application not found" });
    }

    // Only job owner can accept/reject
    if (application.job.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    application.status = status;
    await application.save();

    // If accepted → update job status
    if (status === "accepted") {
      application.job.status = "in-progress";
      await application.job.save();

      // Reject all other pending applications
      await Application.updateMany(
        {
          job: application.job._id,
          _id: { $ne: application._id },
          status: "pending",
        },
        { status: "rejected" },
      );
    }

    res.json({ message: `Application ${status}` });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};


exports.getMyApplications = async (req, res) => {
  try {
    const applications = await Application.find({
      fixer: req.user._id,
    })
      .populate({
        path: "job",
        populate: {
          path: "customer",
          select: "name email",
        },
      })
      .sort({ createdAt: -1 });

    res.json(applications);

  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};


