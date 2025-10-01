import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import axios from "axios";
import "../css/Dashboard.css";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const Dashboard = () => {
  const navigate = useNavigate();
  const [statusCounts, setStatusCounts] = useState({
    "In Progress": 0,
    Completed: 0,
    Pending: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [taskCreated, setTaskCreated] = useState(false);
  const [checkInTime, setCheckInTime] = useState(null);
  const [checkOutTime, setCheckOutTime] = useState(null);
  const [tasksEdited, setTasksEdited] = useState(false);

  useEffect(() => {
    fetchProjects();
    fetchAttendance();

    const storedTaskCreated = localStorage.getItem("taskCreated");
    const storedTasksEdited = localStorage.getItem("tasksEdited");
    const lastResetDate = localStorage.getItem("lastResetDate");

    const today = new Date().toISOString().split("T")[0];

    if (lastResetDate !== today) {
      localStorage.removeItem("checkInTime");
      localStorage.removeItem("checkOutTime");
      localStorage.removeItem("tasksEdited");
      localStorage.setItem("lastResetDate", today);
      setTasksEdited(false);
    }

    if (storedTaskCreated === "true") setTaskCreated(true);
    if (storedTasksEdited === "true") setTasksEdited(true);
  }, []);

  const fetchProjects = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("      http://localhost:8005/project/getAll", {
        headers: { "user-email": localStorage.getItem("userEmail") || "unknown@pragyavani.com" },
      });
      if (!response.ok) throw new Error("Network response was not ok");
      const result = await response.json();
      const projects = result.data || [];

      const counts = projects.reduce(
        (acc, project) => {
          const status = project.status in acc ? project.status : "Pending";
          acc[status] = (acc[status] || 0) + 1;
          return acc;
        },
        { "In Progress": 0, Completed: 0, Pending: 0 }
      );
      setStatusCounts(counts);
      setError(null);
    } catch (error) {
      setError("Failed to load project data. Please try again later.");
      console.error("Error fetching projects:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAttendance = async () => {
    try {
      const userEmail = localStorage.getItem("userEmail");
      const response = await axios.post(
        "      http://localhost:8005/api/attendance/get",
        { userEmail },
        { headers: { "user-email": userEmail || "unknown@pragyavani.com" } }
      );
      const attendance = response.data.attendance;
      if (attendance.length > 0) {
        const latest = attendance[0];
        if (latest.checkInTime) setCheckInTime(new Date(latest.checkInTime));
        if (latest.checkOutTime) setCheckOutTime(new Date(latest.checkOutTime));
      }
    } catch (error) {
      console.error("Error fetching attendance:", error);
    }
  };

  const handleCreateTask = () => {
    navigate("/createtask");
  };

  const handleViewTask = () => {
    navigate("/viewtask");
  };

  const handleAttendance = () => {
    navigate("/attend");
  };

  const handleCheckIn = async () => {
    const today = new Date();
    const userEmail = localStorage.getItem("userEmail");
    const taskId = localStorage.getItem("latestTaskId");

    // Check if tasks are created
    if (!taskCreated) {
      alert("Please create and submit at least 5 tasks before checking in.");
      return;
    }

    // Check if already checked in today
    if (checkInTime) {
      const lastCheckIn = new Date(checkInTime);
      const timeDiff = today - lastCheckIn;
      const hoursSinceLastCheckIn = timeDiff / (1000 * 60 * 60);

      if (lastCheckIn.toDateString() === today.toDateString()) {
        alert("You have already checked in today. You can only check in once per day.");
        return;
      }

      if (hoursSinceLastCheckIn < 24) {
        const hoursRemaining = (24 - hoursSinceLastCheckIn).toFixed(2);
        alert(`You can check in again after ${hoursRemaining} hours from your last check-in.`);
        return;
      }
    }

    // Check if already checked out today
    if (checkOutTime && new Date(checkOutTime).toDateString() === today.toDateString()) {
      alert("You have already checked out today. You cannot check in again until tomorrow.");
      return;
    }

    try {
      const response = await axios.post(
        "      http://localhost:8005/api/attendance/checkin",
        { userEmail, taskId },
        { headers: { "user-email": userEmail || "unknown@pragyavani.com" } }
      );
      const now = new Date(response.data.data.checkInTime);
      setCheckInTime(now);
      localStorage.setItem("checkInTime", now.toISOString());
      alert("Check-In successful!");
    } catch (error) {
      alert(error.response?.data?.message || "Failed to check in");
      console.error("Check-In Error:", error);
    }
  };

  const handleCheckOut = async () => {
    const userEmail = localStorage.getItem("userEmail");
    const taskId = localStorage.getItem("latestTaskId");

    if (!checkInTime) {
      alert("You need to check in first.");
      return;
    }

    if (!tasksEdited) {
      alert("You must update at least one task's status or add a comment before checking out.");
      return;
    }

    try {
      const response = await axios.post(
        "      http://localhost:8005/api/attendance/checkout",
        { userEmail, taskId },
        { headers: { "user-email": userEmail || "unknown@pragyavani.com" } }
      );
      const now = new Date(response.data.data.checkOutTime);
      setCheckOutTime(now);
      setTasksEdited(false);
      localStorage.setItem("checkOutTime", now.toISOString());
      localStorage.removeItem("tasksEdited");
      alert("Check-Out successful!");
    } catch (error) {
      alert(error.response?.data?.message || "Failed to check out");
      console.error("Check-Out Error:", error);
    }
  };

  const handleTaskUpdate = () => {
    setTasksEdited(true);
    localStorage.setItem("tasksEdited", "true");
  };

  const formatTime = (date) =>
    date ? new Date(date).toLocaleTimeString() + " on " + new Date(date).toLocaleDateString() : "-";

  const chartData = {
    labels: ["In Progress", "Completed", "Pending"],
    datasets: [
      {
        label: "Project Status",
        data: [statusCounts["In Progress"], statusCounts.Completed, statusCounts.Pending],
        backgroundColor: ["#36A2EB", "#4CAF50", "#FFCE56"],
        borderWidth: 1,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: { position: "top" },
      title: { display: true, text: "Project Status Distribution" },
    },
    scales: {
      y: { beginAtZero: true, title: { display: true, text: "Number of Projects" } },
      x: { title: { display: true, text: "Status" } },
    },
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Dashboard</h1>
        <div className="check-buttons">
          <button className="check-btn" onClick={handleCheckIn}>
            Check In
          </button>
          <button className="check-btn" onClick={handleCheckOut}>
            Check Out
          </button>
        </div>
      </div>

      <div className="dashboard-buttons">
        <button className="nav-btn" onClick={handleCreateTask}>
          Create Task
        </button>
        <button className="nav-btn" onClick={handleViewTask}>
          View Task
        </button>
        <button className="nav-btn" onClick={handleAttendance}>
          Attendance
        </button>
      </div>

      {isLoading && <p>Loading project data...</p>}
      {error && <p className="error">{error}</p>}

      {!isLoading && !error && (
        <>
          <div className="status-counts">
            <h2>Project Status Overview</h2>
            <div className="status-boxes">
              <div className="status-box in-progress">
                <h3>In Progress</h3>
                <p>{statusCounts["In Progress"]}</p>
              </div>
              <div className="status-box completed">
                <h3>Completed</h3>
                <p>{statusCounts.Completed}</p>
              </div>
              <div className="status-box pending">
                <h3>Pending</h3>
                <p>{statusCounts.Pending}</p>
              </div>
            </div>
          </div>

          <div className="chart-container">
            <Bar data={chartData} options={chartOptions} />
          </div>

          <div className="time-display">
            <p>
              <strong>Check In Time:</strong> {formatTime(checkInTime)}
            </p>
            <p>
              <strong>Check Out Time:</strong> {formatTime(checkOutTime)}
            </p>
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;