import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import '../css/Performance.css';

const Performance = () => {
  const [employees, setEmployees] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const navigate = useNavigate();

  const userRole = localStorage.getItem('role');
  const userId = localStorage.getItem('userId');
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const endpoint = '      http://localhost:8005/reviewtask/getall';

        const res = await axios.get(endpoint, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const mappedEmployees = (res.data.data || []).map(emp => ({
          employeeId: emp.employeeId,
          name: emp.employeeName,
          designation: emp.jobTitle || 'N/A',
          department: emp.department || 'N/A',
          reviewDate: emp.reviewFrom // Using reviewFrom as the review date for filtering
        })).sort((a, b) =>
          a.employeeId.localeCompare(b.employeeId)
        );
        console.log('Fetched employees:', mappedEmployees);
        setEmployees(mappedEmployees);
        setFiltered(mappedEmployees);
      } catch (error) {
        console.error('Error loading employees:', error);
      }
    };

    fetchEmployees();
  }, [token]);

  useEffect(() => {
    let data = employees;

    if (startDate && endDate) {
      data = data.filter((emp) => {
        const review = new Date(emp.reviewDate);
        return review >= new Date(startDate) && review <= new Date(endDate);
      });
    }

    setFiltered(data);
  }, [startDate, endDate, employees]);

  const resetFilters = () => {
    setStartDate('');
    setEndDate('');
  };

  const handleReview = (empId) => navigate(`/review/${empId}`);
  const handleReviewTask = (empId) => navigate(`/review-task/${empId}`);
  const handleReviewTaskForm = () => {
    console.log('Review Task Form button clicked, navigating to /review-task-form');
    navigate('/review-task-form');
  };

  const handleViewScores = (employeeId) => {
    navigate(`/scores?employeeId=${employeeId}`);
  };

  return (
    <div className="performance-container">
      <h2 className="performance-title">🧾 Performance Reviews</h2>

      <div className="filters">
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="input input-small"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="input input-small"
        />
        <button onClick={resetFilters} className="btn reset-btn">
          ♻️ Reset
        </button>
        <button onClick={handleReviewTaskForm} className="btn review-task-form-btn">
          📋 Weekly Review
        </button>
      </div>

      <div className="table-wrapper">
        <table className="review-table">
          <thead>
            <tr>
              <th>Emp ID</th>
              <th>Name</th>
              <th>Department</th>
              <th>Review Date</th>
              <th className="text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length > 0 ? (
              filtered.map((emp) => (
                <tr key={emp.employeeId}>
                  <td>{emp.employeeId}</td>
                  <td>{emp.name}</td>
                  <td>{emp.department}</td>
                  <td>{new Date(emp.reviewDate).toLocaleDateString()}</td>
                  <td className="action-buttons">
                    <div className="action-buttons-container">
                      <button
                        className="btn btn-sm view-btn"
                        onClick={() => handleViewScores(emp.employeeId)}
                      >
                        🔍 View
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="5" className="text-center">
                  No employees found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Performance;