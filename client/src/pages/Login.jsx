import { useState } from "react";
import API from "../utils/axios";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";

function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [activeRole, setActiveRole] = useState("customer");

  const [formData, setFormData] = useState({ email: "", password: "" });

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // NAYA: API request mein `role` bhi bhej rahe hain
      const payload = {
        ...formData,
        role: activeRole 
      };

      const res = await API.post("/auth/login", payload);
      console.log("Login Response:", res.data);
      
      if (res.data.token && res.data.user) {
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("user", JSON.stringify(res.data.user));
        toast.success(`Welcome back!`);
        
        // Force a full page reload to ensure all components pick up the new auth state
        window.location.href = "/dashboard";
      } else {
        console.warn("Missing token or user in response:", res.data);
        toast.error("Login failed: Invalid response from server");
      }
    } catch (error) {
      // Backend se jo dynamic error aayega (jaise "Please switch tab...") wo yahan dikhega
      toast.error(error.response?.data?.message || "Invalid Credentials");
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc] px-4">
      {/* Role Selection Tabs */}
      <div className="flex bg-white p-1 rounded-full shadow-sm mb-8 border border-gray-100">
        <button onClick={() => setActiveRole("customer")} className={`px-8 py-2 rounded-full font-medium transition-all ${activeRole === "customer" ? "bg-[#9333ea] text-white shadow-md" : "text-gray-500"}`}>User</button>
        <button onClick={() => setActiveRole("fixer")} className={`px-8 py-2 rounded-full font-medium transition-all ${activeRole === "fixer" ? "bg-[#9333ea] text-white shadow-md" : "text-gray-500"}`}>Fixer</button>
      </div>

      <div className="w-full max-w-[420px] bg-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.05)] p-10">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[#2d3748]"><span className="text-[#9333ea]">●</span> FixerHub</h1>
          <p className="text-gray-500 mt-2">Log In to your Account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="relative">
            <Mail size={20} className="absolute left-4 top-4 text-gray-400" />
            <input type="email" name="email" required className="w-full bg-[#f1f5f9] rounded-2xl py-4 pl-12 pr-4 outline-none focus:ring-2 focus:ring-[#9333ea]/20" placeholder="Email" onChange={handleChange} />
          </div>

          <div className="relative">
            <Lock size={20} className="absolute left-4 top-4 text-gray-400" />
            <input type={showPassword ? "text" : "password"} name="password" required className="w-full bg-[#f1f5f9] rounded-2xl py-4 pl-12 pr-12 outline-none focus:ring-2 focus:ring-[#9333ea]/20" placeholder="Password" onChange={handleChange} />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-4 top-4 text-gray-400">
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          <button type="submit" className="w-full bg-[#9333ea] text-white font-bold py-4 rounded-2xl hover:bg-[#7e22ce] transition-all active:scale-[0.98]">Log In</button>
        </form>

        <div className="mt-8 text-center text-gray-500 text-sm">
          Don't have an account? <Link to="/register" className="text-[#9333ea] font-bold hover:underline">Create one</Link>
        </div>
      </div>
    </div>
  );
}

export default Login;