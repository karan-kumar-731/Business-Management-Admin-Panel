import axios from "axios";

const api = axios.create({
  baseURL: "https://192.168.1.95:5000", // Adjust based on environment
  timeout: 30000, // Increased timeout to 30 seconds
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;