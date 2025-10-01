
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export const Attendance = () => {
  const navigate = useNavigate();
  const [attendanceData, setAttendanceData] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userName, setUserName] = useState("");

  useEffect(() => {
    const fetchData = async () => {
      await fetchEmployees();
      await fetchAttendance();
    };
    fetchData();
  }, []);

  useEffect(() => {
    if (employees.length > 0) {
      fetchUserName();
    }
  }, [employees]);

  const fetchAttendance = async () => {
    setIsLoading(true);
    try {
      const userEmail = localStorage.getItem("userEmail") || "unknown@pragyavani.com";
      const response = await axios.post(
        "      http://localhost:8005/api/attendance/get",
        { userEmail },
        { headers: { "user-email": userEmail } }
      );
      const attendance = response.data.attendance || [];
      setAttendanceData(attendance);
      setError(null);
    } catch (error) {
      setError("Failed to load attendance data. Please try again later.");
      console.error("Error fetching attendance:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await axios.get("      http://localhost:8005/employee/getAll");
      const employeeData = response.data.data || [];
      console.log("Fetched Employees:", employeeData);
      setEmployees(employeeData);
    } catch (error) {
      console.error("Fetch Employees Error:", error);
      alert(`Failed to fetch employees: ${error.response?.data?.message || error.message}`);
    }
  };

  const fetchUserName = () => {
    const userEmail = localStorage.getItem("userEmail") || "unknown@pragyavani.com";
    console.log("Looking up user with email:", userEmail);
    const employee = employees.find(emp => emp.email === userEmail);
    if (employee) {
      console.log("Found employee:", employee);
      setUserName(employee.name);
    } else {
      console.log("No employee found for email:", userEmail);
      setUserName("User");
    }
  };

  const handleBack = () => {
    navigate("/dashboard");
  };

  const formatTime = (date) =>
    date ? new Date(date).toLocaleString() : "-";

  const calculateWorkHours = (checkInTime, checkOutTime) => {
    if (!checkInTime || !checkOutTime) return "-";
    const checkIn = new Date(checkInTime);
    const checkOut = new Date(checkOutTime);
    const diffMs = checkOut - checkIn;
    const hours = (diffMs / (1000 * 60 * 60)).toFixed(2);
    return hours >= 0 ? `${hours} hours` : "-";
  };

  return (
    <div className="customer-container">
      <div className="button-container">
        <button className="back-btn" onClick={handleBack}>
          Back to Dashboard
        </button>
      </div>

      <h2>Attendance Records</h2>

      {isLoading && <p>Loading attendance data...</p>}
      {error && <p className="error">{error}</p>}

      {!isLoading && !error && (
        <div className="table-wrapper">
          <table className="customer-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Check-in Time</th>
                <th>Check-out Time</th>
                <th>Work Hours</th>
              </tr>
            </thead>
            <tbody>
              {attendanceData.length > 0 ? (
                attendanceData.map((record, index) => (
                  <tr key={index}>
                    <td>{userName}</td>
                    <td>{formatTime(record.checkInTime)}</td>
                    <td>{formatTime(record.checkOutTime)}</td>
                    <td>{calculateWorkHours(record.checkInTime, record.checkOutTime)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4">No attendance records found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};