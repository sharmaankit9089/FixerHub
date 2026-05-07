const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema(
  {
    members: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    }],
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Chat", chatSchema);
