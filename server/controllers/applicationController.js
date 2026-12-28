const Application = require("../models/Application");
const Job = require("../models/Job");
const Review = require("../models/Review");

// ... (applyToJob aur getApplicationsForJob same rahenge) ...

exports.applyToJob = async (req, res) => {
  try {
    const { jobId, quote, pitch } = req.body || {};
    const numericQuote = Number(quote);
    const trimmedPitch = typeof pitch === "string" ? pitch.trim() : "";
    if (!jobId || !Number.isFinite(numericQuote) || numericQuote <= 0 || !trimmedPitch) {
      return res.status(400).json({ message: "Valid job, positive quote, and pitch are required." });
    }
    const job = await Job.findById(jobId);

    if (!job || job.status !== "open") {
      return res.status(400).json({ message: "This job is no longer accepting applications." });
    }

    const existingApplication = await Application.findOne({ job: jobId, fixer: req.user._id });

    // Agar pehle se bid hai (aur reject ho chuki hai), toh usko update karke wapas pending kar do
    if (existingApplication) {
      if (existingApplication.status !== "rejected") {
        return res.status(400).json({ message: "You already have an active bid for this job." });
      }
      existingApplication.quote = numericQuote;
      existingApplication.pitch = trimmedPitch;
      existingApplication.status = "pending";
      
      // Agar pehle koi counter offer tha, toh use reset kar do
      existingApplication.counterQuote = undefined;
      existingApplication.counterMessage = undefined;
      
      await existingApplication.save();
      return res.json({ message: "Bid resubmitted successfully." });
    }

    // Nayi bid
    const newApplication = new Application({ job: jobId, fixer: req.user._id, quote: numericQuote, pitch: trimmedPitch });
    await newApplication.save();

    // SOCKET NOTIFICATION: Customer ko batana hai ki naya bid aaya hai
    if (req.io) {
      req.io.emit("new_bid", { 
        jobId: job._id, 
        customerId: job.customer 
      });
    }
    
    res.status(201).json({ message: "Applied successfully." });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

exports.getApplicationsForJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (job.customer.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Unauthorized" });
    // populate me averageRating aur totalReviews add kar diya
    const applications = await Application.find({ job: jobId }).populate("fixer", "name email profession averageRating totalReviews");
    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

// YAHAN CHANGE KIYA HAI (Counter offer fields handle kiye)
exports.updateApplicationStatus = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { status, counterQuote, counterMessage } = req.body || {};
    if (!["accepted", "rejected", "counter-offered"].includes(status)) {
      return res.status(400).json({ message: "Invalid application status" });
    }
    const numericCounterQuote = status === "counter-offered" ? Number(counterQuote) : undefined;
    if (status === "counter-offered" && (!Number.isFinite(numericCounterQuote) || numericCounterQuote <= 0)) {
      return res.status(400).json({ message: "Counter offer quote must be a positive number" });
    }

    const application = await Application.findById(applicationId).populate("job");

    if (!application) return res.status(404).json({ message: "Application not found" });
    if (application.job.customer.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Unauthorized" });
    if (application.job.status !== "open") return res.status(400).json({ message: "Job is no longer open" });
    if (!["pending", "counter-offered"].includes(application.status)) {
      return res.status(400).json({ message: "Application can no longer be updated" });
    }

    application.status = status;

    // Agar customer ne counter offer diya hai
    if (status === "counter-offered") {
      application.counterQuote = numericCounterQuote;
      application.counterMessage = counterMessage;
    }

    await application.save();

    // Agar Customer ne direct accept kiya
    if (status === "accepted") {
      application.job.status = "in-progress";
      await application.job.save();

      // Baaki sabhi pending ya counter ki hui bids ko reject kar do
      await Application.updateMany(
        { job: application.job._id, _id: { $ne: application._id }, status: { $in: ["pending", "counter-offered"] } },
        { status: "rejected" }
      );
    }

    res.json({ message: `Application ${status}` });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

exports.getMyApplications = async (req, res) => {
  try {
    const applications = await Application.find({ fixer: req.user._id })
      .populate({ path: "job", populate: { path: "customer", select: "name email mobile address city pincode" } })
      .sort({ createdAt: -1 })
      .lean(); // .lean() lagaya taaki hum isme custom data add kar sakein

    // Har completed application ke liye uski rating/review fetch karein
    const appsWithReviews = await Promise.all(
      applications.map(async (app) => {
        if (app.job && app.job.status === "completed") {
          const review = await Review.findOne({ job: app.job._id, fixer: req.user._id }).lean();
          return { ...app, review }; // Review ko application ke sath attach kar diya
        }
        return app;
      })
    );

    res.json(appsWithReviews);
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

// NAYA FUNCTION: Fixer ka Action (Accept/Reject Counter Offer)
exports.fixerRespondToCounter = async (req, res) => {
  try {
    const { applicationId } = req.params;
    const action = req.body?.action;
    if (action !== "accept" && action !== "reject") {
      return res.status(400).json({ message: "Action must be accept or reject" });
    }

    const application = await Application.findById(applicationId).populate("job");

    if (!application || application.fixer.toString() !== req.user._id.toString()) {
      return res.status(404).json({ message: "Application not found or unauthorized" });
    }

    if (application.status !== "counter-offered") {
      return res.status(400).json({ message: "No active counter-offer to respond to" });
    }

    if (action === "accept") {
      application.status = "accepted";
      application.quote = application.counterQuote; // Fixer ne naya amount maan liya, toh final price update kar do
      application.job.status = "in-progress";
      await application.job.save();

      // Dusri saari bids reject kar do
      await Application.updateMany(
        { job: application.job._id, _id: { $ne: application._id }, status: { $in: ["pending", "counter-offered"] } },
        { status: "rejected" }
      );
      res.json({ message: "Offer accepted! Job is now Ongoing." });
    } else {
      application.status = "rejected";
      res.json({ message: "Offer rejected." });
    }
    await application.save();
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};
