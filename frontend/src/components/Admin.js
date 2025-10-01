import React, { useEffect, useState } from "react";
import axios from "axios";
import "../css/admin.css";
import { useNavigate } from 'react-router-dom';

const Admin = () => {
  const [users, setUsers] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [showAccessModal, setShowAccessModal] = useState(false);
  const navigate = useNavigate();
  const handleAddUser = () => navigate('/Userform');

  const employeeTypes = ["Administrator", "Manager", "Regular", "Contractor"];

  const modules = {
    "Dashboard": ["view", "edit"],
    "Customers": ["view", "edit"],
    "Vendor": ["view", "edit"],
    "ServiceVendor": ["view", "edit"],
    "MaterialVendor": ["view", "edit"],
    "Quotation": ["view", "edit"],
    "Project": ["view", "edit"],
    "PaymentRequest": ["view", "edit"],
    "CustomerPortal": ["view", "edit"],
    "Account": ["view", "edit"],
    "HR": ["view", "edit"],
    "User": ["view", "edit"],
    "Sales": ["view", "edit"], // Existing module
    "Purchase": ["view", "edit"], // Added Purchase module
    "SiteEngineer": ["view", "edit"], // Added SiteEngineer module
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await axios.get("      http://localhost:8005/employee/getAll");
      console.log("Fetched Users:", response.data);
      setUsers(response.data.data || []);
      setManagers(response.data.data || []);
    } catch (error) {
      console.error("Error fetching users:", error);
      alert("Failed to fetch users");
    }
    setLoading(false);
  };

  const handleDelete = async (id, userName) => {
    if (window.confirm(`Do you want to delete the selected record: ${userName}?`)) {
      setDeleting(true);
      try {
        await axios.post("      http://localhost:8005/employee/deleteEmployee", { id });
        alert("Record successfully deleted!");
        fetchUsers();
      } catch (error) {
        console.error("Error deleting user:", error);
        alert("Failed to delete user.");
      }
      setDeleting(false);
    }
  };

  const openEditModal = (user) => {
    setEditUser({
      ...user,
      password: "", // Empty by default, user must enter it if updating
      accessAllowed: user.accessAllowed || {},
    });
  };

  const closeEditModal = () => {
    setEditUser(null);
    setShowAccessModal(false);
  };

  const handleAccessChange = (module, permission) => {
    setEditUser(prev => {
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

  const handleUpdate = async () => {
    if (!editUser) return;

    try {
      const payload = {
        id: editUser.id,
        name: editUser.name,
        email: editUser.email,
        mobileNumber: editUser.mobileNumber,
        reportingManager: editUser.reportingManager || null,
        empId: editUser.empId,
        joiningDate: editUser.joiningDate, // Send as YYYY-MM-DD from input
        employeeType: editUser.employeeType,
        accessAllowed: editUser.accessAllowed,
        password: editUser.password, // Use entered password
      };

      console.log("Update Payload:", payload);

      await axios.post("      http://localhost:8005/employee/updateEmployee", payload);

      alert("User updated successfully!");
      fetchUsers();
      closeEditModal();
    } catch (error) {
      console.error("Error updating user:", error);
      console.error("Server Response:", error.response?.data);
      alert("Failed to update user: " + (error.response?.data?.message || error.message));
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return "N/A";
    const date = new Date(timestamp);
    return date.toLocaleDateString("en-GB");
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  return (
    <>
      <button onClick={handleAddUser} className="add-btn">Add User</button>
      <div className="users-page">
        <div className="users-header">
          <h3>Users</h3>
          <button className="add-user-btn" onClick={fetchUsers} disabled={loading}>
            {loading ? "Refreshing..." : "🔄 Refresh"}
          </button>
        </div>

        <div className="table-container">
          <table className="users-table">
            <thead>
              <tr>
                <th>Actions</th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th className="force-visible">Employee ID</th>
                <th>Reporting Manager</th>
                <th>Created At</th>
              </tr>
            </thead>
            <tbody>
              {users.length > 0 ? (
                users.map((user, index) => (
                  <tr key={index}>
                    <td>
                      <button className="edit-btn" onClick={() => openEditModal(user)}>Edit</button>
                      <button 
                        className="delete-btn" 
                        onClick={() => handleDelete(user.id, user.name)}
                        disabled={deleting}
                      >
                        {deleting ? "Deleting..." : "Delete"}
                      </button>
                    </td>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{user.mobileNumber}</td>
                    <td className="force-visible">{user.empId || "N/A"}</td>
                    <td>{user.reportingManager}</td>
                    <td>{formatDate(user.createdAt)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="no-data">No users found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {editUser && (
          <div className="edit-modal">
            <div className="modal-content">
              <h3>Edit User</h3>
              <label>Name:</label>
              <input 
                type="text" 
                value={editUser.name} 
                onChange={(e) => setEditUser({ ...editUser, name: e.target.value })} 
              />
              <label>Email:</label>
              <input 
                type="email" 
                value={editUser.email} 
                onChange={(e) => setEditUser({ ...editUser, email: e.target.value })} 
              />
              <label>Reporting Manager:</label>
              <select
                value={editUser.reportingManager || ""}
                onChange={(e) => setEditUser({ ...editUser, reportingManager: e.target.value })}
              >
                <option value="">Select Reporting Manager</option>
                {managers.map((manager) => (
                  <option key={manager.id} value={manager.name}>
                    {manager.name}
                  </option>
                ))}
              </select>
              <label>Phone:</label>
              <input 
                type="text" 
                value={editUser.mobileNumber} 
                onChange={(e) => setEditUser({ ...editUser, mobileNumber: e.target.value })} 
              />
              <label>Employee ID (Unchangeable):</label>
              <input 
                type="text" 
                value={editUser.empId} 
                disabled 
                className="disabled-input force-visible" 
              />
              <label>Joining Date:</label>
              <input 
                type="date" 
                value={editUser.joiningDate ? new Date(editUser.joiningDate).toISOString().split('T')[0] : ""} 
                onChange={(e) => setEditUser({ ...editUser, joiningDate: e.target.value })} 
              />
              <label>Password (required):</label>
              <input 
                type="password" 
                value={editUser.password} 
                onChange={(e) => setEditUser({ ...editUser, password: e.target.value })} 
                placeholder="Enter current or new password"
              />
              <label>Access Allowed:</label>
              <button 
                type="button" 
                className="access-btn" 
                onClick={() => setShowAccessModal(true)}
              >
                Configure Module Access
              </button>

              <div className="modal-buttons">
                <button className="save-btn" onClick={handleUpdate}>Save</button>
                <button className="cancel-btn" onClick={closeEditModal}>Cancel</button>
              </div>
            </div>

            {showAccessModal && (
              <div className="access-modal">
                <div className="access-modal-content">
                  <h3>Configure Module Access</h3>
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
                              checked={!(editUser.accessAllowed[module]?.length > 0)}
                              onChange={() => {
                                setEditUser(prev => ({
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
                                checked={(editUser.accessAllowed[module] || []).includes(permission)}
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
        )}
      </div>
    </>
  );
};

export default Admin;