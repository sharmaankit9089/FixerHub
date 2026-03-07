import axios from "axios";

const API = axios.create({
baseURL: `${import.meta.env.VITE_API_BASE_URL}/api`, 
});

// Ye interceptor har request se pehle check karega ki token hai ya nahi
API.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

export default API;