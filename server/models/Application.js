const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },

    fixer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    quote: {
      type: Number,
      required: true,
    },

    pitch: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "counter-offered", "accepted", "rejected"],
      default: "pending",
    },

    counterQuote: {
      type: Number,
    },

    counterMessage: {
      type: String,
    },

    retryCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Application", applicationSchema);
