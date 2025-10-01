import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import "../css/ProjectForm.css";

const ProjectForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEditMode = !!id;

  const [clients, setClients] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [executors, setExecutors] = useState([]);

  const [formData, setFormData] = useState({
    clientId: '',
    quotationNo: '',
    executorName: '',
    status: '',
    workDetails: '',
    workAddress: '',
    vendorCode: '',
    vendorName: '',
    contactNo: '',
    budget: '',
    budgetStatus: 'Approval Pending',
    createdBy: '',
    startDate: '',
    endDate: '',
    pincode: ''
  });

  useEffect(() => {
    fetchClients();
    fetchExecutors();
    if (isEditMode) {
      fetchProject();
    }
  }, [id]);

  const fetchClients = async () => {
    try {
      const response = await fetch('      http://localhost:8005/quotation/getAll');
      if (!response.ok) throw new Error('Failed to fetch quotations');
      const result = await response.json();
      setClients(result.data || []);
    } catch (error) {
      console.error("Error fetching quotations:", error);
      alert("Failed to load quotations.");
    }
  };

  const fetchExecutors = async () => {
    try {
      const response = await fetch('      http://localhost:8005/employee/getAll');
      if (!response.ok) throw new Error('Failed to fetch employees');
      const result = await response.json();
      setExecutors(result.data?.map(emp => emp.name) || []);
    } catch (error) {
      console.error("Error fetching employees:", error);
      alert("Failed to load employees.");
    }
  };

  const fetchProject = async () => {
    try {
      const response = await fetch(`      http://localhost:8005/project/${id}`);
      if (!response.ok) throw new Error('Failed to fetch project');
      const result = await response.json();
      setFormData(result.data);
      if (result.data.pincode) {
        await fetchVendorsByPincode(result.data.pincode);
      }
    } catch (error) {
      console.error("Error fetching project:", error);
      alert("Failed to load project details.");
    }
  };

  const fetchVendorsByPincode = async (pincode) => {
    try {
      const response = await fetch('      http://localhost:8005/Vendor/GetVendor');
      if (!response.ok) throw new Error('Failed to fetch vendors');
      const result = await response.json();
      if (result.Success) {
        const filteredVendors = result.Data.filter(vendor => vendor.PinCode === parseInt(pincode));
        setVendors(filteredVendors);
        if (filteredVendors.length === 0) {
          setFormData(prev => ({ ...prev, vendorCode: '', vendorName: '', contactNo: '' }));
        } else if (isEditMode && formData.vendorName) {
          const selectedVendor = filteredVendors.find(v => v.VendorName === formData.vendorName);
          if (selectedVendor) {
            setFormData(prev => ({
              ...prev,
              vendorCode: selectedVendor.VendorCode || '',
              contactNo: selectedVendor.PocContact || ''
            }));
          }
        }
      }
    } catch (error) {
      console.error("Error fetching vendors:", error);
      setVendors([]);
      setFormData(prev => ({ ...prev, vendorCode: '', vendorName: '', contactNo: '' }));
      alert("Failed to load vendors.");
    }
  };

  const handleChange = async (e) => {
    const { name, value } = e.target;
    if (name === 'clientId') {
      if (value === '') {
        setFormData((prev) => ({
          ...prev,
          clientId: '',
          workAddress: '',
          workDetails: '',
          contactNo: ''
        }));
      } else {
        const selectedClient = clients.find(client => client.CustomerName === value);
        setFormData((prev) => ({
          ...prev,
          clientId: value,
          workAddress: selectedClient?.WorkLocation || '',
          workDetails: selectedClient?.WorkType || '',
          contactNo: selectedClient?.ContactNo || '',
        }));
      }
    } else if (name === 'pincode') {
      if (!/^\d*$/.test(value)) return;
      setFormData((prev) => ({ ...prev, pincode: value }));
      if (value.length === 6) await fetchVendorsByPincode(value);
      else setVendors([]);
    } else if (name === 'vendorName') {
      const selectedVendor = vendors.find(v => v.VendorName === value);
      setFormData((prev) => ({
        ...prev,
        vendorName: value,
        vendorCode: selectedVendor?.VendorCode || '',
        contactNo: selectedVendor?.PocContact || '',
      }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      const url = isEditMode ? `      http://localhost:8005/project/${id}` : "      http://localhost:8005/project/addproject";
      const method = isEditMode ? "PUT" : "POST";

      const payload = {
        ...formData,
        pincode: formData.pincode.toString(),
        budget: formData.budget || null,
        createdBy: formData.createdBy || null,
      };

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const responseData = await (response.headers.get('content-type')?.includes('application/json') 
        ? response.json() 
        : response.text());

      if (!response.ok) {
        throw new Error(typeof responseData === 'string' 
          ? responseData 
          : responseData.message || `Failed to submit project: ${response.statusText}`);
      }

      alert(`Project ${isEditMode ? 'Updated' : 'Created'} Successfully!`);
      navigate('/project');
    } catch (error) {
      console.error("Error submitting form:", error);
      alert(error.message || "An unexpected error occurred.");
    }
  };

  return (
    <div className="project-form-container">
      {isEditMode ? 'Edit Project' : ''}
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label>Customer Name:</label>
            <select name="clientId" value={formData.clientId} onChange={handleChange} required>
              <option value="">Select Customer</option>
              {[...new Set(clients.map(client => client.CustomerName))].map(customerName => (
                <option key={customerName} value={customerName}>{customerName}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Executor Name:</label>
            <select name="executorName" value={formData.executorName} onChange={handleChange} required>
              <option value="">Select Executor</option>
              {executors.map((executor, index) => (
                <option key={index} value={executor}>{executor}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Status:</label>
            <select name="status" value={formData.status} onChange={handleChange} required>
              <option value="">Select Status</option>
              <option value="Completed">Completed</option>
              <option value="In Progress">In Progress</option>
              <option value="Pending">Pending</option>
            </select>
          </div>

          <div className="form-group">
            <label>Work Details:</label>
            <input type="text" name="workDetails" value={formData.workDetails} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label>Work Address:</label>
            <input type="text" name="workAddress" value={formData.workAddress} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label>Pincode:</label>
            <input type="text" name="pincode" value={formData.pincode} onChange={handleChange} maxLength="6" placeholder="Enter 6-digit pincode" required />
          </div>

          <div className="form-group">
            <label>Vendor Name:</label>
            <select name="vendorName" value={formData.vendorName} onChange={handleChange} disabled={vendors.length === 0} required>
              <option value="">Select Vendor</option>
              {vendors.map(vendor => (
                <option key={vendor.VendorCode} value={vendor.VendorName}>{vendor.VendorName}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label>Vendor Code:</label>
            <input type="text" name="vendorCode" value={formData.vendorCode} readOnly placeholder="Auto-filled from vendor" />
          </div>

          <div className="form-group">
            <label>Contact No:</label>
            <input type="text" name="contactNo" value={formData.contactNo} readOnly placeholder="Auto-filled from vendor or quotation" />
          </div>

          <div className="form-group">
            <label>Budget:</label>
            <input
              type="number"
              name="budget"
              value={formData.budget}
              onChange={handleChange}
              placeholder="Enter budget amount"
              min="0"
              step="0.01"
              required
            />
          </div>

          <div className="form-group">
            <label>Budget Status:</label>
            <select name="budgetStatus" value={formData.budgetStatus} onChange={handleChange} required>
              <option value="Approval Pending">Approval Pending</option>
            </select>
          </div>

          <div className="form-group">
            <label>Start Date:</label>
            <input type="date" name="startDate" value={formData.startDate} onChange={handleChange} required />
          </div>

          <div className="form-group">
            <label>End Date:</label>
            <input type="date" name="endDate" value={formData.endDate} onChange={handleChange} required />
          </div>
        </div>

        <div className="button-container">
          <button type="submit">{isEditMode ? 'Update' : 'Submit'}</button>
          <button type="button" onClick={() => navigate('/project')}>Cancel</button>
        </div>
      </form>
    </div>
  );
};

export default ProjectForm;