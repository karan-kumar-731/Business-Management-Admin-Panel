import React, { useState, useEffect } from 'react';
import '../css/HR.css';

function HR() {
  const [activeSection, setActiveSection] = useState(null);
  const [employeeData, setEmployeeData] = useState([]);
  const [attendanceData, setAttendanceData] = useState([]);
  const [leaveData, setLeaveData] = useState([]);
  const [recruitmentData, setRecruitmentData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch data from backend when component mounts
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Employee Master data
        const employeeResponse = await fetch('/api/employees');
        const employeeJson = await employeeResponse.json();
        setEmployeeData(employeeJson);

        // Attendance data
        const attendanceResponse = await fetch('/api/attendance');
        const attendanceJson = await attendanceResponse.json();
        setAttendanceData(attendanceJson);

        // Leave data
        const leaveResponse = await fetch('/api/leaves');
        const leaveJson = await leaveResponse.json();
        setLeaveData(leaveJson);

        // Recruitment data
        const recruitmentResponse = await fetch('/api/recruitment');
        const recruitmentJson = await recruitmentResponse.json();
        setRecruitmentData(recruitmentJson);

      } catch (err) {
        setError('Failed to fetch data: ' + err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="hr-container">
      <h1>Human Resources</h1>

      {/* Buttons Section */}
      <div className="button-group">
        <button 
          onClick={() => setActiveSection('employee')}
          className={activeSection === 'employee' ? 'active' : ''}
        >
          Employee Master
        </button>
        <button 
          onClick={() => setActiveSection('attendance')}
          className={activeSection === 'attendance' ? 'active' : ''}
        >
          Attendance
        </button>
        <button 
          onClick={() => setActiveSection('leave')}
          className={activeSection === 'leave' ? 'active' : ''}
        >
          Leave Management
        </button>
        <button 
          onClick={() => setActiveSection('recruitment')}
          className={activeSection === 'recruitment' ? 'active' : ''}
        >
          Recruitment
        </button>
      </div>

      {/* Content Section */}
      <div className="content-area">
        {loading && <p>Loading data...</p>}
        {error && <p className="error">{error}</p>}

        {activeSection === 'employee' && !loading && !error && (
          <div className="employee-master">
            <h2>Employee Details</h2>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Designation</th>
                  <th>Joining Date</th>
                </tr>
              </thead>
              <tbody>
                {employeeData.map(employee => (
                  <tr key={employee.id}>
                    <td>{employee.id}</td>
                    <td>{employee.name}</td>
                    <td>{employee.designation}</td>
                    <td>{employee.joiningDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeSection === 'attendance' && !loading && !error && (
          <div className="attendance">
            <h2>Attendance Records</h2>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {attendanceData.map(record => (
                  <tr key={record.id}>
                    <td>{record.id}</td>
                    <td>{record.name}</td>
                    <td>{record.date}</td>
                    <td>{record.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeSection === 'leave' && !loading && !error && (
          <div className="leave-management">
            <h2>Leave Management</h2>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Leave Date</th>
                  <th>Type</th>
                </tr>
              </thead>
              <tbody>
                {leaveData.map(leave => (
                  <tr key={leave.id}>
                    <td>{leave.id}</td>
                    <td>{leave.name}</td>
                    <td>{leave.leaveDate}</td>
                    <td>{leave.type}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeSection === 'recruitment' && !loading && !error && (
          <div className="recruitment">
            <h2>Recruitment Status</h2>
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Position</th>
                  <th>Status</th>
                  <th>Applicants</th>
                </tr>
              </thead>
              <tbody>
                {recruitmentData.map(job => (
                  <tr key={job.id}>
                    <td>{job.id}</td>
                    <td>{job.position}</td>
                    <td>{job.status}</td>
                    <td>{job.applicants}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default HR;