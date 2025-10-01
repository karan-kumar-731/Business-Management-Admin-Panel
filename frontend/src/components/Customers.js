import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import '../css/Customer.css';

const Customers = () => {
  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [expandedRow, setExpandedRow] = useState(null);
  const [editCustomer, setEditCustomer] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const loggedInEmail = localStorage.getItem('userEmail') || '';

  useEffect(() => {
    const fetchData = async () => {
      setError('');
      try {
        await fetchEmployees(); // Fetch employees first
        await fetchCustomers();
      } catch (err) {
        setError('Failed to load data. Please try again.');
      }
    };
    fetchData();
  }, []);

  const fetchCustomers = async () => {
    try {
      const response = await axios.get('http://localhost:8005/customer/getAll');
      console.log('Fetch Customers Response:', response.data);

      if (!response.data.Success) {
        throw new Error(response.data.message || 'Failed to fetch customers');
      }

      const updatedCustomers = (response.data.Data || []).map(customer => ({
        ...customer,
        ContactNumber: customer.ContactNo, // Map ContactNo to ContactNumber for frontend
        CreatedBy: customer.CreatedBy || loggedInEmail || 'unknown@pragyavani.com',
      }));

      // Apply access control based on logged-in user
      let filteredCustomers = [...updatedCustomers];
      if (
        loggedInEmail === 'manoj@pragyavani.com' ||
        loggedInEmail === 'pragya@pragyavani.com' ||
        loggedInEmail === 'tabrez@pragyavani.com' ||
        loggedInEmail === 'kartik@pragyavani.com'
      ) {
        // Administrators see all customers
        filteredCustomers = updatedCustomers;
      } else if (loggedInEmail === 'tabrez@pragyavani.com') {
        // Tabrez sees own and Atul's customers
        filteredCustomers = updatedCustomers.filter(customer =>
          ['tabrez@pragyavani.com', 'atul@pragyavani.com'].includes(customer.CreatedBy)
        );
      } else if (loggedInEmail === 'atul@pragyavani.com') {
        // Atul sees own and Ankit's customers
        filteredCustomers = updatedCustomers.filter(customer =>
          ['atul@pragyavani.com', 'ankit@pragyavani.com'].includes(customer.CreatedBy)
        );
      } else {
        // Other users see only their own customers
        filteredCustomers = updatedCustomers.filter(customer => customer.CreatedBy === loggedInEmail);
      }

      setCustomers(filteredCustomers);
    } catch (error) {
      console.error('Fetch Customers Error:', error);
      setError(`Failed to fetch customers: ${error.message}`);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await axios.get('http://localhost:8005/employee/getAll');
      console.log('Fetch Employees Response:', response.data);
      setEmployees(response.data.data || []);
    } catch (error) {
      console.error('Fetch Employees Error:', error);
      setError(`Failed to fetch employees: ${error.message}`);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this customer?')) {
      try {
        await axios.post(
          `http://localhost:8005/customer/delete/${id}`,
          {},
          { headers: { 'Content-Type': 'application/json' } }
        );
        alert('Customer deleted successfully!');
        await fetchCustomers();
      } catch (error) {
        console.error('Delete Error:', error);
        alert(`Failed to delete customer: ${error.response?.data?.message || error.message}`);
      }
    }
  };

  const handleEdit = (customer) => {
    setEditCustomer({
      id: customer.id,
      CustomerName: customer.CustomerName,
      CustomerAddress: customer.CustomerAddress,
      POCName: customer.POCName,
      ContactNumber: customer.ContactNumber,
      EmailId: customer.EmailId,
      GSTNumber: customer.GSTNumber,
      CreatedBy: customer.CreatedBy,
    });
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditCustomer(prev => ({ ...prev, [name]: value }));
  };

  const validateEdit = () => {
    const errors = {};
    if (!editCustomer.CustomerName) errors.CustomerName = 'Customer Name is required';
    if (!editCustomer.CustomerAddress) errors.CustomerAddress = 'Customer Address is required';
    if (!editCustomer.POCName) errors.POCName = 'POC Name is required';
    if (!/^[6-9]\d{9}$/.test(editCustomer.ContactNumber))
      errors.ContactNumber = 'Contact Number must be 10 digits starting with 6-9';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editCustomer.EmailId))
      errors.EmailId = 'Invalid Email ID';
    if (
      editCustomer.GSTNumber &&
      !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(editCustomer.GSTNumber)
    )
      errors.GSTNumber = 'Invalid GST Number';

    return errors;
  };

  const handleSaveEdit = async () => {
    const errors = validateEdit();
    if (Object.keys(errors).length > 0) {
      alert('Please fix the following errors:\n' + Object.values(errors).join('\n'));
      return;
    }

    try {
      await axios.post(
        'http://localhost:8005/customer/update',
        editCustomer,
        { headers: { 'Content-Type': 'application/json' } }
      );
      alert('Customer updated successfully!');
      await fetchCustomers();
      setEditCustomer(null);
    } catch (error) {
      console.error('Update Error:', error);
      alert(`Failed to update customer: ${error.response?.data?.message || error.message}`);
    }
  };

  const toggleDetails = (FormattedCustomerId) => {
    setExpandedRow(expandedRow === FormattedCustomerId ? null : FormattedCustomerId);
  };

  const handleAddCustomer = () => navigate('/customerform');

  const getCreatedByName = (createdByEmail) => {
    const employee = employees.find(emp => emp.email === createdByEmail);
    return employee ? employee.name : createdByEmail.split('@')[0] || 'N/A';
  };

  const filteredCustomers = customers.filter(customer =>
    customer.CustomerName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="customer-container">
      {error && <div className="error-message">{error}</div>}
      <div className="search-container">
        <input
          type="text"
          placeholder="Search by Customer Name"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
      </div>
      <button className="add-btn" onClick={handleAddCustomer}>Add Customer</button>
      <div className="table-wrapper">
        <table className="customer-table">
          <thead>
            <tr>
              <th>Customer ID</th>
              <th>Customer Name</th>
              <th>Email</th>
              <th>Contact Number</th>
              <th>Address</th>
              <th>Created By</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredCustomers.length === 0 ? (
              <tr>
                <td colSpan="7">No customers found</td>
              </tr>
            ) : (
              filteredCustomers.map((customer) => (
                <React.Fragment key={customer.id}>
                  <tr>
                    <td>{customer.FormattedCustomerId}</td>
                    <td>{customer.CustomerName || 'N/A'}</td>
                    <td>{customer.EmailId || 'N/A'}</td>
                    <td>{customer.ContactNumber || 'N/A'}</td>
                    <td>{customer.CustomerAddress || 'N/A'}</td>
                    <td>{getCreatedByName(customer.CreatedBy)}</td>
                    <td className="action-buttons">
                      <button className="edit-btn" onClick={() => handleEdit(customer)}>Edit</button>
                      <button className="delete-btn" onClick={() => handleDelete(customer.id)}>Delete</button>
                      <button className="more-btn" onClick={() => toggleDetails(customer.FormattedCustomerId)}>
                        {expandedRow === customer.FormattedCustomerId ? '-' : '+'}
                      </button>
                    </td>
                  </tr>
                  {expandedRow === customer.FormattedCustomerId && (
                    <tr className="details-row">
                      <td colSpan="7">
                        <div className="details-content">
                          <p><strong>POC Name:</strong> {customer.POCName || 'N/A'}</p>
                          <p><strong>GST Number:</strong> {customer.GSTNumber || 'N/A'}</p>
                          <p><strong>Created By:</strong> {getCreatedByName(customer.CreatedBy)}</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>

      {editCustomer && (
        <div className="modal">
          <div className="modal-content">
            <h3>Edit Customer</h3>
            <div className="input-group">
              <label>Customer Name</label>
              <input
                name="CustomerName"
                value={editCustomer.CustomerName || ''}
                onChange={handleEditChange}
                placeholder="Customer Name"
              />
            </div>
            <div className="input-group">
              <label>Customer Address</label>
              <textarea
                name="CustomerAddress"
                value={editCustomer.CustomerAddress || ''}
                onChange={handleEditChange}
                placeholder="Address"
              />
            </div>
            <div className="input-group">
              <label>POC Name</label>
              <input
                name="POCName"
                value={editCustomer.POCName || ''}
                onChange={handleEditChange}
                placeholder="POC Name"
              />
            </div>
            <div className="input-group">
              <label>Contact Number</label>
              <input
                name="ContactNumber"
                value={editCustomer.ContactNumber || ''}
                onChange={handleEditChange}
                placeholder="Contact Number"
              />
            </div>
            <div className="input-group">
              <label>Email ID</label>
              <input
                name="EmailId"
                value={editCustomer.EmailId || ''}
                onChange={handleEditChange}
                placeholder="Email"
              />
            </div>
            <div className="input-group">
              <label>GST Number (Optional)</label>
              <input
                name="GSTNumber"
                value={editCustomer.GSTNumber || ''}
                onChange={handleEditChange}
                placeholder="GST Number"
              />
            </div>
            <div className="input-group">
              <label>Created By</label>
              <input name="CreatedBy" value={editCustomer.CreatedBy || ''} readOnly />
            </div>
            <div className="button-group">
              <button onClick={handleSaveEdit}>Save</button>
              <button onClick={() => setEditCustomer(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Customers;