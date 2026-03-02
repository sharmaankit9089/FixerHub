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
  const { email } = req.body;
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
  const { name, email, password, role, profession, pincode, otp } = req.body;

  // Verify OTP First
  const validOtp = await OTP.findOne({ email, otp });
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
  const { email, password } = req.body;

  const user = await User.findOne({ email });

  if (user && (await user.matchPassword(password))) {
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: { id: user._id, name: user.name, role: user.role },
    });
  } else {
    res.status(401);
    throw new Error("Invalid email or password");
  }
});