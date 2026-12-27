# 🚀 FixerHub

> **A premium full-stack MERN marketplace** that seamlessly connects customers with nearby service professionals (fixers) through a controlled, interactive, and trust-based workflow.

---.

## ✨ Key Features

- 🔐 **Role-Based Auth & OTP Verification** — Secure registration and login tailored for Customers and Fixers, backed by real-time Email OTP verification using Nodemailer.
- 🎨 **Dynamic Role Theming** — Context-aware UI that adapts visually based on the user's role *(Premium Purple for Customers, Professional Blue for Fixers)* for a highly personalized experience.
- 🔍 **Smart Job Matching** — Fixers automatically see a curated feed of available tasks specifically filtered by their registered profession and pincode.
- 💬 **Advanced Negotiation Engine** — An interactive bidding system allowing Fixers to pitch quotes, and Customers to send counter-offers or seamlessly accept/reject bids.
- 🔒 **Privacy-First Contact Sharing** — Sensitive contact details (phone numbers, full addresses) are strictly hidden and only conditionally revealed to both parties after a bid is officially accepted.
- ⭐ **Interactive Reputation System** — A mandatory post-job review flow featuring interactive star-ratings. It automatically calculates and prominently displays a Fixer's overall average rating on their profile and future bids.
- 🔗 **Task Auto-Locking** — Jobs are automatically locked from further editing the moment a bid is received, protecting Fixers from fraudulent scope changes during active negotiations.
- 📊 **Full Lifecycle Tracking** — Real-time tracking of tasks across structured status stages: `Open` → `In Progress` → `Awaiting Confirmation` → `Completed`.

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React (Vite), Tailwind CSS, Axios, Lucide React, React Hot Toast |
| **Backend** | Node.js, Express.js, MongoDB, Mongoose |
| **Security & Tools** | JWT, Bcryptjs, Nodemailer |

---

## 📐 Architecture Highlights

- **Secure Middleware** — Robust role-based access control (RBAC) preventing unauthorized endpoint access and strictly routing users to their designated views.
- **Logic-Driven Bidding** — Highly structured schema logic to handle multi-layered application states (`pending`, `accepted`, `rejected`, `counter-offered`) without data collisions.
- **Optimized DB Operations** — Strategic use of targeted MongoDB updates (`findByIdAndUpdate`) to handle profile and rating calculations while bypassing unnecessary Mongoose save hooks.
- **Clean REST API** — MVC backend architecture with isolated routes for Jobs, Applications, Reviews, and Authentication.

---

## 🚀 Getting Started

### Prerequisites

Make sure you have the following installed:

- [Node.js](https://nodejs.org/) (v14 or higher)
- [MongoDB](https://www.mongodb.com/) (Local instance or Atlas connection string)
- A Gmail account (for OTP email services)

---

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd fixerhub
```

---

### 2. Backend Setup

Navigate to the `server` directory and install dependencies:

```bash
cd server
npm install
```

Create a `.env` file in the `server` root directory:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_super_secret_jwt_key
EMAIL_USER=your_gmail_address@gmail.com
EMAIL_PASS=your_gmail_app_password
```

> ⚠️ **Note:** For `EMAIL_PASS`, do **not** use your regular Gmail password. Generate an **App Password** via:
> `Google Account Settings → Security → 2-Step Verification → App Passwords`

Start the backend server:

```bash
npm run dev
```

---

### 3. Frontend Setup

Open a new terminal, navigate to the `client` directory, and install dependencies:

```bash
cd client
npm install
```

Start the Vite development server:

```bash
npm run dev
```

The application will be available at **http://localhost:5173**

---

## 🧪 Testing the Full Workflow

Follow these steps to experience the complete marketplace flow:

**Step 1 — Customer Registration**
> Go to `/register`, select the **User** tab, verify your email via OTP, and create an account. Post a task with a specific pincode (e.g., `110001`) and profession (e.g., `Plumber`).

**Step 2 — Fixer Registration**
> Open an incognito window or log out. Register as a **Fixer** using the **same pincode and profession** as the task created above.

**Step 3 — The Bidding Process**
> Log in as the Fixer. You will see the task under **Available Tasks**. Send a bid with your price and pitch.

**Step 4 — Negotiation**
> Log in as the Customer. View the bids — you can either **Accept** immediately or send a **Counter Offer**.

**Step 5 — Completion**
> Once the offer is accepted, the task moves to **Ongoing**. After the Fixer marks it as **Work Done**, the Customer confirms and provides a ⭐ star rating to complete the cycle.
