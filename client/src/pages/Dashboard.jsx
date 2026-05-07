import { useEffect, useState } from "react";
import API from "../utils/axios";
import { User, Plus, Edit3, Clock, Activity, CheckCircle2, MapPin, Briefcase, X, Search, MessageSquareWarning, Star, Phone, Home, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import Skeleton from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { io } from "socket.io-client";

const socket = io("http://localhost:5000");

function Dashboard() {
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user")));
  const isFixer = user?.role === "fixer";

  // DYNAMIC THEME LOGIC
  const theme = {
    primaryBg: isFixer ? "bg-blue-600" : "bg-[#9333ea]",
    primaryHover: isFixer ? "hover:bg-blue-700" : "hover:bg-[#7e22ce]",
    primaryText: isFixer ? "text-blue-600" : "text-[#9333ea]",
    lightBg: isFixer ? "bg-blue-50" : "bg-purple-50",
    lightBorder: isFixer ? "border-blue-100" : "border-purple-100",
    focusRing: isFixer ? "focus:border-blue-500 focus:ring-blue-500/20" : "focus:border-[#9333ea] focus:ring-[#9333ea]/20",
    avatarIcon: isFixer ? <Briefcase size={40} /> : <User size={40} />
  };

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [stats, setStats] = useState(null);
  const [loadingStats, setLoadingStats] = useState(true);
  const navigate = useNavigate();

  // NAYA: Tab persistence logic
  const [activeTab, setActiveTab] = useState(localStorage.getItem("activeTab") || "pending");
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isAppsModalOpen, setIsAppsModalOpen] = useState(false);
  const [isEditProfileModalOpen, setIsEditProfileModalOpen] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);

  const [newJob, setNewJob] = useState({ title: "", description: "", budget: "", professionRequired: "", pincode: "", image: "" });
  const [isUploading, setIsUploading] = useState(false);
  const [editJobForm, setEditJobForm] = useState({ title: "", description: "", budget: "", professionRequired: "", pincode: "" });
  const [applyForm, setApplyForm] = useState({ quote: "", pitch: "" });
  const [reviewForm, setReviewForm] = useState({ rating: 0, comment: "" });
  const [hoverRating, setHoverRating] = useState(0);
  const [activeCounterId, setActiveCounterId] = useState(null);
  const [counterForm, setCounterForm] = useState({ quote: "", message: "" });

  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    mobile: user?.mobile || "",
    address: user?.address || "",
    city: user?.city || "",
    pincode: user?.pincode || "",
    profession: user?.profession || "",
  });

  useEffect(() => {
    fetchData();

    // SOCKET LISTEN: New Bid notification
    if (user && user.role === "customer") {
      socket.on("new_bid", (data) => {
        if (data.customerId === user._id || data.customerId === user.id) {
          toast.success("New bid received!", { icon: "🔔" });
          fetchData(); // Refresh list to update count
        }
      });
    }

    return () => socket.off("new_bid");
  }, []);

  const fetchData = async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }
    try {
      const config = { headers: { Authorization: `Bearer ${token}` } };

      // FRESH PROFILE FETCH
      try {
        const res = await API.get("/auth/profile", config);
        if (res.data && res.data._id) {
          setUser(res.data);
          localStorage.setItem("user", JSON.stringify(res.data));
        }
      } catch (profileErr) {
        console.error("Profile fetch failed:", profileErr);
        if (profileErr.response?.status === 401) {
          handleLogout();
          return;
        }
      }

      API.get("/stats", config).then(res => {
        setStats(res.data);
        setLoadingStats(false);
      }).catch(() => setLoadingStats(false));

      if (user?.role === "customer") {
        const res = await API.get("/jobs/my-jobs", config);
        setJobs(res.data);
      } else if (user?.role === "fixer") {
        const availRes = await API.get("/jobs/available", config);
        const appsRes = await API.get("/applications/my", config);
        setJobs(availRes.data);
        setMyApplications(appsRes.data);
      }
    } catch (error) {
      console.error("Dashboard fetchData error:", error);
      if (error.response?.status === 401) {
        handleLogout();
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("activeTab");
    toast.error("Session expired. Please login again.");
    navigate("/login");
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    localStorage.setItem("activeTab", tab);
  };

  const handlePostJob = async (e) => {
    e.preventDefault();
    try {
      await API.post("/jobs/create", newJob);
      toast.success("Task posted successfully!");
      setIsJobModalOpen(false);
      setNewJob({ title: "", description: "", budget: "", professionRequired: "", pincode: "", image: "" });
      fetchData();
    } catch (error) {
      toast.error("Failed to post task");
    }
  };

  const handleApply = async (e) => {
    e.preventDefault();
    try {
      await API.post("/applications/apply", { jobId: selectedJob._id, ...applyForm });
      toast.success("Bid sent!");
      setIsApplyModalOpen(false);
      setApplyForm({ quote: "", pitch: "" });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to apply");
    }
  };

  const updateAppStatus = async (appId, status, counterQuote = null, counterMessage = null) => {
    try {
      await API.put(`/applications/${appId}`, { status, counterQuote, counterMessage });
      toast.success(status === "counter-offered" ? "Counter Offer Sent!" : `Application ${status}`);
      setActiveCounterId(null);
      if (selectedJob) {
        const config = { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } };
        const res = await API.get(`/applications/job/${selectedJob._id}`, config);
        setApplications(res.data);
      }
      fetchData();
    } catch (error) {
      toast.error("Error updating status");
    }
  };

  const handleFixerCounterResponse = async (appId, action) => {
    try {
      const res = await API.put(`/applications/${appId}/counter`, { action });
      toast.success(res.data.message);
      fetchData();
    } catch (error) {
      toast.error("Failed to process action");
    }
  };

  const markFixerWorkDone = async (jobId) => {
    try {
      await API.put(`/jobs/work-done/${jobId}`);
      toast.success("Waiting for customer approval.");
      fetchData();
    } catch (error) {
      toast.error("Error updating job");
    }
  };

  const handleCompleteJob = async (e) => {
    e.preventDefault();
    if (!reviewForm.rating || reviewForm.rating === 0) return toast.error("Please select a star rating!");
    try {
      await API.put(`/jobs/complete/${selectedJob._id}`, reviewForm);
      toast.success("Review submitted!");
      setIsReviewModalOpen(false);
      setReviewForm({ rating: 0, comment: "" });
      fetchData();
    } catch (error) {
      toast.error("Error completing job");
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await API.put("/auth/profile", profileForm, config);
      localStorage.setItem("user", JSON.stringify({ ...user, ...res.data }));
      toast.success("Profile updated successfully!");
      setIsEditProfileModalOpen(false);
      window.location.reload();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update profile.");
    }
  };

  const viewApplications = async (job) => {
    try {
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: `Bearer ${token}` } };
      const res = await API.get(`/applications/job/${job._id}`, config);
      setApplications(res.data);
      setSelectedJob(job);
      setEditJobForm({ title: job.title, description: job.description, budget: job.budget, professionRequired: job.professionRequired, pincode: job.pincode });
      setActiveCounterId(null);
      setIsAppsModalOpen(true);
    } catch (error) {
      toast.error("Failed to fetch applications");
    }
  };

  const handleUpdateJob = async (e) => {
    e.preventDefault();
    try {
      await API.put(`/jobs/update/${selectedJob._id}`, editJobForm);
      toast.success("Task updated!");
      fetchData();
    } catch (error) {
      toast.error("Failed to update task");
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!window.confirm("Are you sure you want to delete this task?")) return;
    try {
      await API.delete(`/jobs/delete/${jobId}`);
      toast.success("Task deleted successfully!");
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete task");
    }
  };

  const handleChat = async (jobId, otherUserId) => {
    try {
      const token = localStorage.getItem("token");
      const res = await API.post("/chats", { userId: otherUserId, jobId }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      navigate("/chat", { state: { chatId: res.data._id, jobId, otherUser: res.data.members.find(m => m._id === otherUserId) } });
    } catch (err) {
      toast.error("Failed to open chat");
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIsUploading(true);
    const formData = new FormData();
    formData.append("image", file);
    try {
      const res = await API.post("/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      setNewJob({ ...newJob, image: res.data.imageUrl });
      toast.success("Image uploaded!");
    } catch (err) {
      toast.error("Image upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  const getFilteredData = () => {
    if (user?.role === "customer") {
      if (activeTab === "pending") return jobs.filter(j => j.status === "open");
      if (activeTab === "ongoing") return jobs.filter(j => j.status === "in-progress" || j.status === "awaiting-confirmation");
      if (activeTab === "completed") return jobs.filter(j => j.status === "completed");
    } else {
      if (activeTab === "pending") {
        const activeAppJobIds = myApplications.filter(app => app.status !== "rejected").map(app => app.job?._id?.toString());
        return jobs.filter(j => !activeAppJobIds.includes(j._id?.toString()));
      }
      if (activeTab === "ongoing") {
        return myApplications.filter(a => (a.status === "pending" || a.status === "accepted" || a.status === "counter-offered") && a.job?.status !== "completed");
      }
      if (activeTab === "completed") return myApplications.filter(a => a.job?.status === "completed");
    }
    return [];
  };

  const displayData = getFilteredData();

  return (
    <div className="max-w-6xl mx-auto">

      {/* TOP SECTION */}
      <div className={`bg-white rounded-3xl p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border mb-8 ${isFixer ? 'border-blue-100' : 'border-purple-100'}`}>
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex items-center gap-5">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center border-4 ${theme.lightBg} ${theme.primaryText} ${theme.lightBorder}`}>
              {theme.avatarIcon}
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
                {user?.name}
                <span className={`text-[10px] px-3 py-1 rounded-full uppercase tracking-wider font-bold ${theme.primaryBg} text-white`}>
                  {user?.role}
                </span>
              </h2>
              <p className="text-gray-500 font-medium">{user?.email}</p>
              {isFixer && (
                <div className="flex items-center gap-1.5 mt-1.5 text-yellow-600 bg-yellow-50 w-fit px-3 py-1 rounded-lg border border-yellow-200">
                  <Star size={14} className="fill-yellow-500" />
                  <span className="font-bold text-sm">{user?.averageRating || 0}</span>
                  <span className="text-xs text-yellow-700">({user?.totalReviews || 0} reviews)</span>
                </div>
              )}
              <button onClick={() => setIsEditProfileModalOpen(true)} className={`${theme.primaryText} text-sm font-semibold flex items-center gap-1 mt-1 hover:underline`}>
                <Edit3 size={14} /> Edit Profile
              </button>
            </div>
          </div>
          {user?.role === "customer" && (
            <button onClick={() => setIsJobModalOpen(true)} className={`${theme.primaryBg} text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 ${theme.primaryHover} shadow-md active:scale-95 transition-all`}>
              <Plus size={20} /> New Task
            </button>
          )}
        </div>

        <hr className={`my-8 ${isFixer ? 'border-blue-50' : 'border-purple-50'}`} />

        {/* STATS DASHBOARD */}
        <div className="mb-8 p-6 bg-gray-50 rounded-2xl border border-gray-100">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Performance Overview</h3>
          <div className={`grid grid-cols-2 ${isFixer ? 'md:grid-cols-5' : 'md:grid-cols-4'} gap-4`}>
            {loadingStats ? (
              Array(isFixer ? 5 : 4).fill(0).map((_, i) => <Skeleton key={i} height={80} className="rounded-xl" />)
            ) : (
              <>
                {isFixer ? (
                  <div className="bg-white p-4 rounded-xl shadow-sm border">
                    <p className="text-gray-500 text-sm font-medium">Available Tasks</p>
                    <p className="text-2xl font-bold text-gray-800">{stats?.availableJobs || 0}</p>
                  </div>
                ) : (
                  <div className="bg-white p-4 rounded-xl shadow-sm border">
                    <p className="text-gray-500 text-sm font-medium">Pending Tasks</p>
                    <p className="text-2xl font-bold text-gray-800">{stats?.pendingJobs || 0}</p>
                  </div>
                )}
                <div className="bg-white p-4 rounded-xl shadow-sm border">
                  <p className="text-gray-500 text-sm font-medium">Ongoing Work</p>
                  <p className="text-2xl font-bold text-orange-500">{stats?.ongoingJobs || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-sm border">
                  <p className="text-gray-500 text-sm font-medium">Completed</p>
                  <p className="text-2xl font-bold text-gray-800">{stats?.completedJobs || 0}</p>
                </div>
                <div className="bg-white p-4 rounded-xl shadow-sm border">
                  <p className="text-gray-500 text-sm font-medium">{isFixer ? "Total Earned" : "Total Spent"}</p>
                  <p className="text-2xl font-bold text-green-600">₹{stats?.totalMoney || 0}</p>
                </div>
                {isFixer && (
                  <div className="bg-white p-4 rounded-xl shadow-sm border">
                    <p className="text-gray-500 text-sm font-medium">Success Rate</p>
                    <p className="text-2xl font-bold text-blue-600">{stats?.successRate || 0}%</p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* TAB 1 */}
          <button onClick={() => handleTabChange("pending")} className={`flex items-center justify-center gap-2 p-4 rounded-2xl font-bold border-2 transition-all ${activeTab === "pending" ? `${theme.primaryText} ${theme.lightBg} border-current` : "border-gray-100 text-gray-500 hover:border-gray-200"}`}>
            {isFixer ? <><Search size={20} /> Available Tasks</> : <><Clock size={20} /> Pending Tasks</>}
          </button>

          {/* TAB 2 (Color changes based on role to differentiate) */}
          <button onClick={() => handleTabChange("ongoing")} className={`flex items-center justify-center gap-2 p-4 rounded-2xl font-bold border-2 transition-all ${activeTab === "ongoing" ? (isFixer ? "border-orange-500 bg-orange-50 text-orange-600" : "border-blue-500 bg-blue-50 text-blue-600") : "border-gray-100 text-gray-500 hover:border-gray-200"}`}>
            <Activity size={20} /> {isFixer ? "My Ongoing Work" : "Ongoing Tasks"}
          </button>

          {/* TAB 3 */}
          <button onClick={() => handleTabChange("completed")} className={`flex items-center justify-center gap-2 p-4 rounded-2xl font-bold border-2 transition-all ${activeTab === "completed" ? "border-green-500 bg-green-50 text-green-600" : "border-gray-100 text-gray-500 hover:border-gray-200"}`}>
            <CheckCircle2 size={20} /> {isFixer ? "Completed Work" : "Completed Tasks"}
          </button>
        </div>
      </div>

      {/* MAIN CONTENT LIST */}
      <div className="space-y-4">
        {displayData.length === 0 ? (
          <div className={`text-center py-12 bg-white rounded-3xl border border-dashed ${theme.lightBorder}`}>
            <p className="text-gray-400 font-medium">No tasks found here.</p>
          </div>
        ) : (
          displayData.map((item, index) => {
            const jobData = isFixer && activeTab !== "pending" ? item.job : item;
            return (
              <div key={index} className={`bg-white p-6 rounded-2xl shadow-sm border hover:shadow-md transition-all ${activeTab === 'ongoing' ? (isFixer ? 'border-orange-100' : 'border-blue-100') : 'border-gray-100'}`}>

                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="w-full flex gap-4">
                    {jobData?.image && (
                      <img src={jobData.image} alt="Task" className="w-24 h-24 rounded-lg object-cover border shadow-sm" />
                    )}
                    <div>
                      <h3 className="text-lg font-bold text-gray-800">{jobData?.title}</h3>
                      <p className="text-gray-500 text-sm mt-1">{jobData?.description}</p>
                      <div className="flex flex-wrap gap-3 mt-3 text-sm font-medium items-center">
                        <span className="text-green-600 bg-green-50 px-3 py-1 rounded-lg">Budget: ₹{jobData?.budget}</span>
                        <span className={`${theme.primaryText} ${theme.lightBg} px-3 py-1 rounded-lg flex items-center gap-1`}><MapPin size={14} /> {jobData?.pincode}</span>
                        {isFixer && activeTab !== "pending" && (
                          <span className="text-orange-600 bg-orange-50 px-3 py-1 rounded-lg">My Bid: ₹{item.quote}</span>
                        )}
                      </div>

                      {/* Fixer Counter Offer Box */}
                      {isFixer && activeTab === "ongoing" && item.status === "counter-offered" && (
                        <div className="mt-4 bg-orange-50 border border-orange-200 p-4 rounded-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                          <div>
                            <p className="font-bold text-orange-700 flex items-center gap-2"><MessageSquareWarning size={16} /> Customer Counter Offer: ₹{item.counterQuote}</p>
                            <p className="text-sm text-orange-600 italic mt-1">"{item.counterMessage}"</p>
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => handleFixerCounterResponse(item._id, "accept")} className="bg-orange-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-orange-700 transition-colors">Accept Price</button>
                            <button onClick={() => handleFixerCounterResponse(item._id, "reject")} className="bg-white border border-orange-300 text-orange-600 px-4 py-2 rounded-lg text-sm font-bold hover:bg-orange-100 transition-colors">Decline</button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-2 flex-col items-end whitespace-nowrap">
                    {/* Customer Buttons */}
                    {!isFixer && jobData?.status === "open" && (
                      <div className="flex gap-2">
                        <button onClick={() => handleDeleteJob(jobData._id)} className="bg-red-50 text-red-600 border border-red-100 p-2 rounded-xl hover:bg-red-100 transition-all shadow-sm" title="Delete Task">
                          <Trash2 size={18} />
                        </button>
                        <button onClick={() => viewApplications(jobData)} className="relative bg-gray-900 text-white px-5 py-2 rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-black transition-all">
                          View Bids

                          {/* Pulsing indicator for new bids */}
                          {jobData?.applicationCount > 0 && jobData.status === "open" && (
                            <span className="absolute -top-1 -right-1 flex h-3 w-3">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-3 w-3 bg-[#9333ea]"></span>
                            </span>
                          )}
                        </button>
                      </div>
                    )}
                    {!isFixer && jobData?.status === "in-progress" && (
                      <span className="bg-blue-50 text-blue-600 border border-blue-100 px-4 py-2 rounded-xl text-sm font-bold">In Progress</span>
                    )}
                    {!isFixer && jobData?.status === "awaiting-confirmation" && (
                      <button onClick={() => { setSelectedJob(jobData); setIsReviewModalOpen(true); }} className="bg-green-600 text-white px-4 py-2 rounded-xl text-sm font-bold animate-pulse hover:bg-green-700 shadow-lg hover:shadow-green-500/50">Confirm & Review</button>
                    )}

                    {/* Fixer Buttons */}
                    {isFixer && activeTab === "pending" && (
                      <button onClick={() => { setSelectedJob(jobData); setIsApplyModalOpen(true); }} className={`${theme.primaryBg} text-white px-6 py-2 rounded-xl text-sm font-bold ${theme.primaryHover} shadow-md active:scale-95 transition-all`}>Send Bid</button>
                    )}
                    {isFixer && activeTab === "ongoing" && item.status !== "counter-offered" && (
                      <span className={`px-4 py-2 rounded-xl text-sm font-bold border ${item.status === 'pending' ? 'bg-yellow-50 text-yellow-600 border-yellow-200' : item.status === 'accepted' ? 'bg-green-50 text-green-600 border-green-200' : 'bg-red-50 text-red-600 border-red-200'}`}>
                        Status: {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                      </span>
                    )}
                    {isFixer && activeTab === "ongoing" && item.status === "accepted" && jobData?.status === "in-progress" && (
                      <button onClick={() => markFixerWorkDone(jobData?._id)} className={`${theme.primaryBg} text-white px-4 py-2 mt-2 rounded-xl text-sm font-bold ${theme.primaryHover} transition-all animate-pulse shadow-lg`}>Mark as Completed</button>
                    )}

                    {/* Common Finished Tag */}
                    {jobData?.status === "completed" && (
                      <span className="bg-gray-100 text-gray-500 px-4 py-2 rounded-xl text-sm font-bold">Finished</span>
                    )}
                  </div>
                </div>

                {/* CONTACT DETAILS SECTION */}
                {(activeTab === "ongoing" || activeTab === "completed") && (
                  <>
                    {!isFixer && item.acceptedFixer && (
                      <div className={`mt-5 p-5 ${theme.lightBg} rounded-2xl border ${theme.lightBorder} animate-in fade-in duration-300`}>
                        <h4 className={`text-sm font-bold ${theme.primaryText} mb-3 uppercase tracking-wider`}>Fixer Contact Details</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-gray-700">
                          <p className="flex items-center gap-2"><Briefcase size={16} className={theme.primaryText} /> <strong>{item.acceptedFixer.name}</strong> ({item.acceptedFixer.profession})</p>
                          <p className="flex items-center gap-2"><Phone size={16} className={theme.primaryText} /> {item.acceptedFixer.mobile || "Not Provided"}</p>
                          <p className="flex items-center gap-2"><Home size={16} className={theme.primaryText} /> {item.acceptedFixer.address ? `${item.acceptedFixer.address}, ${item.acceptedFixer.city}` : "Not Provided"}</p>
                        </div>
                        <button onClick={() => handleChat(item._id, item.acceptedFixer._id)} className={`mt-3 w-full bg-white ${theme.primaryText} font-bold py-2 border ${theme.lightBorder} rounded-xl hover:bg-gray-50 flex justify-center items-center gap-2`}><MessageSquareWarning size={16} /> Message Fixer</button>
                      </div>
                    )}

                    {isFixer && item.status === "accepted" && item.job?.customer && (
                      <div className={`mt-5 p-5 ${theme.lightBg} rounded-2xl border ${theme.lightBorder} animate-in fade-in duration-300`}>
                        <h4 className={`text-sm font-bold ${theme.primaryText} mb-3 uppercase tracking-wider`}>Customer Contact Details</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-gray-700">
                          <p className="flex items-center gap-2"><User size={16} className={theme.primaryText} /> <strong>{item.job.customer.name}</strong></p>
                          <p className="flex items-center gap-2"><Phone size={16} className={theme.primaryText} /> {item.job.customer.mobile || "Not Provided"}</p>
                          <p className="flex items-center gap-2"><Home size={16} className={theme.primaryText} /> {item.job.customer.address ? `${item.job.customer.address}, ${item.job.customer.city}` : "Not Provided"}</p>
                        </div>
                        <button onClick={() => handleChat(item.job._id, item.job.customer._id)} className={`mt-3 w-full bg-white ${theme.primaryText} font-bold py-2 border ${theme.lightBorder} rounded-xl hover:bg-gray-50 flex justify-center items-center gap-2`}><MessageSquareWarning size={16} /> Message Customer</button>
                      </div>
                    )}
                  </>
                )}

                {/* COMPACT REVIEW SECTION */}
                {activeTab === "completed" && item.review && (
                  <div className="mt-4 p-3 bg-yellow-50 rounded-xl border border-yellow-200 flex flex-col sm:flex-row items-start sm:items-center gap-3 animate-in fade-in duration-300">
                    <div className="min-w-fit">
                      <h4 className="text-[10px] font-bold text-yellow-700 uppercase mb-0.5">
                        {isFixer ? "Customer Review" : "Your Review"}
                      </h4>
                      <div className="flex items-center">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star key={star} size={14} className={star <= item.review.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"} />
                        ))}
                        <span className="text-xs font-bold text-gray-800 ml-1.5">{item.review.rating}.0</span>
                      </div>
                    </div>
                    {item.review.comment && (
                      <p className="text-xs text-gray-600 italic bg-white px-3 py-1.5 rounded-lg border border-yellow-100 w-full sm:w-auto flex-1">
                        "{item.review.comment}"
                      </p>
                    )}
                  </div>
                )}

              </div>
            );
          })
        )}
      </div>

      {/* ================= MODALS ================= */}

      {/* EDIT PROFILE MODAL */}
      {isEditProfileModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 w-full max-w-2xl relative animate-in zoom-in-95 duration-200">
            <button onClick={() => setIsEditProfileModalOpen(false)} className="absolute right-4 top-4 text-gray-400 hover:text-gray-800 bg-gray-100 p-2 rounded-full"><X size={20} /></button>
            <h2 className="text-2xl font-bold mb-6 text-gray-800">Edit Profile</h2>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Email</label>
                  <input type="email" value={user?.email || ""} disabled className="w-full bg-gray-100 text-gray-500 rounded-xl p-3 outline-none cursor-not-allowed border" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Full Name</label>
                  <input type="text" required className={`w-full bg-white border border-gray-200 rounded-xl p-3 outline-none transition-all ${theme.focusRing}`} value={profileForm.name} onChange={e => setProfileForm({ ...profileForm, name: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Mobile Number</label>
                  <input type="text" placeholder="+91..." required className={`w-full bg-white border border-gray-200 rounded-xl p-3 outline-none transition-all ${theme.focusRing}`} value={profileForm.mobile} onChange={e => setProfileForm({ ...profileForm, mobile: e.target.value })} />
                </div>
                {isFixer ? (
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Profession</label>
                    <input type="text" required className={`w-full bg-white border border-gray-200 rounded-xl p-3 outline-none transition-all ${theme.focusRing}`} value={profileForm.profession} onChange={e => setProfileForm({ ...profileForm, profession: e.target.value })} />
                  </div>
                ) : <div className="hidden md:block"></div>}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Full Address</label>
                <input type="text" placeholder="House No, Street, Area" required className={`w-full bg-white border border-gray-200 rounded-xl p-3 outline-none transition-all ${theme.focusRing}`} value={profileForm.address} onChange={e => setProfileForm({ ...profileForm, address: e.target.value })} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">City</label>
                  <input type="text" required className={`w-full bg-white border border-gray-200 rounded-xl p-3 outline-none transition-all ${theme.focusRing}`} value={profileForm.city} onChange={e => setProfileForm({ ...profileForm, city: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Pincode</label>
                  <input type="text" required className={`w-full bg-white border border-gray-200 rounded-xl p-3 outline-none transition-all ${theme.focusRing}`} value={profileForm.pincode} onChange={e => setProfileForm({ ...profileForm, pincode: e.target.value })} />
                </div>
              </div>

              <button type="submit" className={`w-full ${theme.primaryBg} text-white font-bold py-3.5 rounded-xl mt-4 ${theme.primaryHover} active:scale-[0.98] transition-all`}>Save Changes</button>
            </form>
          </div>
        </div>
      )}

      {/* COMPLETE & REVIEW MODAL */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md relative animate-in zoom-in-95 duration-200 shadow-2xl border border-gray-100">
            <button onClick={() => setIsReviewModalOpen(false)} className="absolute right-4 top-4 text-gray-400 hover:bg-gray-100 p-2 rounded-full transition-all"><X size={20} /></button>
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3"><CheckCircle2 size={32} className="text-green-600" /></div>
              <h2 className="text-2xl font-bold text-gray-800">Job Complete!</h2>
              <p className="text-gray-500 text-sm mt-1">Please rate the fixer's work</p>
            </div>
            <form onSubmit={handleCompleteJob} className="space-y-5">
              <div className="flex flex-col items-center">
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button key={star} type="button" className="focus:outline-none transition-transform transform hover:scale-110" onMouseEnter={() => setHoverRating(star)} onMouseLeave={() => setHoverRating(0)} onClick={() => setReviewForm({ ...reviewForm, rating: star })}>
                      <Star size={40} className={`transition-colors duration-200 ${(hoverRating || reviewForm.rating) >= star ? "fill-yellow-400 text-yellow-400 drop-shadow-sm" : "text-gray-200"}`} />
                    </button>
                  ))}
                </div>
                <span className="text-sm font-semibold text-gray-400 mt-2 uppercase">{reviewForm.rating === 0 ? "Select Stars" : `${reviewForm.rating} Out of 5 Stars`}</span>
              </div>
              <textarea placeholder="Write your review here... (Optional)" className="w-full bg-gray-50 rounded-2xl p-4 h-28 outline-none border focus:border-green-500 focus:bg-white transition-all resize-none" value={reviewForm.comment} onChange={e => setReviewForm({ ...reviewForm, comment: e.target.value })} />
              <button type="submit" className="w-full bg-green-600 text-white font-bold py-3.5 rounded-2xl hover:bg-green-700 shadow-lg hover:shadow-green-500/30 active:scale-[0.98] transition-all">Submit Review</button>
            </form>
          </div>
        </div>
      )}

      {/* TASK EDIT & BIDS MODAL (CUSTOMER ONLY) */}
      {isAppsModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-3xl relative max-h-[90vh] overflow-y-auto shadow-2xl">
            <button onClick={() => setIsAppsModalOpen(false)} className="absolute right-4 top-4 text-gray-400 bg-gray-100 p-2 rounded-full"><X size={20} /></button>
            <h2 className="text-2xl font-bold mb-6 text-gray-800 flex items-center gap-2"><Activity size={24} className={theme.primaryText} /> Task Manager</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className={`p-5 rounded-2xl border ${theme.lightBg} ${theme.lightBorder}`}>
                <h3 className="text-lg font-bold text-gray-800 mb-4"><Edit3 size={18} className="inline mr-2" /> Edit Details</h3>
                <form onSubmit={handleUpdateJob} className="space-y-3">
                  {applications.length > 0 && <div className="bg-red-50 border border-red-200 text-red-600 text-xs p-3 rounded-lg font-medium">⚠️ Edit disabled. Fixers have already placed bids.</div>}
                  <div><label className="text-xs font-semibold text-gray-500 uppercase">Title</label><input type="text" disabled={applications.length > 0} required className={`w-full bg-white rounded-xl p-2.5 outline-none border ${theme.focusRing} disabled:bg-gray-100 disabled:text-gray-400`} value={editJobForm.title} onChange={e => setEditJobForm({ ...editJobForm, title: e.target.value })} /></div>
                  <div className="flex gap-3">
                    <div className="w-1/2"><label className="text-xs font-semibold text-gray-500 uppercase">Budget</label><input type="number" disabled={applications.length > 0} required className={`w-full bg-white rounded-xl p-2.5 outline-none border ${theme.focusRing} disabled:bg-gray-100 disabled:text-gray-400`} value={editJobForm.budget} onChange={e => setEditJobForm({ ...editJobForm, budget: e.target.value })} /></div>
                  </div>
                  <button type="submit" disabled={applications.length > 0} className={`w-full ${theme.primaryBg} text-white font-bold py-2.5 rounded-xl mt-2 disabled:bg-gray-300 transition-all`}>Save Changes</button>
                </form>
              </div>
              <div className="flex flex-col h-full">
                <h3 className="text-lg font-bold text-gray-800 mb-4"><User size={18} className="inline mr-2" /> Bids Received <span className={`${theme.lightBg} ${theme.primaryText} px-2 py-0.5 rounded-full text-xs`}>{applications.length}</span></h3>
                <div className="space-y-3 overflow-y-auto pr-2 pb-2" style={{ maxHeight: '400px' }}>
                  {applications.length === 0 ? (
                    <div className="text-center py-10 bg-gray-50 rounded-2xl border border-dashed"><p className="text-gray-400 font-medium">No bids yet.</p></div>
                  ) : (
                    applications.map(app => (
                      <div key={app._id} className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm relative">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-bold text-gray-800">
                              {app.fixer?.name}

                              <span className="flex items-center gap-1 bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-md text-xs border border-yellow-200">
                                <Star size={12} className="fill-yellow-500 text-yellow-500" />
                                <span className="font-bold">{app.fixer?.averageRating || 0}</span>
                                <span className="text-[10px]">({app.fixer?.totalReviews || 0})</span>
                              </span>

                            </p>
                          </div>
                          <span className="bg-green-50 text-green-600 font-bold px-3 py-1 rounded-lg text-sm">₹{app.quote}</span>
                        </div>
                        <p className="text-gray-600 text-sm mt-3 bg-gray-50 p-3 rounded-xl italic">"{app.pitch}"</p>

                        {app.status === "pending" && activeCounterId !== app._id && (
                          <div className="flex flex-col gap-2 mt-4">
                            <div className="flex gap-2">
                              <button onClick={() => updateAppStatus(app._id, "accepted")} className="bg-gray-900 text-white px-3 py-2 rounded-xl text-sm font-bold flex-1 hover:bg-black">Accept</button>
                              <button onClick={() => updateAppStatus(app._id, "rejected")} className="bg-red-50 text-red-600 border border-red-200 px-3 py-2 rounded-xl text-sm font-bold flex-1 hover:bg-red-100">Reject</button>
                            </div>
                            {/* <button onClick={() => { setActiveCounterId(app._id); setCounterForm({quote: "", message: ""}); }} className="w-full bg-orange-50 text-orange-600 border border-orange-200 py-2 rounded-xl text-sm font-bold hover:bg-orange-100 mt-1">Send Counter Offer</button> */}
                          </div>
                        )}

                        {activeCounterId === app._id && (
                          <div className="mt-4 bg-orange-50 p-3 rounded-xl border border-orange-200">
                            <h4 className="text-xs font-bold text-orange-700 uppercase mb-2">Negotiate Price</h4>
                            <input type="number" placeholder="New Amount (₹)" className="w-full bg-white p-2 rounded-lg text-sm border outline-none mb-2" value={counterForm.quote} onChange={e => setCounterForm({ ...counterForm, quote: e.target.value })} />
                            <textarea placeholder="Write a message..." className="w-full bg-white p-2 rounded-lg text-sm border outline-none h-16" value={counterForm.message} onChange={e => setCounterForm({ ...counterForm, message: e.target.value })} />
                            <div className="flex gap-2 mt-2">
                              <button onClick={() => updateAppStatus(app._id, "counter-offered", counterForm.quote, counterForm.message)} className="bg-orange-600 text-white px-3 py-1.5 rounded-lg text-sm font-bold flex-1">Send Offer</button>
                              <button onClick={() => setActiveCounterId(null)} className="bg-white text-gray-500 border px-3 py-1.5 rounded-lg text-sm font-bold">Cancel</button>
                            </div>
                          </div>
                        )}
                        {app.status === "counter-offered" && <div className="mt-3 text-orange-600 font-bold text-sm text-center bg-orange-50 py-2 rounded-lg">Counter Offer Sent: ₹{app.counterQuote}</div>}
                        {app.status === "rejected" && <div className="mt-3 text-red-500 font-bold text-sm text-center bg-red-50 py-2 rounded-lg">Offer Rejected</div>}
                        {app.status === "accepted" && <div className="mt-3 text-green-600 font-bold text-sm text-center bg-green-50 py-2 rounded-lg">Offer Accepted</div>}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* FIXER SEND BID MODAL */}
      {isApplyModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md relative animate-in zoom-in-95 duration-200">
            <button onClick={() => setIsApplyModalOpen(false)} className="absolute right-4 top-4 text-gray-400"><X size={24} /></button>
            <h2 className="text-xl font-bold mb-2">Send Bid for: <span className={theme.primaryText}>{selectedJob?.title}</span></h2>
            <form onSubmit={handleApply} className="space-y-4 mt-4">
              <div><input type="number" placeholder="Enter your price" required className={`w-full bg-gray-50 rounded-xl p-3 border outline-none transition-all ${theme.focusRing}`} value={applyForm.quote} onChange={e => setApplyForm({ ...applyForm, quote: e.target.value })} /></div>
              <div><textarea placeholder="Why are you the best for this job?" required className={`w-full bg-gray-50 rounded-xl p-3 border outline-none transition-all h-24 ${theme.focusRing}`} value={applyForm.pitch} onChange={e => setApplyForm({ ...applyForm, pitch: e.target.value })} /></div>
              <button type="submit" className={`w-full ${theme.primaryBg} text-white font-bold py-3 rounded-xl active:scale-95 transition-all`}>Send Bid</button>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOMER POST JOB MODAL */}
      {isJobModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex justify-center items-center z-50 p-4">
          <div className="bg-white p-8 rounded-3xl w-full max-w-md relative animate-in zoom-in-95 duration-200">
            <button onClick={() => setIsJobModalOpen(false)} className="absolute right-4 top-4"><X size={20} /></button>
            <h2 className="text-2xl font-bold mb-4">Post Task</h2>
            <form onSubmit={handlePostJob} className="space-y-3">
              <input type="text" placeholder="Title" required className={`w-full bg-gray-50 p-3 rounded-xl border outline-none ${theme.focusRing}`} value={newJob.title} onChange={e => setNewJob({ ...newJob, title: e.target.value })} />
              <textarea placeholder="Description" required className={`w-full bg-gray-50 p-3 rounded-xl border h-20 outline-none ${theme.focusRing}`} value={newJob.description} onChange={e => setNewJob({ ...newJob, description: e.target.value })} />
              <div className="flex gap-2">
                <input type="number" placeholder="Budget" className={`w-1/2 bg-gray-50 p-3 rounded-xl border outline-none ${theme.focusRing}`} value={newJob.budget} onChange={e => setNewJob({ ...newJob, budget: e.target.value })} />
                <input type="text" placeholder="Pincode" className={`w-1/2 bg-gray-50 p-3 rounded-xl border outline-none ${theme.focusRing}`} value={newJob.pincode} onChange={e => setNewJob({ ...newJob, pincode: e.target.value })} />
              </div>
              <input type="text" placeholder="Profession Required" required className={`w-full bg-gray-50 p-3 rounded-xl border outline-none ${theme.focusRing}`} value={newJob.professionRequired} onChange={e => setNewJob({ ...newJob, professionRequired: e.target.value })} />
              <div className="flex items-center gap-2">
                <input type="file" accept="image/*" onChange={handleImageUpload} className="text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100" />
                {isUploading && <span className="text-xs text-purple-600 animate-pulse">Uploading...</span>}
              </div>
              {newJob.image && <img src={newJob.image} alt="Preview" className="h-20 w-20 object-cover rounded-lg shadow-sm border" />}
              <button disabled={isUploading} className={`w-full ${theme.primaryBg} ${theme.primaryHover} text-white py-3 rounded-xl font-bold active:scale-95 transition-all disabled:opacity-50`}>Post</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;