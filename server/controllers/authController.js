const User = require("../models/User");
const OTP = require("../models/OTP");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const asyncHandler = require("express-async-handler"); // Ye line miss ho gayi thi

// Nodemailer Setup
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// @route POST /api/auth/send-otp
exports.sendOTP = asyncHandler(async (req, res) => {
  const rawEmail = req.body?.email;
  const email = typeof rawEmail === "string" ? rawEmail.toLowerCase().trim() : "";
  if (!email) {
    res.status(400);
    throw new Error("Email is required");
  }
  const otp = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP

  try {
    // Save OTP to DB
    await OTP.findOneAndUpdate({ email }, { otp }, { upsert: true, new: true });

    // Send Email
    await transporter.sendMail({
      from: '"FixerHub" <no-reply@fixerhub.com>',
      to: email,
      subject: "Verify your FixerHub Account",
      text: `Your OTP is ${otp}. It is valid for 10 minutes.`,
    });

    res.json({ message: "OTP sent to your email" });
  } catch (error) {
    console.error("================ NODEMAILER ERROR ================");
    console.error(error);
    console.error("==================================================");
    res.status(500);
    throw new Error("Failed to send OTP email. Check backend console.");
  }
});

// @route POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { name, password, role, profession, pincode, otp } = req.body || {};
  const email = req.body?.email?.toLowerCase().trim();
  const normalizedOtp = typeof otp === "string" ? otp.trim() : "";

  if (!email || !normalizedOtp) {
    res.status(400);
    throw new Error("Email and OTP are required");
  }

  // Verify OTP First
  const validOtp = await OTP.findOne({ email, otp: normalizedOtp });
  if (!validOtp) {
    res.status(400);
    throw new Error("Invalid or Expired OTP");
  }

  const userExists = await User.findOne({ email });
  if (userExists) {
    res.status(400);
    throw new Error("User already exists");
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
    profession,
    pincode,
    isVerified: true,
  });

  if (user) {
    // Delete OTP after successful registration
    await OTP.deleteOne({ email });
    res.status(201).json({ message: "User registered successfully" });
  } else {
    res.status(400);
    throw new Error("Invalid user data");
  }
});

// @route POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  // Normalize input data
  const email = req.body.email?.toLowerCase().trim();
  if (!email) {
    res.status(400);
    throw new Error("Email is required");
  }
  const password = req.body.password; // Don't trim password
  const role = req.body.role;

  console.log("Login Attempt:", { email, role });

  const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const user = await User.findOne({ email: { $regex: new RegExp(`^${escapedEmail}$`, "i") } });
  
  if (!user) {
    console.log("User not found for email:", email);
    res.status(401);
    throw new Error("Invalid email or password");
  }

  console.log("User found:", { email: user.email, role: user.role });

  // NAYA LOGIC: Agar user mil gaya par role match nahi hua
  if (user.role !== role) {
    console.log("Role mismatch. DB Role:", user.role, "Request Role:", role);
    res.status(403);
    throw new Error(`Please switch to the '${user.role === 'customer' ? 'User' : 'Fixer'}' tab to login.`);
  }

  const isMatch = await user.matchPassword(password);
  console.log(`Password match result for ${email}:`, isMatch);

  if (isMatch) {
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // Return consistent user object
    const userData = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      mobile: user.mobile,
      address: user.address,
      city: user.city,
      pincode: user.pincode,
      profession: user.profession,
      averageRating: user.averageRating,
      totalReviews: user.totalReviews
    };

    console.log("Login Successful, sending response");
    res.json({
      token,
      user: userData
    });
  } else {
    console.log("Password mismatch for:", email);
    res.status(401);
    throw new Error("Invalid email or password");
  }
});



// @route GET /api/auth/profile
// @desc  Get current user profile
exports.getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("-password");
  if (user) {
    res.json(user);
  } else {
    res.status(404);
    throw new Error("User not found");
  }
});

// @route PUT /api/auth/profile
exports.updateProfile = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "User not authorized" });
    }

    // Jo data update karna hai usko ek object mein daal liya
    const updateData = {
      name: req.body.name,
      mobile: req.body.mobile,
      address: req.body.address,
      city: req.body.city,
      pincode: req.body.pincode,
    };

    // Agar role fixer hai tabhi profession update hoga
    if (req.user.role === 'fixer') {
      updateData.profession = req.body.profession;
    }

    // findByIdAndUpdate direct DB me update karta hai (Bina password hook ko chede)
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateData },
      { new: true, runValidators: true } // new: true ensures humein updated data wapas mile
    ).select("-password");

    if (!updatedUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // Frontend ko naya data bhej diya
    return res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      mobile: updatedUser.mobile,
      address: updatedUser.address,
      city: updatedUser.city,
      pincode: updatedUser.pincode,
      profession: updatedUser.profession,
      averageRating: updatedUser.averageRating, 
      totalReviews: updatedUser.totalReviews   
    });

  } catch (error) {
    console.error("================ UPDATE PROFILE ERROR ================");
    console.error(error);
    return res.status(500).json({ message: "Server Error: Failed to update profile" });
  }
};