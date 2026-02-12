import { useEffect, useState } from "react";
import API from "../utils/axios";

function Dashboard() {
  const user = JSON.parse(localStorage.getItem("user"));

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [myApplications, setMyApplications] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [newJob, setNewJob] = useState({
    title: "",
    description: "",
    budget: "",
    professionRequired: "",
    pincode: "",
  });

  useEffect(() => {
    if (user?.role === "customer") {
      fetchJobs();
      fetchReviews();
    }

    if (user?.role === "fixer") {
      fetchAvailableJobs();
      fetchMyApplications();
    }
  }, []);

  // ================= CUSTOMER JOBS =================

  const fetchJobs = async () => {
    try {
      const res = await API.get("/jobs/my-jobs", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      setJobs(res.data);
    } catch (error) {
      console.log(error);
    }
  };

  const completeJob = async (jobId) => {
    const rating = prompt("Enter rating (1-5):");
    const comment = prompt("Enter review comment:");

    if (!rating || !comment) return;

    try {
      await API.put(
        `/jobs/complete/${jobId}`,
        { rating, comment },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );

      alert("Job completed successfully!");
      fetchJobs();
      setApplications([]);
    } catch (error) {
      alert(error.response?.data?.message || "Error");
    }
  };

  // ================= FIXER JOB FEED =================

  const fetchReviews = async () => {
    try {
      const res = await API.get("/reviews/my", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      setReviews(res.data);
    } catch (error) {
      console.log(error);
    }
  };

  const fetchAvailableJobs = async () => {
    try {
      const res = await API.get("/jobs/available", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      setJobs(res.data);
    } catch (error) {
      console.log(error);
    }
  };

  // ================= POST JOB =================

  const handleJobChange = (e) => {
    setNewJob({
      ...newJob,
      [e.target.name]: e.target.value,
    });
  };

  const handleJobSubmit = async () => {
    try {
      await API.post("/jobs/create", newJob, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      alert("Job posted successfully");
      setShowForm(false);
      fetchJobs();
    } catch (error) {
      console.log(error);
    }
  };

  // ================= VIEW APPLICATIONS =================

  const viewApplications = async (jobId) => {
    try {
      const res = await API.get(`/applications/job/${jobId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      setApplications(res.data);
      setSelectedJobId(jobId);
    } catch (error) {
      console.log(error);
    }
  };

  const updateApplicationStatus = async (applicationId, status) => {
    try {
      await API.put(
        `/applications/${applicationId}`,
        { status },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );

      alert(`Application ${status}`);
      viewApplications(selectedJobId);
      fetchJobs();
    } catch (error) {
      console.log(error);
    }
  };

  // ================= FIXER APPLICATIONS =================

  const applyToJob = async (jobId) => {
    const quote = prompt("Enter your quote:");
    const pitch = prompt("Enter your pitch:");

    if (!quote || !pitch) return;

    try {
      await API.post(
        "/applications/apply",
        { jobId, quote, pitch },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );

      alert("Applied successfully");
      fetchAvailableJobs();
      fetchMyApplications();
    } catch (error) {
      alert(error.response?.data?.message || "Error");
    }
  };

  const fetchMyApplications = async () => {
    try {
      const res = await API.get("/applications/my", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });

      setMyApplications(res.data);
    } catch (error) {
      console.log(error);
    }
  };

  const retryApplication = async (jobId) => {
    const quote = prompt("Enter new quote:");
    const pitch = prompt("Enter updated pitch:");

    if (!quote || !pitch) return;

    try {
      await API.post(
        "/applications/apply",
        { jobId, quote, pitch },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      );

      alert("Application retried.");
      fetchMyApplications();
      fetchAvailableJobs();
    } catch (error) {
      alert(error.response?.data?.message || "Error");
    }
  };

  const markWorkDone = async (jobId) => {
  try {
    await API.put(
      `/jobs/work-done/${jobId}`,
      {},
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      }
    );

    alert("Work marked as completed.");
    fetchMyApplications();

  } catch (error) {
    alert(error.response?.data?.message || "Error");
  }
};

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Welcome, {user?.name}</h1>

      {/* ================= CUSTOMER ================= */}

      {user?.role === "customer" && (
        <>
          <button
            onClick={() => setShowForm(true)}
            className="mb-4 bg-blue-600 text-white px-4 py-2 rounded"
          >
            Post New Job
          </button>

          <h2 className="text-xl font-semibold mb-4">Your Posted Jobs</h2>

          {jobs.map((job) => (
            <div key={job._id} className="bg-white p-4 rounded shadow mb-4">
              <h3 className="text-lg font-bold">{job.title}</h3>
              <p className="text-gray-600">{job.description}</p>

              <div className="mt-2 text-sm">
                Budget: ₹{job.budget}
                <span
                  className={`ml-2 px-2 py-1 rounded text-white text-xs
                    ${job.status === "open" && "bg-blue-500"}
                    ${job.status === "in-progress" && "bg-yellow-500"}
                    ${job.status === "completed" && "bg-green-600"}
                  `}
                >
                  {job.status}
                </span>
              </div>

              <button
                onClick={() => viewApplications(job._id)}
                className="mt-3 bg-blue-600 text-white px-3 py-1 rounded"
              >
                View Applications
              </button>

              {job.status === "awaiting-confirmation" && (
                <button
                  onClick={() => completeJob(job._id)}
                  className="mt-3 ml-3 bg-purple-600 text-white px-3 py-1 rounded"
                >
                  Mark as Completed
                </button>
              )}
            </div>
          ))}

          {applications.length > 0 && (
            <div className="mt-8">
              <h2 className="text-xl font-bold mb-4">Applications</h2>

              {applications.map((app) => (
                <div key={app._id} className="bg-white p-4 rounded shadow mb-3">
                  <p className="font-semibold">
                    {app.fixer?.name} ({app.fixer?.profession})
                  </p>

                  <p>Quote: ₹{app.quote}</p>
                  <p className="text-gray-600">{app.pitch}</p>

                  <p className="text-sm mt-2">Status: {app.status}</p>

                  {app.status === "pending" && (
                    <div className="mt-2 space-x-2">
                      <button
                        onClick={() =>
                          updateApplicationStatus(app._id, "accepted")
                        }
                        className="bg-green-600 text-white px-3 py-1 rounded"
                      >
                        Accept
                      </button>

                      <button
                        onClick={() =>
                          updateApplicationStatus(app._id, "rejected")
                        }
                        className="bg-red-600 text-white px-3 py-1 rounded"
                      >
                        Reject
                      </button>
                    </div>
                  )}

                  {app.status === "accepted" && (
                    <div className="mt-2 bg-green-50 p-3 rounded">
                      <p>Fixer Contact: {app.fixer?.email}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* ================= FIXER ================= */}

      {user?.role === "fixer" && (
        <div className="space-y-8">
          <h2 className="text-xl font-semibold mb-4">My Applications</h2>

          {myApplications.map((app) => (
            <div key={app._id} className="bg-white p-4 rounded shadow">
              <h3 className="font-bold">{app.job?.title}</h3>

              <p>Quote: ₹{app.quote}</p>
              <p>Status: {app.status}</p>

              {app.status === "rejected" && app.retryCount < 1 && (
                <button
                  onClick={() => retryApplication(app.job?._id)}
                  className="mt-2 bg-yellow-500 text-white px-3 py-1 rounded"
                >
                  Retry Application
                </button>
              )}

              {app.status === "accepted" && (
                <div className="mt-2 bg-green-50 p-3 rounded">
                  <p className="font-semibold text-green-700">
                    🎉 You got this job!
                  </p>

                  <p>Customer: {app.job?.customer?.name}</p>

                  <p>Contact: {app.job?.customer?.email}</p>
                </div>
              )}
              {app.job?.status === "in-progress" && (
                <button
                  onClick={() => markWorkDone(app.job?._id)}
                  className="mt-2 bg-blue-600 text-white px-3 py-1 rounded"
                >
                  Mark Work as Done
                </button>
              )}
            </div>
          ))}
          <div>
            <h2 className="text-xl font-semibold mt-8 mb-4">
              Completed Jobs & Reviews
            </h2>

            {reviews.length === 0 ? (
              <p className="text-gray-500">No completed jobs yet.</p>
            ) : (
              <div className="grid gap-4">
                {reviews.map((review) => (
                  <div key={review._id} className="bg-white p-4 rounded shadow">
                    <h3 className="font-bold">{review.job?.title}</h3>

                    <p className="text-sm mt-1">⭐ Rating: {review.rating}/5</p>

                    <p className="text-gray-600 mt-1">"{review.comment}"</p>

                    <p className="text-xs mt-2 text-gray-500">
                      By: {review.customer?.name}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
