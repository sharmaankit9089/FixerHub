const Job = require("../models/Job");
const Review = require("../models/Review");
const Application = require("../models/Application");
const User = require("../models/User");

exports.createJob = async (req, res) => {
  try {
    const { title, description, budget, professionRequired, pincode, image } = req.body || {};
    const trimmedTitle = typeof title === "string" ? title.trim() : "";
    const trimmedDescription = typeof description === "string" ? description.trim() : "";
    const trimmedProfession = typeof professionRequired === "string" ? professionRequired.trim() : "";
    const trimmedPincode = typeof pincode === "string" ? pincode.trim() : "";
    const numericBudget = Number(budget);
    if (!trimmedTitle || !trimmedDescription || !trimmedProfession || !trimmedPincode || !Number.isFinite(numericBudget) || numericBudget <= 0) {
      return res.status(400).json({ message: "Valid title, description, profession, pincode, and positive budget are required" });
    }
    const job = new Job({
      customer: req.user._id,
      title: trimmedTitle,
      description: trimmedDescription,
      budget: numericBudget,
      professionRequired: trimmedProfession,
      pincode: trimmedPincode,
      image,
    });
    await job.save();
    res.status(201).json({ message: "Job posted successfully", job });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

// YAHAN CHANGE KIYA HAI (Added applicationCount)
exports.getMyJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ customer: req.user._id }).sort({ createdAt: -1 }).lean();

    const jobsWithCounts = await Promise.all(
      jobs.map(async (job) => {
        const count = await Application.countDocuments({ job: job._id, status: "pending" });
        
        const acceptedApp = await Application.findOne({ job: job._id, status: "accepted" })
          .populate("fixer", "name email mobile address city pincode profession");
          
        // NAYA: Completed job ke liye review fetch karein
        let review = null;
        if (job.status === "completed") {
          review = await Review.findOne({ job: job._id }).lean();
        }

        return { 
          ...job, 
          applicationCount: count, 
          acceptedFixer: acceptedApp ? acceptedApp.fixer : null,
          review // <-- Review data attach kar diya
        };
      })
    );
    res.json(jobsWithCounts);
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

exports.updateJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { title, description, budget, professionRequired, pincode } = req.body || {};
    let numericBudget;
    if (budget !== undefined) {
      numericBudget = Number(budget);
      if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
        return res.status(400).json({ message: "Budget must be a positive number" });
      }
    }
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (job.customer.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Unauthorized" });
    if (job.status !== "open") return res.status(400).json({ message: "Cannot edit an active job" });

    job.title = title || job.title;
    job.description = description || job.description;
    job.budget = numericBudget ?? job.budget;
    job.professionRequired = professionRequired || job.professionRequired;
    job.pincode = pincode || job.pincode;
    
    await job.save();
    res.json({ message: "Job updated successfully", job });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

exports.completeJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const { rating, comment } = req.body || {};
    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: "Rating must be an integer between 1 and 5" });
    }
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (job.customer.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Unauthorized" });
    if (job.status !== "awaiting-confirmation") return res.status(400).json({ message: "Job not in progress" });

    const acceptedApplication = await Application.findOne({ job: jobId, status: "accepted" });
    if (!acceptedApplication) return res.status(400).json({ message: "No accepted fixer" });

    // Review Create karna
    const review = new Review({
      job: jobId,
      fixer: acceptedApplication.fixer,
      customer: req.user._id,
      rating: numericRating,
      comment,
    });
    await review.save();
    
    // YAHAN FIXER KI RATING UPDATE HOGI
    const fixerUser = await User.findById(acceptedApplication.fixer);
    if (fixerUser) {
      const currentAvg = Number(fixerUser.averageRating) || 0;
      const currentTotal = Number(fixerUser.totalReviews) || 0;
      const newRating = numericRating;
      
      const newTotal = currentTotal + 1;
      const newAvg = ((currentAvg * currentTotal) + newRating) / newTotal;
      
      fixerUser.totalReviews = newTotal;
      fixerUser.averageRating = !isNaN(newAvg) ? Number(newAvg.toFixed(1)) : newRating; 
      await fixerUser.save();
    }

    job.status = "completed";
    await job.save();
    res.json({ message: "Job completed and review submitted." });
  } catch (error) {
    console.error("COMPLETE JOB ERROR:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};

exports.markWorkDone = async (req, res) => {
  try {
    const { jobId } = req.params;
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });
    const acceptedApplication = await Application.findOne({ job: jobId, fixer: req.user._id, status: "accepted" });
    if (!acceptedApplication) return res.status(403).json({ message: "Unauthorized" });
    if (job.status !== "in-progress") return res.status(400).json({ message: "Job not in progress" });

    job.status = "awaiting-confirmation";
    await job.save();
    res.json({ message: "Marked as work completed." });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

exports.deleteJob = async (req, res) => {
  try {
    const { jobId } = req.params;
    const job = await Job.findById(jobId);
    if (!job) return res.status(404).json({ message: "Job not found" });
    if (job.customer.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Unauthorized" });
    if (job.status !== "open") return res.status(400).json({ message: "Cannot delete a job that is already in progress or completed" });

    // Also delete any applications for this job
    await Application.deleteMany({ job: jobId });
    await Job.findByIdAndDelete(jobId);

    res.json({ message: "Job deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};