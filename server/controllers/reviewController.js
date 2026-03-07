const Review = require("../models/Review");
const User = require("../models/User"); // User model import karna zaroori hai

exports.getFixerReviews = async (req, res) => {
  try {
    const reviews = await Review.find({
      fixer: req.user._id,
    })
      .populate("job", "title")
      .populate("customer", "name")
      .sort({ createdAt: -1 });

    res.json(reviews);

  } catch (error) {
    res.status(500).json({ message: "Server Error", error });
  }
};

// ==========================================
// NAYA FUNCTION: PURANE REVIEWS SYNC KARNE KE LIYE
// ==========================================
exports.syncRatings = async (req, res) => {
  try {
    // Saare fixers ko dhundho
    const fixers = await User.find({ role: "fixer" });
    let updatedCount = 0;

    for (let fixer of fixers) {
      // Is fixer ke saare reviews fetch karo
      const reviews = await Review.find({ fixer: fixer._id });
      
      if (reviews.length > 0) {
        // Total calculate karo
        const totalRating = reviews.reduce((sum, rev) => sum + rev.rating, 0);
        const newAvg = totalRating / reviews.length;

        // DIRECT UPDATE (Bina .save() ke)
        await User.findByIdAndUpdate(fixer._id, {
          $set: {
            totalReviews: reviews.length,
            averageRating: Number(newAvg.toFixed(1))
          }
        });
        
        updatedCount++;
      }
    }

    res.json({ 
      message: "Success! Old reviews synced.", 
      fixersUpdated: updatedCount 
    });
  } catch (error) {
    console.error("SYNC ERROR:", error);
    res.status(500).json({ message: "Server Error", error: error.message });
  }
};