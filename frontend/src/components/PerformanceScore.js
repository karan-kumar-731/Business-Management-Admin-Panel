import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from 'axios';
import '../css/PerformanceScores.css'; // Assuming you'll create this CSS file

const PerformanceScores = () => {
  const [scores, setScores] = useState([]);
  const [searchParams] = useSearchParams();
  const employeeId = searchParams.get('employeeId');

  useEffect(() => {
    const fetchScores = async () => {
      try {
        const token = localStorage.getItem('token'); // Add token for authentication
        const response = await axios.get('      http://localhost:8005/reviewtask/getall', {
          headers: { Authorization: `Bearer ${token}` },
        });
        console.log('Fetch Scores Response:', response.data);

        // Handle potential nested structure or direct array
        let rawData = response.data.data || [];
        if (!Array.isArray(rawData) && response.data.data && Array.isArray(response.data.data.reviews)) {
          rawData = response.data.data.reviews; // Adjust if data is nested under 'reviews'
        } else if (!Array.isArray(rawData) && response.data.reviews) {
          rawData = response.data.reviews; // Alternative nesting
        }

        // Map the raw data to ensure all fields match, using employeeId as the key
        const mappedScores = rawData.map(item => ({
          id: item.employeeId || 'N/A', // Use employeeId as the identifier
          employeeName: item.employeeName || 'N/A',
          disciplineScore: item.disciplineScore !== undefined ? item.disciplineScore : 'N/A',
          processImplementationScore: item.processImplementationScore !== undefined ? item.processImplementationScore : 'N/A',
          planningScore: item.planningScore !== undefined ? item.planningScore : 'N/A',
          taskMonitoringScore: item.taskMonitoringScore !== undefined ? item.taskMonitoringScore : 'N/A',
          costCuttingScore: item.costCuttingScore !== undefined ? item.costCuttingScore : 'N/A',
          rulesPolicyScore: item.rulesPolicyScore !== undefined ? item.rulesPolicyScore : 'N/A',
          clientVendorRelationScore: item.clientVendorRelationScore !== undefined ? item.clientVendorRelationScore : 'N/A',
          timeManagementScore: item.timeManagementScore !== undefined ? item.timeManagementScore : 'N/A',
          dailyMeetingScore: item.dailyMeetingScore !== undefined ? item.dailyMeetingScore : 'N/A',
          personalityImprovementScore: item.personalityImprovementScore !== undefined ? item.personalityImprovementScore : 'N/A',
          totalMarks: item.totalMarks !== undefined ? item.totalMarks : 'N/A',
        }));

        console.log('Mapped Scores:', mappedScores);
        setScores(mappedScores);
      } catch (error) {
        console.error('Fetch Scores Error:', error);
        if (error.response) {
          console.error('Status:', error.response.status);
          console.error('Response Data:', error.response.data);
        } else if (error.request) {
          console.error('No response received:', error.request);
        } else {
          console.error('Error setting up request:', error.message);
        }
        alert(`Failed to fetch scores: ${error.response?.data?.message || error.message || 'Network error, check console for details'}`);
      }
    };
    fetchScores();
  }, []);

  // Filter scores by employeeId if provided
  const filteredScores = employeeId
    ? scores.filter(score => score.id === employeeId) // Match employeeId from URL
    : scores;

  return (
    <div className="scores-container">
      <div className="table-wrapper">
        <table className="scores-table">
          <thead>
            <tr>
              <th>Employee ID</th>
              <th>Employee Name</th>
              <th>Discipline Score</th>
              <th>Process Implementation Score</th>
              <th>Planning Score</th>
              <th>Task Monitoring Score</th>
              <th>Cost Cutting Score</th>
              <th>Rules Policy Score</th>
              <th>Client Vendor Relation Score</th>
              <th>Time Management Score</th>
              <th>Daily Meeting Score</th>
              <th>Personality Improvement Score</th>
              <th>Total Marks</th>
            </tr>
          </thead>
          <tbody>
            {filteredScores.length === 0 ? (
              <tr>
                <td colSpan="13">No scores found</td>
              </tr>
            ) : (
              filteredScores.map((score) => (
                <tr key={score.id}>
                  <td>{score.id}</td>
                  <td>{score.employeeName || 'N/A'}</td>
                  <td>{score.disciplineScore ?? 'N/A'}</td>
                  <td>{score.processImplementationScore ?? 'N/A'}</td>
                  <td>{score.planningScore ?? 'N/A'}</td>
                  <td>{score.taskMonitoringScore ?? 'N/A'}</td>
                  <td>{score.costCuttingScore ?? 'N/A'}</td>
                  <td>{score.rulesPolicyScore ?? 'N/A'}</td>
                  <td>{score.clientVendorRelationScore ?? 'N/A'}</td>
                  <td>{score.timeManagementScore ?? 'N/A'}</td>
                  <td>{score.dailyMeetingScore ?? 'N/A'}</td>
                  <td>{score.personalityImprovementScore ?? 'N/A'}</td>
                  <td>{score.totalMarks ?? 'N/A'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PerformanceScores;