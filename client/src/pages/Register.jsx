import { useState } from "react";
import API from "../utils/axios";
import { useNavigate } from "react-router-dom";

function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "customer",
    pincode: "",
    profession: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async () => {
    try {
      await API.post("/auth/register", formData);
      alert("Registered successfully");
      navigate("/login");
    } catch (error) {
      alert(error.response?.data?.message || "Error");
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded shadow">
      <h2 className="text-2xl font-bold mb-4">Register</h2>

      <input
        name="name"
        placeholder="Full Name"
        className="w-full border p-2 mb-3 rounded"
        onChange={handleChange}
      />

      <input
        name="email"
        placeholder="Email"
        className="w-full border p-2 mb-3 rounded"
        onChange={handleChange}
      />

      <input
        type="password"
        name="password"
        placeholder="Password"
        className="w-full border p-2 mb-3 rounded"
        onChange={handleChange}
      />

      <select
        name="role"
        className="w-full border p-2 mb-3 rounded"
        onChange={handleChange}
      >
        <option value="customer">Customer</option>
        <option value="fixer">Fixer</option>
      </select>

      <input
        name="pincode"
        placeholder="Pincode"
        className="w-full border p-2 mb-3 rounded"
        onChange={handleChange}
      />

      {formData.role === "fixer" && (
        <input
          name="profession"
          placeholder="Profession (Plumber, Electrician)"
          className="w-full border p-2 mb-3 rounded"
          onChange={handleChange}
        />
      )}

      <button
        onClick={handleSubmit}
        className="w-full bg-blue-600 text-white p-2 rounded hover:bg-blue-700"
      >
        Register
      </button>
    </div>
  );
}

export default Register;
