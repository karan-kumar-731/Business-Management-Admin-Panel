import React, { useState, useEffect } from "react";
import axios from "axios";
import '../css/Userform.css';
import { useNavigate } from 'react-router-dom';

const Userform = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    reportingManager: "",
    employeeId: "",
    joiningDate: "",
    password: "",
    employeeType: "",
    department: "",
    jobTitle: "",
    accessAllowed: {},
  });

  const [errors, setErrors] = useState({});
  const [existingEmployees, setExistingEmployees] = useState([]);
  const [showAccessModal, setShowAccessModal] = useState(false);
  const navigate = useNavigate();

  const modules = {
    "Dashboard": ["view", "edit"],
    "Customers": ["view", "edit"],
    "Vendor": ["view", "edit"],
    "ServiceVendor": ["view", "edit"],
    "MaterialVendor": ["view", "edit"],
    "Quétation": ["view", "edit"],
    "Project": ["view", "edit"],
    "PaymentRequest": ["view", "edit"],
    "CustomerPortal": ["view", "edit"],
    "Account": ["view", "edit"],
    "HR": ["view", "edit"],
    "User": ["view", "edit"],
    "Sales": ["view", "edit"],
    "Purchase": ["view", "edit"],
    "SiteEngineer": ["view", "edit"]
  };

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const response = await axios.get('      http://localhost:8005/employee/getAll');
        setExistingEmployees(response.data.data || []);
      } catch (error) {
        console.error('Fetch Employees Error:', error);
        alert('Failed to fetch existing employees. Duplicate checks may not work.');
      }
    };
    fetchEmployees();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleAccessChange = (module, permission) => {
    setFormData(prev => {
      const currentPermissions = prev.accessAllowed[module] || [];
      let newPermissions;
      
      if (currentPermissions.includes(permission)) {
        newPermissions = currentPermissions.filter(p => p !== permission);
      } else {
        newPermissions = [...currentPermissions, permission];
      }

      return {
        ...prev,
        accessAllowed: {
          ...prev.accessAllowed,
          [module]: newPermissions.length > 0 ? newPermissions : undefined,
        },
      };
    });
  };

  const validateForm = () => {
    let newErrors = {};

    if (!formData.name) newErrors.name = "Name is required";
    if (!formData.email) newErrors.email = "Email is required";
    else if (!/^\S+@\S+\.\S+$/.test(formData.email)) newErrors.email = "Invalid email";
    if (!formData.phone) newErrors.phone = "Phone number is required";
    else if (!/^\d{10}$/.test(formData.phone)) newErrors.phone = "Invalid phone number (10 digits required)";
    if (!formData.reportingManager) newErrors.reportingManager = "Reporting Manager is required";
    if (!formData.employeeId) newErrors.employeeId = "Employee ID is required";
    if (!formData.joiningDate) newErrors.joiningDate = "Joining Date is required";
    if (!formData.password) newErrors.password = "Password is required";
    else if (formData.password.length < 6) newErrors.password = "Password must be at least 6 characters";
    if (!formData.employeeType) newErrors.employeeType = "Employee Type is required";
    if (!formData.department) newErrors.department = "Department is required";
    if (!formData.jobTitle) newErrors.jobTitle = "Job Title is required";

    if (existingEmployees.some(emp => emp.email.toLowerCase() === formData.email.toLowerCase())) {
      newErrors.email = "This email is already in use";
    }
    if (existingEmployees.some(emp => emp.empId.toLowerCase() === formData.employeeId.toLowerCase())) {
      newErrors.employeeId = "This Employee ID is already in use";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (validateForm()) {
      try {
        const response = await axios.post(
          '      http://localhost:8005/employee/addemployee',
          {
            name: formData.name,
            email: formData.email,
            mobileNumber: formData.phone,
            reportingManager: formData.reportingManager,
            empId: formData.employeeId,
            joiningDate: formData.joiningDate,
            password: formData.password,
            employeeType: formData.employeeType,
            department: formData.department,
            jobTitle: formData.jobTitle,
            accessAllowed: formData.accessAllowed,
          },
          { headers: { 'Content-Type': 'application/json' } }
        );
        
        alert('Employee registered successfully!');
        setFormData({
          name: "",
          email: "",
          phone: "",
          reportingManager: "",
          employeeId: "",
          joiningDate: "",
          password: "",
          employeeType: "",
          department: "",
          jobTitle: "",
          accessAllowed: {},
        });
        
        const updatedEmployees = await axios.get('      http://localhost:8005/employee/getAll');
        setExistingEmployees(updatedEmployees.data.data || []);
        navigate('/user');
      } catch (error) {
        console.error('Submit Error:', error);
        const errorMessage = error.response?.data?.message || error.message;
        alert(`Failed to register employee: ${errorMessage}`);
      }
    }
  };

  return (
    <div className="form-container">
      <div className="form-box">
        <h2>Create User</h2>
        <button
          className="cancel"
          onClick={() => navigate("/user")}
        >
          Cancel
        </button>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name</label>
            <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Enter full name" />
            {errors.name && <p className="error">{errors.name}</p>}
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="Enter email" />
            {errors.email && <p className="error">{errors.email}</p>}
          </div>
          <div className="form-group">
            <label>Phone Number</label>
            <input type="text" name="phone" value={formData.phone} onChange={handleChange} placeholder="Enter phone number" />
            {errors.phone && <p className="error">{errors.phone}</p>}
          </div>
          <div className="form-group">
            <label>Reporting Manager</label>
            <select 
              name="reportingManager" 
              value={formData.reportingManager} 
              onChange={handleChange}
            >
              <option value="">Select Reporting Manager</option>
              {existingEmployees.map((employee) => (
                <option key={employee.empId} value={employee.name}>
                  {employee.name}
                </option>
              ))}
            </select>
            {errors.reportingManager && <p className="error">{errors.reportingManager}</p>}
          </div>
          <div className="form-group">
            <label>Employee ID</label>
            <input type="text" name="employeeId" value={formData.employeeId} onChange={handleChange} placeholder="Enter employee ID" />
            {errors.employeeId && <p className="error">{errors.employeeId}</p>}
          </div>
          <div className="form-group">
            <label>Employee Type</label>
            <select name="employeeType" value={formData.employeeType} onChange={handleChange}>
              <option value="">Select Employee Type</option>
              <option value="Administrator">Administrator</option>
              <option value="Manager">Manager</option>
              <option value="Regular">Regular</option>
              <option value="Contractor">Contractor</option>
            </select>
            {errors.employeeType && <p className="error">{errors.employeeType}</p>}
          </div>
          <div className="form-group">
            <label>Department</label>
            <input 
              type="text" 
              name="department" 
              value={formData.department} 
              onChange={handleChange} 
              placeholder="Enter department" 
            />
            {errors.department && <p className="error">{errors.department}</p>}
          </div>
          <div className="form-group">
            <label>Job Title</label>
            <input 
              type="text" 
              name="jobTitle" 
              value={formData.jobTitle} 
              onChange={handleChange} 
              placeholder="Enter job title" 
            />
            {errors.jobTitle && <p className="error">{errors.jobTitle}</p>}
          </div>
          <div className="form-group">
            <label>Joining Date</label>
            <input type="date" name="joiningDate" value={formData.joiningDate} onChange={handleChange} />
            {errors.joiningDate && <p className="error">{errors.joiningDate}</p>}
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="Enter password" />
            {errors.password && <p className="error">{errors.password}</p>}
          </div>
          <div className="form-group">
            <label>Access Allowed</label>
            <button 
              type="button" 
              className="access-btn" 
              onClick={() => setShowAccessModal(true)}
            >
              Configure Module Access
            </button>
          </div>
          <button type="submit" className="submit-btn">Register</button>
        </form>
      </div>

      {showAccessModal && (
        <div className="access-modal">
          <div className="access-modal-content">
            <h3>Configure Module Access</h3>
            <button
              className="cancel"
              onClick={() => navigate("/userform")}
            >
              Cancel
            </button>
            <div className="module-list" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
              {Object.entries(modules).map(([module, permissions]) => (
                <div key={module} className="module-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px' }}>
                  <span>{module}</span>
                  <div className="checkbox-group" style={{ display: 'flex', gap: '10px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '5px', color: "blue" }}>
                      <input
                        type="checkbox"
                        name={module}
                        value="none"
                        checked={!(formData.accessAllowed[module]?.length > 0)}
                        onChange={() => {
                          setFormData(prev => ({
                            ...prev,
                            accessAllowed: {
                              ...prev.accessAllowed,
                              [module]: [],
                            },
                          }));
                        }}
                      />
                      None
                    </label>
                    {permissions.map(permission => (
                      <label key={permission} style={{ display: 'flex', alignItems: 'center', gap: '5px', color: "blue" }}>
                        <input
                          type="checkbox"
                          name={module}
                          value={permission}
                          checked={(formData.accessAllowed[module] || []).includes(permission)}
                          onChange={() => handleAccessChange(module, permission)}
                        />
                        {permission.charAt(0).toUpperCase() + permission.slice(1)}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <button 
              className="close-modal-btn" 
              onClick={() => setShowAccessModal(false)}
            >
              Save & Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Userform;