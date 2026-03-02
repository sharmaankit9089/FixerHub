// 1. SABSE PEHLE DOTENV LOAD KAREIN
require("dotenv").config(); 

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

// 2. USKE BAAD ROUTES IMPORT KAREIN
const { errorHandler } = require("./middleware/errorMiddleware");
const authRoutes = require("./routes/authRoutes");
const jobRoutes = require("./routes/jobRoutes");
// const applicationRoutes = require("./routes/applicationRoutes");
// const reviewRoutes = require("./routes/reviewRoutes");

const app = express();

app.use(express.json());
app.use(cors());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes);
// app.use("/api/applications", applicationRoutes);
// app.use("/api/reviews", reviewRoutes);

// Error Handler (Must be after routes)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Database Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((err) => console.log(err));