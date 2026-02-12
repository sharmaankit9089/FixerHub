# 🚀 FixerHub

FixerHub is a full-stack MERN marketplace application that connects customers with nearby service professionals (fixers) through a controlled, trust-based workflow.

## 🔑 Key Features

* **Role-based Authentication:** Secure login for Customers, Fixers, and Admins.
* **Job Posting:** Customers can easily post jobs with specific budgets and locations.
* **Smart Filtering:** Fixers see a curated job feed based on their profession and pincode.
* **Spam Protection:** A "One-retry" negotiation system to keep communication focused.
* **Auto-Locking:** Jobs are automatically locked once accepted to prevent duplicate work.
* **Privacy First:** Contact details are revealed only *after* a deal is confirmed.
* **Structured Workflow:** A clear two-step process for job completion.
* **Reputation System:** Mandatory rating and review system to ensure quality.
* **Full Lifecycle Tracking:** Tracks jobs from `Open` → `In Progress` → `Awaiting Confirmation` → `Completed`.

## 🛠 Tech Stack

* **Frontend:** React (Vite), Tailwind CSS, Axios
* **Backend:** Node.js, Express.js, MongoDB, Mongoose
* **Authentication:** JWT, Bcrypt

## 📦 Architecture Highlights

* **Secure Middleware:** robust role-based access control.
* **Logic-Driven:** Structured negotiation logic to handle counter-offers.
* **Privacy:** specialized logic for protected contact sharing.
* **Trust:** Integrated reputation system with reviews.
* **API:** Clean and organized REST API design.
