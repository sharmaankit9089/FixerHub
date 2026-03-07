const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["customer", "fixer"], required: true },
    pincode: { type: String, required: true },
    profession: { type: String }, // Sirf fixer ke liye
    isVerified: { type: Boolean, default: false },
    
    // Contact Details
    mobile: { type: String, default: "" },
    address: { type: String, default: "" },
    city: { type: String, default: "" },

    // RATING & REVIEWS 
    averageRating: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Password check logic
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Password hash logic
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) {
    return next(); // <--- FIXED: Yahan RETURN lagana mandatory hai
  }
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

module.exports = mongoose.model("User", userSchema);