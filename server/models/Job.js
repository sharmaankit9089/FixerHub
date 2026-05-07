const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    title: {
      type: String,
      required: true,
    },

    description: {
      type: String,
      required: true,
    },

    image: {
      type: String,
      default: "",
    },

    budget: {
      type: Number,
      required: true,
    },

    professionRequired: {
      type: String,
      required: true,
    },

    pincode: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: ["open", "in-progress", "awaiting-confirmation", "completed"],
      default: "open",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Job", jobSchema);
