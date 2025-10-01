import React, { useState, useEffect } from 'react';
import axios from 'axios';
import HotLeads from './HotLeads';
import '../css/PreSalesData.css';

const API_BASE_URL = '      http://localhost:8005';

const PreSaleData = () => {
  const [activeTab, setActiveTab] = useState('view');
  const [isManagement, setIsManagement] = useState(true);
  const [selectedRows, setSelectedRows] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [formData, setFormData] = useState({
    source: '',
    companyName: '',
    personName: '',
    mailId: '',
    mobileNumber: '',
    designation: '',
    location: '',
    dealIn: '',
    requirementDetails: '',
    lastDiscussionDetails: '',
    lastDiscussionByPS: '',
    discussionDateTime: '',
    possibilityPercentage: '',
    nextCallSchedule: '',
    status: '',
    CreatedBy: localStorage.getItem('userEmail') || 'unknown@pragyavani.com' // Default to logged-in email
  });
  const [data, setData] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loginEmail, setLoginEmail] = useState('');
  const [managerEmail, setManagerEmail] = useState('');

  // Function to get reporting manager's email
  const getReportingManagerEmail = (employeeData, loginEmail) => {
    const loggedInEmployee = employeeData.find(emp => emp.email === loginEmail);
    if (!loggedInEmployee) return "Employee not found";
    const managerName = loggedInEmployee.reportingManager;
    if (!managerName) return "No reporting manager assigned";
    const manager = employeeData.find(emp => emp.name === managerName);
    if (!manager) return "Reporting manager not found in the data";
    return manager.email;
  };

  // Function to get all employees reporting to the logged-in user
  const getReportingEmployees = (employeeData, loginEmail) => {
    return employeeData
      .filter(emp => emp.reportingManager === employeeData.find(e => e.email === loginEmail)?.name)
      .map(emp => emp.email);
  };

  // Function to map CreatedBy email to employee name
  const getCreatedByName = (createdByEmail) => {
    const employee = employees.find(emp => emp.email === createdByEmail);
    return employee ? employee.name : createdByEmail || 'N/A';
  };

  // Fetch pre-sale data with email filtering
  const fetchPreSaleData = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/presale/getAll`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();
      let filteredData = result.data;

      const currentUserEmail = localStorage.getItem('userEmail') || 'unknown@pragyavani.com';
      setLoginEmail(currentUserEmail);

      // Get reporting manager email and reporting employees
      if (employees.length > 0) {
        const reportingManagerEmail = getReportingManagerEmail(employees, currentUserEmail);
        setManagerEmail(reportingManagerEmail);
        
        // If not manoj@pragyavani.com, filter by CreatedBy including reporting employees
        if (currentUserEmail !== 'manoj@pragyavani.com') {
          const reportingEmployees = getReportingEmployees(employees, currentUserEmail);
          filteredData = filteredData.filter(item => 
            item.CreatedBy === currentUserEmail || 
            reportingEmployees.includes(item.CreatedBy)
          );
        }
      }

      const mappedData = filteredData.map(item => ({
        id: item.id,
        source: item.Source || '',
        companyName: item.CompanyName || '',
        personName: item.PersonName || '',
        mailId: item.MailId || '',
        mobileNumber: item.MobileNumber || '',
        designation: item.Designation || '',
        location: item.Location || '',
        dealIn: item.DealIn || '',
        requirementDetails: item.RequirementDetails || '',
        lastDiscussionDetails: item.LastDiscussionDetails || '',
        lastDiscussionByPS: item.LastDiscussionByPS || '',
        discussionDateTime: item.DiscussionDateTime || '',
        possibilityPercentage: item.PossibilityPercentage || '',
        nextCallSchedule: item.NextCallSchedule || '',
        status: item.Status || '',
        assignedTo: item.AssignedTo || 'Unassigned',
        CreatedBy: item.CreatedBy || currentUserEmail // Default to logged-in email if missing
      }));
      setData(mappedData);
    } catch (error) {
      console.error('Error fetching pre-sale data:', error);
      alert('Failed to load pre-sale data');
    }
  };

  // Fetch employee data
  const fetchEmployees = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/employee/getAll`);
      const result = await response.json();
      setEmployees(result.data || []);
    } catch (err) {
      console.error('Error fetching employees:', err);
      alert('Failed to load employee list');
    }
  };

  useEffect(() => {
    fetchEmployees(); // Fetch employees first
  }, []);

  useEffect(() => {
    if (employees.length > 0) {
      fetchPreSaleData();
    }
  }, [employees]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.companyName || !formData.personName || !formData.mailId || 
        !formData.mobileNumber || !formData.designation || !formData.location) {
      alert('Please fill all mandatory fields');
      return;
    }

    try {
      const apiData = {
        source: formData.source,
        companyName: formData.companyName,
        personName: formData.personName,
        mailId: formData.mailId,
        mobileNumber: formData.mobileNumber,
        designation: formData.designation,
        location: formData.location,
        dealIn: formData.dealIn,
        requirementDetails: formData.requirementDetails,
        lastDiscussionDetails: formData.lastDiscussionDetails,
        lastDiscussionByPS: formData.lastDiscussionByPS,
        discussionDateTime: formData.discussionDateTime || null,
        possibilityPercentage: formData.possibilityPercentage,
        nextCallSchedule: formData.nextCallSchedule || null,
        status: formData.status,
        assignedTo: selectedEmployee || 'Unassigned',
        CreatedBy: formData.CreatedBy // Include CreatedBy (email)
      };

      let url = editingId ? `${API_BASE_URL}/presale/update` : `${API_BASE_URL}/presale/add`;
      if (editingId) {
        apiData.id = editingId;
      }

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Email': localStorage.getItem('userEmail') || 'unknown@pragyavani.com'
        },
        body: JSON.stringify(apiData),
      });

      if (!response.ok) {
        throw new Error(`Failed to ${editingId ? 'update' : 'save'} data`);
      }

      await fetchPreSaleData();
      setFormData({
        source: '',
        companyName: '',
        personName: '',
        mailId: '',
        mobileNumber: '',
        designation: '',
        location: '',
        dealIn: '',
        requirementDetails: '',
        lastDiscussionDetails: '',
        lastDiscussionByPS: '',
        discussionDateTime: '',
        possibilityPercentage: '',
        nextCallSchedule: '',
        status: '',
        CreatedBy: localStorage.getItem('userEmail') || 'unknown@pragyavani.com' // Reset to logged-in email
      });
      setEditingId(null);
      setSelectedEmployee('');
      alert(editingId ? 'Data updated successfully' : 'Data saved successfully');
    } catch (error) {
      console.error('Error saving/updating pre-sale data:', error);
      alert(`Failed to ${editingId ? 'update' : 'save'} data`);
    }
  };

  const handleRowSelect = (id) => {
    if (selectedRows.includes(id)) {
      setSelectedRows(selectedRows.filter(rowId => rowId !== id));
    } else {
      setSelectedRows([...selectedRows, id]);
    }
  };

  const handleSelectAll = () => {
    if (selectedRows.length === data.length) {
      setSelectedRows([]);
    } else {
      setSelectedRows(data.map(row => row.id));
    }
  };

  const handleAssign = async () => {
    if (selectedRows.length === 0) {
      alert('No records selected');
      return;
    }
    if (!selectedEmployee) {
      alert('Please select a sales executive');
      return;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/presale/assign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Email': localStorage.getItem('userEmail') || 'unknown@pragyavani.com'
        },
        body: JSON.stringify({
          ids: selectedRows,
          assignedTo: selectedEmployee
        })
      });

      if (!response.ok) {
        throw new Error('Failed to assign records');
      }

      await fetchPreSaleData();
      setSelectedRows([]);
      setSelectedEmployee('');
      alert(`Successfully assigned ${selectedRows.length} records`);
    } catch (error) {
      console.error('Error assigning records:', error);
      alert('Failed to assign records');
    }
  };

  const handleEdit = async (id) => {
    try {
      const row = data.find(item => item.id === id);
      if (!row) throw new Error('Record not found');

      setEditingId(id);
      setFormData({
        source: row.source,
        companyName: row.companyName,
        personName: row.personName,
        mailId: row.mailId,
        mobileNumber: row.mobileNumber,
        designation: row.designation,
        location: row.location,
        dealIn: row.dealIn,
        requirementDetails: row.requirementDetails,
        lastDiscussionDetails: row.lastDiscussionDetails,
        lastDiscussionByPS: row.lastDiscussionByPS,
        discussionDateTime: row.discussionDateTime,
        possibilityPercentage: row.possibilityPercentage,
        nextCallSchedule: row.nextCallSchedule,
        status: row.status,
        CreatedBy: row.CreatedBy // Preserve existing CreatedBy
      });
      setSelectedEmployee(row.assignedTo === 'Unassigned' ? '' : row.assignedTo);
      setActiveTab('upload');
    } catch (err) {
      console.error('Error preparing record for edit:', err);
      alert('Failed to load record for editing');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this record?')) return;

    try {
      const response = await fetch(`${API_BASE_URL}/presale/delete/${id}`, {
        method: 'POST',
        headers: {
          'User-Email': localStorage.getItem('userEmail') || 'unknown@pragyavani.com'
        }
      });

      if (!response.ok) throw new Error('Failed to delete record');

      await fetchPreSaleData();
      alert('Record deleted successfully');
    } catch (err) {
      console.error('Error deleting record:', err);
      alert('Failed to delete record');
    }
  };

  return (
    <div className="pre-sale-container">
      <h2>Pre Sale Data</h2>
      <div className="tabs">
        <button 
          className={activeTab === 'view' ? 'active' : ''}
          onClick={() => setActiveTab('view')}
        >
          View Data
        </button>
        <button 
          className={activeTab === 'upload' ? 'active' : ''}
          onClick={() => setActiveTab('upload')}
        >
          Upload Data
        </button>
      </div>

      {activeTab === 'view' && (
        <div className="data-section">
          {isManagement && selectedRows.length > 0 && (
            <div className="action-bar">
              <select
                value={selectedEmployee}
                onChange={(e) => setSelectedEmployee(e.target.value)}
                style={{
                  color: '#000',
                  backgroundColor: '#fff',
                  padding: '10px',
                  fontSize: '14px',
                  border: '1px solid #ccc',
                  borderRadius: '4px',
                  width: '250px',
                }}
              >
                <option value="">Select Sales Executive</option>
                {employees.map((emp, index) => (
                  <option key={index} value={emp.email}>
                    {emp.name}
                  </option>
                ))}
              </select>
              <button onClick={handleAssign} className="assign-btn">
                Assign to Sales Executive
              </button>
            </div>
          )}

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  {isManagement && (
                    <th>
                      <input
                        type="checkbox"
                        checked={selectedRows.length === data.length && data.length > 0}
                        onChange={handleSelectAll}
                        title="Select All"
                      />
                    </th>
                  )}
                  {isManagement && <th>Source</th>}
                  <th>Company Name</th>
                  <th>Person Name</th>
                  <th>Mail ID</th>
                  <th>Mobile</th>
                  <th>Designation</th>
                  <th>Location</th>
                  <th>Deal In</th>
                  <th>Status</th>
                  <th>Assigned To</th>
                  <th>Created By</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row) => (
                  <tr key={row.id}>
                    {isManagement && (
                      <td>
                        <input 
                          type="checkbox" 
                          checked={selectedRows.includes(row.id)}
                          onChange={() => handleRowSelect(row.id)}
                        />
                      </td>
                    )}
                    {isManagement && <td>{row.source || '-'}</td>}
                    <td>{row.companyName || '-'}</td>
                    <td>{row.personName || '-'}</td>
                    <td>{row.mailId || '-'}</td>
                    <td>{row.mobileNumber || '-'}</td>
                    <td>{row.designation || '-'}</td>
                    <td>{row.location || '-'}</td>
                    <td>{row.dealIn || '-'}</td>
                    <td>{row.status || '-'}</td>
                    <td>{row.assignedTo || '-'}</td>
                    <td>{getCreatedByName(row.CreatedBy)}</td>
                    <td>
                      <button className="view-details">View Details</button>
                      {isManagement && (
                        <>
                          <button 
                            className="edit-btn" 
                            onClick={() => handleEdit(row.id)}
                            style={{marginLeft: '5px'}}
                          >
                            Edit
                          </button>
                          <button 
                            className="delete-btn" 
                            onClick={() => handleDelete(row.id)}
                            style={{marginLeft: '5px'}}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'upload' && (
        <div className="upload-section">
          <div className="upload-options">
            <label>
              <input 
                type="file" 
                className="import-btn" 
                accept=".xlsx, .xls" 
              />
            </label>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              {isManagement && (
                <div className="form-group">
                  <label>Source</label>
                  <input 
                    type="text" 
                    name="source"
                    value={formData.source}
                    onChange={handleInputChange}
                  />
                </div>
              )}

              <div className="form-group required">
                <label>Company Name</label>
                <input 
                  type="text" 
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group required">
                <label>Person Name</label>
                <input 
                  type="text" 
                  name="personName"
                  value={formData.personName}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group required">
                <label>Mail ID</label>
                <input 
                  type="email" 
                  name="mailId"
                  value={formData.mailId}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group required">
                <label>Mobile Number</label>
                <input 
                  type="tel" 
                  name="mobileNumber"
                  value={formData.mobileNumber}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group required">
                <label>Designation</label>
                <input 
                  type="text" 
                  name="designation"
                  value={formData.designation}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group required">
                <label>Location</label>
                <input 
                  type="text" 
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Deal In</label>
                <input 
                  type="text" 
                  name="dealIn"
                  value={formData.dealIn}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group full-width">
                <label>Requirement Details</label>
                <textarea 
                  name="requirementDetails"
                  value={formData.requirementDetails}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label>Last Discussion Details</label>
                <textarea 
                  name="lastDiscussionDetails"
                  value={formData.lastDiscussionDetails}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label>Last Discussion By PS</label>
                <input 
                  type="text" 
                  name="lastDiscussionByPS"
                  value={formData.lastDiscussionByPS}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label>Discussion Date and Time</label>
                <input 
                  type="datetime-local" 
                  name="discussionDateTime"
                  value={formData.discussionDateTime}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label>Possibility in %</label>
                <input 
                  type="text" 
                  name="possibilityPercentage"
                  value={formData.possibilityPercentage}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label>Next Call Schedule</label>
                <input 
                  type="datetime-local" 
                  name="nextCallSchedule"
                  value={formData.nextCallSchedule}
                  onChange={handleInputChange}
                />
              </div>

              <div className="form-group">
                <label>Status</label>
                <select 
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                >
                  <option value="">Select Status</option>
                  <option value="Need to share Quotation">Need to share Quotation</option>
                  <option value="Quotation Shared">Quotation Shared</option>
                  <option value="Shared Intro Mail">Shared Intro Mail</option>
                  <option value="Discussion done no any requirement">Discussion done no any requirement</option>
                  <option value="Intro Mail Sent">Intro Mail Sent</option>
                  <option value="Meeting Scheduled">Meeting Scheduled</option>
                  <option value="Upcoming Call Scheduled">Upcoming Call Scheduled</option>
                  <option value="Deal Closed">Deal Closed</option>
                </select>
              </div>

              <div className="form-group">
                <label>Created By</label>
                <input 
                  type="text" 
                  name="CreatedBy"
                  value={getCreatedByName(formData.CreatedBy)}
                  readOnly
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="submit-btn">
                {editingId ? 'Update Data' : 'Save Data'}
              </button>
              <button type="button" className="cancel-btn" onClick={() => {
                setFormData({
                  source: '',
                  companyName: '',
                  personName: '',
                  mailId: '',
                  mobileNumber: '',
                  designation: '',
                  location: '',
                  dealIn: '',
                  requirementDetails: '',
                  lastDiscussionDetails: '',
                  lastDiscussionByPS: '',
                  discussionDateTime: '',
                  possibilityPercentage: '',
                  nextCallSchedule: '',
                  status: '',
                  CreatedBy: localStorage.getItem('userEmail') || 'unknown@pragyavani.com'
                });
                setEditingId(null);
                setSelectedEmployee('');
              }}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default PreSaleData;