import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { jsPDF } from 'jspdf';
import logo from '../assets/logo.png'; // Import logo from src/assets
import '../css/ReviewForm.css';

const ReviewTaskForm = () => {
  const token = localStorage.getItem('token');
  const userRole = localStorage.getItem('role');
  const userId = localStorage.getItem('userId');
  const userEmail = localStorage.getItem('userEmail'); // Added to retrieve user email for createdBy
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [totalMarks, setTotalMarks] = useState(0);
  const [formData, setFormData] = useState({
    employeeId: '',
    reviewFrom: '',
    reviewTo: '',
    discipline: { score: '', comments: '' },
    processImplementation: { score: '', comments: '' },
    planning: { score: '', comments: '' },
    taskMonitoring: { score: '', comments: '' },
    costCutting: { score: '', comments: '' },
    rulesPolicy: { score: '', comments: '' },
    clientVendorRelation: { score: '', comments: '' },
    timeManagement: { score: '', comments: '' },
    dailyMeeting: { score: '', comments: '' },
    personalityImprovement: { score: '', comments: '' },
    managerComments: '',
    nextMonthGoals: '',
  });
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const endpoint = '      http://localhost:8005/employee/getAll'; // Always fetch all employees
        const res = await axios.get(endpoint, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const sorted = (res.data.data || []).sort((a, b) =>
          a.empId.localeCompare(b.empId)
        ); // Use empId for sorting
        setEmployees(sorted);
      } catch (error) {
        console.error('Error fetching employees:', error);
      }
    };
    fetchEmployees();
  }, [token]);

  useEffect(() => {
    const fields = [
      'discipline', 'processImplementation', 'planning', 'taskMonitoring',
      'costCutting', 'rulesPolicy', 'clientVendorRelation', 'timeManagement',
      'dailyMeeting', 'personalityImprovement'
    ];
    const total = fields.reduce((sum, field) => {
      const score = parseFloat(formData[field].score) || 0;
      return sum + score;
    }, 0);
    setTotalMarks(total);
  }, [formData]);

  const validateForm = () => {
    const newErrors = {};
    if (!formData.employeeId) newErrors.employeeId = 'Employee is required';
    if (!formData.reviewFrom) newErrors.reviewFrom = 'Start date is required';
    if (!formData.reviewTo) newErrors.reviewTo = 'End date is required';
    if (formData.reviewFrom && formData.reviewTo && formData.reviewFrom > formData.reviewTo) {
      newErrors.reviewTo = 'End date must be after start date';
    }

    const fields = [
      'discipline', 'processImplementation', 'planning', 'taskMonitoring',
      'costCutting', 'rulesPolicy', 'clientVendorRelation', 'timeManagement',
      'dailyMeeting', 'personalityImprovement'
    ];

    fields.forEach((field) => {
      const score = formData[field].score;
      if (!score) {
        newErrors[`${field}.score`] = 'Score is required';
      } else if (isNaN(score) || score < 0 || score > 10) {
        newErrors[`${field}.score`] = 'Score must be between 0 and 10';
      }
      if (formData[field].comments.length > 200) {
        newErrors[`${field}.comments`] = 'Comments must be under 200 characters';
      }
    });

    if (formData.managerComments.length > 500) {
      newErrors.managerComments = 'Manager comments must be under 500 characters';
    }
    if (formData.nextMonthGoals.length > 500) {
      newErrors.nextMonthGoals = 'Goals must be under 500 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.includes('.')) {
      const [field, subField] = name.split('.');
      let newValue = value;
      if (subField === 'score') {
        newValue = value === '' ? '' : Math.max(0, Math.min(10, parseFloat(value)));
      }
      setFormData((prev) => ({
        ...prev,
        [field]: { ...prev[field], [subField]: newValue },
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleEmployeeChange = (e) => {
    const empId = e.target.value;
    const employee = employees.find((emp) => emp.empId === empId); // Use empId to match
    setSelectedEmployee(employee);
    setFormData((prev) => ({
      ...prev,
      employeeId: empId,
    }));
    setErrors((prev) => ({ ...prev, employeeId: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      alert('Please correct the form errors before submitting.');
      return;
    }
    try {
      const payload = {
        ...formData,
        employeeName: selectedEmployee?.name || 'N/A',
        dateOfJoining: selectedEmployee?.joiningDate || 'N/A',
        department: selectedEmployee?.department || 'N/A',
        jobTitle: selectedEmployee?.designation || 'N/A',
        reportingManager: selectedEmployee?.reportingManager || 'Gyan Prakash Mishra',
        location: selectedEmployee?.location || 'Delhi',
        totalMarks,
        createdBy: userEmail || 'unknown@pragyavani.com', // Include createdBy email
      };

      const response = await axios.post('      http://localhost:8005/reviewtask/submit', payload, {
        headers: { 
          Authorization: `Bearer ${token}`,
          'User-Email': userEmail || 'unknown@pragyavani.com', // Add User-Email header
        },
      });
      console.log('Submission response:', response.data);
      alert('Review submitted successfully!');
      setSubmitted(true);
    } catch (err) {
      console.error('Submission error:', err.response ? err.response.data : err.message);
      alert('Submission failed: ' + (err.response?.data?.message || err.message));
    }
  };

  const generatePDF = async (isBlank = false) => {
    console.log('Generating PDF, isBlank:', isBlank);
    const doc = new jsPDF();
    
    // Helper function to add header
    const addHeader = () => {
      // Add logo
      try {
        doc.addImage(logo, 'PNG', 10, 5, 30, 20); // Top-left, 30x30mm
      } catch (error) {
        console.warn('Logo not found:', error);
      }

      doc.setFontSize(14);
      doc.text('PRAGYAVANI SOLUTION LLP', 105, 15, { align: 'center' });
      doc.setFontSize(12);
      doc.text('EMPLOYEE REVIEW', 105, 25, { align: 'center' });
    };

    // Helper function to add footer
    const addFooter = () => {
      doc.setFontSize(10);
      doc.text(
        'FIRST FLOOR, H-BLOCK ANORA KALA, NEAR GOEL TOWER, FAIZABAD ROAD\nLUCKNOW Uttar Pradesh 226010\nIndia',
        105, 280, { align: 'center' }
      );
    };

    let reviewData = {};
    if (!isBlank && formData.employeeId) {
      try {
        const response = await axios.get(`      http://localhost:8005/reviewtask/getByEmployeeId/${formData.employeeId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        reviewData = response.data.data || {}; // Assuming the API returns data in this structure
        console.log('Fetched review data:', reviewData);
      } catch (error) {
        console.error('Error fetching review data:', error);
        alert('Failed to fetch review data for PDF. Using form data instead.');
        reviewData = formData; // Fallback to form data if fetch fails
      }
    } else {
      reviewData = isBlank ? {} : formData;
    }

    // Page 1
    addHeader();

    doc.setFontSize(10);
    const employeeData = isBlank ? {
      name: '___________________________',
      dateOfJoining: '___________________________',
      employeeId: '___________________________',
      reviewPeriod: '___________________________',
      department: '___________________________',
      jobTitle: '___________________________',
      location: '___________________________'
    } : {
      name: selectedEmployee?.name || reviewData.employeeName || 'N/A',
      dateOfJoining: selectedEmployee?.joiningDate || reviewData.dateOfJoining || 'N/A',
      employeeId: formData.employeeId ? `- ${formData.employeeId}` : reviewData.employeeId || 'N/A',
      reviewPeriod: (reviewData.reviewFrom && reviewData.reviewTo) ? `${reviewData.reviewFrom} to ${reviewData.reviewTo}` : (formData.reviewFrom && formData.reviewTo) ? `${formData.reviewFrom} to ${formData.reviewTo}` : 'N/A',
      department: selectedEmployee?.department || reviewData.department || 'N/A',
      jobTitle: selectedEmployee?.designation || reviewData.jobTitle || 'N/A',
      location: selectedEmployee?.location || reviewData.location || 'Delhi'
    };
    console.log('Employee Data:', employeeData);

    // Employee info in two-column layout
    doc.text(`Employee Name: ${employeeData.name}`, 10, 35);
    doc.text(`Date of Joining: ${employeeData.dateOfJoining}`, 110, 35);
    doc.text(`ID Number ${employeeData.employeeId}`, 10, 45);
    doc.text(`Review Period: ${employeeData.reviewPeriod}`, 110, 45);
    doc.text(`Department: ${employeeData.department}`, 10, 55);
    doc.text(`Job Title: ${employeeData.jobTitle}`, 110, 55);
    doc.text(`Reporting Manager Name: ${selectedEmployee?.reportingManager || reviewData.reportingManager || 'Gyan Prakash Mishra'}`, 10, 65);
    doc.text(`Location: ${employeeData.location}`, 110, 65);

    doc.text(
      'It is the policy of Pragyavani Solution LLP to conduct formal review for staff employees in every month. ' +
      'Monthly evaluation is a continuing process undertaken by both the employee and the reporting manager, ' +
      'monthly review is also a time to identify and acknowledge an employee\'s successes and achievements. ' +
      'Pragyavani Solution LLP accomplishes its goals and objectives by establishing a working environment ' +
      'which supports quality work performance, encourages and supports personal and job-related development, ' +
      'and improves communication between the PSL team, customer and vendors.',
      10, 75, { maxWidth: 190 }
    );

    doc.setFontSize(12);
    doc.text('Parameters for the performance review:', 10, 110);
    doc.setFontSize(10);
    doc.text('KEYPOINTS', 10, 120);
    doc.text('OBTAINED /10', 170, 120);

    const keypoints = [
      { label: '1. Discipline', data: isBlank ? { score: '', comments: '' } : reviewData.discipline || formData.discipline },
      { label: '2. Process implementation', data: isBlank ? { score: '', comments: '' } : reviewData.processImplementation || formData.processImplementation },
      { label: '3. Planning and implementation', data: isBlank ? { score: '', comments: '' } : reviewData.planning || formData.planning },
      { label: '4. Task monitoring for team and self with the timeline', data: isBlank ? { score: '', comments: '' } : reviewData.taskMonitoring || formData.taskMonitoring },
      { label: '5. Work towards execution cost cutting with maintain quality and timeline', data: isBlank ? { score: '', comments: '' } : reviewData.costCutting || formData.costCutting },
      { label: '6. Rules & company policy', data: isBlank ? { score: '', comments: '' } : reviewData.rulesPolicy || formData.rulesPolicy },
      { label: '7. Relation with client and vendors for execution purpose till invoice submission', data: isBlank ? { score: '', comments: '' } : reviewData.clientVendorRelation || formData.clientVendorRelation },
      { label: '8. Time & management', data: isBlank ? { score: '', comments: '' } : reviewData.timeManagement || formData.timeManagement },
      { label: '9. Daily Meeting & Improvement', data: isBlank ? { score: '', comments: '' } : reviewData.dailyMeeting || formData.dailyMeeting },
      { label: '10. Personality improvement', data: isBlank ? { score: '', comments: '' } : reviewData.personalityImprovement || formData.personalityImprovement },
    ];
    console.log('Keypoints:', keypoints);

    let y = 130;
    keypoints.forEach((kp) => {
      doc.text(kp.label, 10, y);
      doc.text(kp.data.score || '', 170, y);
      doc.text(`Comments: ${kp.data.comments || ''}`, 10, y + 5);
      y += 15;
    });

    if (!isBlank) {
      const total = keypoints.reduce((sum, kp) => sum + (parseFloat(kp.data.score) || 0), 0);
      doc.text(`Total Marks: ${total}/100`, 10, y + 10);
    }

    addFooter();

    // Page 2
    doc.addPage();
    addHeader();

    doc.setFontSize(12);
    doc.text('Reporting Manager Comments:', 10, 35);
    doc.setFontSize(10);
    doc.text(isBlank ? '' : reviewData.managerComments || formData.managerComments || '', 10, 45, { maxWidth: 190 });

    doc.setFontSize(12);
    doc.text('NEXT MONTH GOALS AND PROFESSIONAL DEVELOPMENT:', 10, 75);
    doc.setFontSize(10);
    doc.text(isBlank ? '' : reviewData.nextMonthGoals || formData.nextMonthGoals || '', 10, 85, { maxWidth: 190 });

    doc.setFontSize(12);
    doc.text('SIGNATURES:', 10, 115);
    doc.setFontSize(10);
    doc.text('Employee Signature/Date: ___________________________', 10, 125);
    doc.text('Reporting Manager Signature: ___________________________', 10, 135);
    doc.text('Director/Dean Signature/Date: ___________________________', 10, 145);

    addFooter();

    const fileName = isBlank ? 'Review_Blank_Form.pdf' : `Review_${employeeData.name || 'Employee'}_${employeeData.reviewPeriod.replace(' to ', '_') || 'Form'}.pdf`;
    console.log('Saving PDF as:', fileName);
    doc.save(fileName);
  };

  const generateBlankPDF = () => {
    generatePDF(true);
  };

  return (
    <div className="review-task-container">
      <h1 className="company-header">PRAGYAVANI SOLUTION LLP</h1>
      <h2 className="form-heading">EMPLOYEE REVIEW</h2>

      <form onSubmit={handleSubmit} className="review-task-form">
        <div className="employee-info">
          <div className="info-row">
            <label>Employee Name:</label>
            <select name="employeeId" value={formData.employeeId} onChange={handleEmployeeChange} required>
              <option value="">Select Employee</option>
              {employees.map((emp) => (
                <option key={emp.empId} value={emp.empId}>
                  {emp.name} ({emp.empId})
                </option>
              ))}
            </select>
            {errors.employeeId && <span className="error">{errors.employeeId}</span>}
            <label>Date of Joining:</label>
            <input type="text" value={selectedEmployee?.joiningDate || 'N/A'} disabled />
          </div>
          <div className="info-row">
            <label>ID Number:</label>
            <input type="text" value={formData.employeeId ? `- ${formData.employeeId}` : ''} disabled />
            <label>Review Period:</label>
            <div className="date-range">
              <input
                type="date"
                name="reviewFrom"
                value={formData.reviewFrom}
                onChange={handleChange}
                required
              />
              <span>to</span>
              <input
                type="date"
                name="reviewTo"
                value={formData.reviewTo}
                onChange={handleChange}
                required
              />
              {(errors.reviewFrom || errors.reviewTo) && (
                <span className="error">{errors.reviewFrom || errors.reviewTo}</span>
              )}
            </div>
          </div>
          <div className="info-row">
            <label>Department:</label>
            <input type="text" value={selectedEmployee?.department || 'N/A'} disabled />
            <label>Job Title:</label>
            <input type="text" value={selectedEmployee?.jobTitle || 'N/A'} disabled />
          </div>
          <div className="info-row">
            <label>Reporting Manager Name:</label>
            <input type="text" value={selectedEmployee?.reportingManager || 'Gyan Prakash Mishra'} disabled />
            <label>Location:</label>
            <input type="text" value={selectedEmployee?.location || 'Delhi'} disabled />
          </div>
        </div>

        <p className="policy-text">
          It is the policy of Pragyavani Solution LLP to conduct formal review for staff employees in every month.
          Monthly evaluation is a continuing process undertaken by both the employee and the reporting manager,
          monthly review is also a time to identify and acknowledge an employee's successes and achievements.
          Pragyavani Solution LLP accomplishes its goals and objectives by establishing a working environment
          which supports quality work performance, encourages and supports personal and job-related development,
          and improves communication between the PSL team, customer and vendors.
        </p>

        <h3 className="parameters-heading">Parameters for the performance review:</h3>
        <div className="keypoints-header">
          <span>KEYPOINTS</span>
          <span>OBTAINED /10</span>
        </div>

        {[
          { label: '1. Discipline', name: 'discipline' },
          { label: '2. Process implementation', name: 'processImplementation' },
          { label: '3. Planning and implementation', name: 'planning' },
          { label: '4. Task monitoring for team and self with the timeline', name: 'taskMonitoring' },
          { label: '5. Work towards execution cost cutting with maintain quality and timeline', name: 'costCutting' },
          { label: '6. Rules & company policy', name: 'rulesPolicy' },
          { label: '7. Relation with client and vendors for execution purpose till invoice submission', name: 'clientVendorRelation' },
          { label: '8. Time & management', name: 'timeManagement' },
          { label: '9. Daily Meeting & Improvement', name: 'dailyMeeting' },
          { label: '10. Personality improvement', name: 'personalityImprovement' },
        ].map((param) => (
          <div key={param.name} className="keypoint-row">
            <label>{param.label}</label>
            <input
              type="number"
              name={`${param.name}.score`}
              value={formData[param.name].score}
              onChange={handleChange}
              min="0"
              max="10"
              step="0.1"
              required
              className="score-input"
            />
            <input
              type="text"
              name={`${param.name}.comments`}
              placeholder="Comments"
              value={formData[param.name].comments}
              onChange={handleChange}
              maxLength="200"
              className="comment-input"
            />
            <div className="error-container">
              {errors[`${param.name}.score`] && <span className="error">{errors[`${param.name}.score`]}</span>}
              {errors[`${param.name}.comments`] && <span className="error">{errors[`${param.name}.comments`]}</span>}
            </div>
          </div>
        ))}

        <div className="total-marks">
          <h3>Total Marks: {totalMarks}/100</h3>
        </div>

        <h3>Reporting Manager Comments:</h3>
        <textarea
          name="managerComments"
          value={formData.managerComments}
          onChange={handleChange}
          rows={3}
          maxLength="500"
        />
        {errors.managerComments && <span className="error">{errors.managerComments}</span>}

        <h3>NEXT MONTH GOALS AND PROFESSIONAL DEVELOPMENT:</h3>
        <textarea
          name="nextMonthGoals"
          value={formData.nextMonthGoals}
          onChange={handleChange}
          rows={3}
          maxLength="500"
        />
        {errors.nextMonthGoals && <span className="error">{errors.nextMonthGoals}</span>}

        <div className="button-group">
          <button type="submit" className="submit-btn">Submit Review</button>
          {submitted && (
            <button type="button" className="download-btn" onClick={() => generatePDF(false)}>
              Download PDF
            </button>
          )}
          <button type="button" className="download-blank-btn" onClick={generateBlankPDF}>
            Download Blank PDF
          </button>
        </div>
      </form>

      <footer className="form-footer">
        FIRST FLOOR, H-BLOCK ANORA KALA, NEAR GOEL TOWER, FAIZABAD ROAD<br />
        LUCKNOW Uttar Pradesh 226010<br />
        India
      </footer>
    </div>
  );
};

export default ReviewTaskForm;