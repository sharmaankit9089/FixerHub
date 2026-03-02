import { useState, useEffect } from "react";
import API from "../utils/axios";
import { useNavigate, Link } from "react-router-dom";
import { User, Mail, Lock, MapPin, Briefcase, KeyRound, Loader2 } from "lucide-react"; // Loader2 icon add kiya hai
import toast from "react-hot-toast";

function Register() {
  const navigate = useNavigate();
  const [activeRole, setActiveRole] = useState("customer");
  const [otpSent, setOtpSent] = useState(false);
  const [timer, setTimer] = useState(0);
  
  // Naya state: API call ke dauran loading dikhane ke liye
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);

  const [formData, setFormData] = useState({
    name: "", email: "", password: "", role: "customer", pincode: "", profession: "", otp: ""
  });

  useEffect(() => {
    let interval;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleRoleChange = (role) => {
    setActiveRole(role);
    setFormData({ ...formData, role: role });
  };

  const handleSendOtp = async () => {
    if (!formData.email) return toast.error("Please enter email first");
    
    try {
      setIsSendingOtp(true); // Button ko turant "Sending..." state me daalo
      await API.post("/auth/send-otp", { email: formData.email });
      setOtpSent(true);
      setTimer(60); // Timer start
      toast.success("OTP sent to your email!");
    } catch (error) {
      toast.error("Failed to send OTP");
    } finally {
      setIsSendingOtp(false); // API call khatam (chahe pass ho ya fail)
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!otpSent) return toast.error("Please verify your email first");
    
    try {
      setIsRegistering(true); // Registration ke time bhi loading dikhayein
      await API.post("/auth/register", formData);
      toast.success("Account created successfully!");
      navigate("/login");
    } catch (error) {
      toast.error(error.response?.data?.message || "Registration failed");
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f8fafc] py-12 px-4">
      <div className="flex bg-white p-1 rounded-full shadow-sm mb-8">
        <button onClick={() => handleRoleChange("customer")} className={`px-8 py-2 rounded-full font-medium ${activeRole === "customer" ? "bg-[#9333ea] text-white" : "text-gray-500"}`}>User</button>
        <button onClick={() => handleRoleChange("fixer")} className={`px-8 py-2 rounded-full font-medium ${activeRole === "fixer" ? "bg-[#9333ea] text-white" : "text-gray-500"}`}>Fixer</button>
      </div>

      <div className="w-full max-w-[450px] bg-white rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.05)] p-10">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-[#2d3748]"><span className="text-[#9333ea]">●</span> FixerHub</h1>
          <p className="text-gray-500 mt-2">Create your account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <User size={18} className="absolute left-4 top-3.5 text-gray-400" />
            <input type="text" name="name" required className="w-full bg-[#f1f5f9] rounded-2xl py-3.5 pl-11 pr-4 outline-none focus:ring-2 focus:ring-[#9333ea]/20" placeholder="Full Name" onChange={handleChange} />
          </div>

          <div className="relative flex gap-2">
            <div className="relative flex-1">
              <Mail size={18} className="absolute left-4 top-3.5 text-gray-400" />
              <input type="email" name="email" required disabled={otpSent || isSendingOtp} className={`w-full bg-[#f1f5f9] rounded-2xl py-3.5 pl-11 pr-4 outline-none ${(otpSent || isSendingOtp) && 'opacity-60'}`} placeholder="Email" onChange={handleChange} />
            </div>
            
            <button 
              type="button" 
              onClick={handleSendOtp} 
              disabled={timer > 0 || isSendingOtp} 
              className={`px-4 flex items-center justify-center rounded-2xl text-sm font-semibold transition-all min-w-[120px] ${
                (timer > 0 || isSendingOtp) 
                ? "bg-gray-300 text-gray-500 cursor-not-allowed" 
                : "bg-[#9333ea] text-white hover:bg-[#7e22ce]"
              }`}
            >
              {isSendingOtp ? (
                <><Loader2 size={16} className="animate-spin mr-2" /> Sending...</>
              ) : timer > 0 ? (
                `Resend in ${timer}s`
              ) : otpSent ? (
                'Resend OTP'
              ) : (
                'Send OTP'
              )}
            </button>
          </div>

          {otpSent && (
            <div className="relative animate-in fade-in zoom-in duration-300">
              <KeyRound size={18} className="absolute left-4 top-3.5 text-[#9333ea]" />
              <input type="text" name="otp" required className="w-full bg-[#f3e8ff] text-[#9333ea] font-bold tracking-widest rounded-2xl py-3.5 pl-11 pr-4 outline-none border border-[#d8b4fe]" placeholder="Enter 6-digit OTP" onChange={handleChange} />
            </div>
          )}

          <div className="relative">
            <Lock size={18} className="absolute left-4 top-3.5 text-gray-400" />
            <input type="password" name="password" required className="w-full bg-[#f1f5f9] rounded-2xl py-3.5 pl-11 pr-4 outline-none focus:ring-2 focus:ring-[#9333ea]/20" placeholder="Password" onChange={handleChange} />
          </div>

          <div className="relative">
            <MapPin size={18} className="absolute left-4 top-3.5 text-gray-400" />
            <input type="text" name="pincode" required className="w-full bg-[#f1f5f9] rounded-2xl py-3.5 pl-11 pr-4 outline-none focus:ring-2 focus:ring-[#9333ea]/20" placeholder="Pincode" onChange={handleChange} />
          </div>

          {activeRole === "fixer" && (
            <div className="relative animate-in fade-in slide-in-from-top-2 duration-300">
              <Briefcase size={18} className="absolute left-4 top-3.5 text-gray-400" />
              <input type="text" name="profession" required className="w-full bg-[#f1f5f9] rounded-2xl py-3.5 pl-11 pr-4 outline-none focus:ring-2 focus:ring-[#9333ea]/20" placeholder="Profession (e.g. Plumber)" onChange={handleChange} />
            </div>
          )}

          <button 
            type="submit" 
            disabled={isRegistering}
            className={`w-full text-white font-bold py-4 flex justify-center items-center rounded-2xl mt-6 transition-all shadow-[0_10px_20px_rgba(147,51,234,0.3)] ${
              isRegistering ? "bg-[#7e22ce] opacity-80 cursor-not-allowed" : "bg-[#9333ea] hover:bg-[#7e22ce] active:scale-[0.98]"
            }`}
          >
            {isRegistering ? <><Loader2 size={20} className="animate-spin mr-2" /> Creating Account...</> : "Create Account"}
          </button>
        </form>

        <div className="mt-8 text-center text-gray-500 text-sm">
          Already have an account? <Link to="/login" className="text-[#9333ea] font-bold hover:underline">Log In</Link>
        </div>
      </div>
    </div>
  );
}

export default Register;