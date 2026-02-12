const Review = require("../models/Review");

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
