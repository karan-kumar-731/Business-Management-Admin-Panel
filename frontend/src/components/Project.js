import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../css/Project.css";

const Project = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [expandedRow, setExpandedRow] = useState(null);
  const [editProject, setEditProject] = useState(null);
  const [searchName, setSearchName] = useState("");

  // Get logged-in user's email from localStorage (matching Customers.js convention)
  const loggedInUserEmail = localStorage.getItem("userEmail") || "unknown@default.com";

  useEffect(() => {
    const fetchData = async () => {
      await fetchProjects();
      await fetchEmployees();
    };
    fetchData();
  }, []);

  const fetchProjects = async () => {
    try {
      const response = await axios.get("      http://localhost:8005/project/getAll");
      const result = response.data.data || [];
      console.log("Fetched Projects:", result);
      const updatedProjects = result.map(project => ({
        ...project,
        CreatedBy: project.CreatedBy || loggedInUserEmail,
      }));
      setProjects(updatedProjects);
    } catch (error) {
      console.error("Error fetching projects:", error);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await axios.get("      http://localhost:8005/employee/getAll");
      console.log("Fetch Employees Response:", response.data);
      setEmployees(response.data.data || []);
    } catch (error) {
      console.error("Fetch Employees Error:", error);
    }
  };

  const getCreatedByName = (createdByEmail) => {
    const employee = employees.find(emp => emp.email === createdByEmail);
    return employee ? employee.name : createdByEmail || "N/A";
  };

  const handleEdit = (project) => {
    // Set createdBy as read-only with the original or logged-in user email
    setEditProject({
      ...project,
      CreatedBy: project.CreatedBy || loggedInUserEmail,
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditProject((prevState) => ({
      ...prevState,
      [name]: name === "pincode" ? parseInt(value) || "" : value,
    }));
  };

  const handleSave = async () => {
    try {
      const formatDate = (date) => (date ? new Date(date).toISOString().split("T")[0] : "");

      const updatedProject = {
        ...editProject,
        pincode: parseInt(editProject.pincode) || editProject.pincode,
        startDate: formatDate(editProject.startDate),
        endDate: formatDate(editProject.endDate),
        CreatedBy: editProject.CreatedBy || loggedInUserEmail, // Ensure CreatedBy is set
      };

      console.log("Sending PUT request with payload:", updatedProject);

      const response = await axios.put(
        `      http://localhost:8005/project/${editProject.id}`,
        updatedProject,
        {
          headers: { "Content-Type": "application/json" },
        }
      );

      console.log("Server Response:", response);

      if (response.status === 200) {
        alert("Project updated successfully!");
        setEditProject(null);
        fetchProjects();
      }
    } catch (error) {
      console.error("Error updating project:", error.response || error);
      alert(`Failed to update project: ${error.response?.data?.message || error.message || "Network Error"}`);
    }
  };

  const handleCancel = () => {
    setEditProject(null);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this project?")) {
      try {
        await axios.post(
          `      http://localhost:8005/project/${id}/delete`,
          {},
          { headers: { "Content-Type": "application/json" } }
        );
        alert("Project deleted successfully!");
        fetchProjects();
      } catch (error) {
        console.error("Error deleting project:", error);
      }
    }
  };

  const toggleRow = (id) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  const filteredProjects = projects.filter((project) =>
    project.clientId?.toLowerCase().includes(searchName.toLowerCase()) || ""
  );

  return (
    <div className="project-container">
      <div className="search-container">
        <input
          type="text"
          className="search-input"
          placeholder="Search by Client Name"
          value={searchName}
          onChange={(e) => setSearchName(e.target.value)}
        />
      </div>
      <button
        className="add-btn"
        onClick={() => navigate("/projectform", { state: { CreatedBy: loggedInUserEmail } })}
      >
        Add
      </button>

      <div className="table-wrapper">
        <table className="project-table">
          <thead>
            <tr>
              <th>Project ID</th>
              <th>Client Name</th>
              <th>Vendor Name</th>
              <th>Executor Name</th>
              <th>Budget</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Status</th>
              <th>Budget Status</th>
              <th>Created By</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredProjects.map((project) => (
              <React.Fragment key={project.id}>
                <tr>
                  <td>{project.projectID || "NA"}</td>
                  <td>{project.clientId || "N/A"}</td>
                  <td>{project.vendorName || "N/A"}</td>
                  <td>{project.executorName || "N/A"}</td>
                  <td>{project.budget || "N/A"}</td>
                  <td>
                    {project.startDate
                      ? new Date(project.startDate).toLocaleDateString()
                      : "N/A"}
                  </td>
                  <td>
                    {project.endDate
                      ? new Date(project.endDate).toLocaleDateString()
                      : "N/A"}
                  </td>
                  <td>{project.status || "N/A"}</td>
                  <td>{project.budgetStatus || "N/A"}</td>
                  <td>{getCreatedByName(project.CreatedBy)}</td>
                  <td className="action-buttons">
                    <button className="edit-btn" onClick={() => handleEdit(project)}>
                      Edit
                    </button>
                    <button className="delete-btn" onClick={() => handleDelete(project.id)}>
                      Delete
                    </button>
                    <button
                      className="more-btn"
                      onClick={() => toggleRow(project.id)}
                    >
                      {expandedRow === project.id ? "-" : "+"}
                    </button>
                  </td>
                </tr>
                {expandedRow === project.id && (
                  <tr className="details-row">
                    <td colSpan="11">
                      <div className="details-content">
                        <p><strong>Quotation No:</strong> {project.quotationNo || "N/A"}</p>
                        <p><strong>Work Details:</strong> {project.workDetails || "N/A"}</p>
                        <p><strong>Work Address:</strong> {project.workAddress || "N/A"}</p>
                        <p><strong>Vendor Code:</strong> {project.vendorCode || "N/A"}</p>
                        <p><strong>Contact No:</strong> {project.contactNo || "N/A"}</p>
                        <p><strong>Pincode:</strong> {project.pincode || "N/A"}</p>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {editProject && (
        <div className="modal">
          <div className="modal-content">
            <h3>Edit Project</h3>
            <form className="edit-form">
              <div className="form-group">
                <label>Client Name:</label>
                <input
                  name="clientId"
                  value={editProject.clientId || ""}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label>Vendor Name:</label>
                <input
                  name="vendorName"
                  value={editProject.vendorName || ""}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label>Executor Name:</label>
                <input
                  name="executorName"
                  value={editProject.executorName || ""}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label>Budget:</label>
                <input
                  name="budget"
                  value={editProject.budget || ""}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label>Start Date:</label>
                <input
                  type="date"
                  name="startDate"
                  value={editProject.startDate || ""}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label>End Date:</label>
                <input
                  type="date"
                  name="endDate"
                  value={editProject.endDate || ""}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label>Status:</label>
                <select
                  name="status"
                  value={editProject.status || ""}
                  onChange={handleInputChange}
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
              <div className="form-group">
                <label>Budget Status:</label>
                <select
                  name="budgetStatus"
                  value={editProject.budgetStatus || ""}
                  onChange={handleInputChange}
                >
                  <option value="Approval Pending">Approval Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
               
                </select>
              </div>
              <div className="form-group">
                <label>Created By:</label>
                <input
                  name="CreatedBy"
                  value={getCreatedByName(editProject.CreatedBy)}
                  readOnly
                />
              </div>
              <div className="form-group">
                <label>Quotation No:</label>
                <input
                  name="quotationNo"
                  value={editProject.quotationNo || ""}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label>Work Details:</label>
                <input
                  name="workDetails"
                  value={editProject.workDetails || ""}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label>Work Address:</label>
                <input
                  name="workAddress"
                  value={editProject.workAddress || ""}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label>Vendor Code:</label>
                <input
                  name="vendorCode"
                  value={editProject.vendorCode || ""}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label>Contact No:</label>
                <input
                  name="contactNo"
                  value={editProject.contactNo || ""}
                  onChange={handleInputChange}
                />
              </div>
              <div className="form-group">
                <label>Pincode:</label>
                <input
                  name="pincode"
                  value={editProject.pincode || ""}
                  onChange={handleInputChange}
                />
              </div>
              <div className="modal-buttons">
                <button type="button" className="add-btn" onClick={handleSave}>
                  Save
                </button>
                <button type="button" className="back-btn" onClick={handleCancel}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Project;