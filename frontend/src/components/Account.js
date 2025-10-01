import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../css/expense.css";

const API_URL = "      http://localhost:8005";
const FETCH_ENDPOINT = `${API_URL}/payment/requests`;
const UPDATE_ENDPOINT = `${API_URL}/payment/edit`;
const DELETE_ENDPOINT = `${API_URL}/payment/delete`;
const EMPLOYEES_ENDPOINT = `${API_URL}/employee/getAll`; // Added endpoint for employees

const Expense = () => {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState([]);
  const [employees, setEmployees] = useState([]); // New state for employees
  const [error, setError] = useState(null);
  const [showPopup, setShowPopup] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState(null);
  const [formData, setFormData] = useState({
    type: "",
    purpose: "",
    projectId: "",
    amount: "",
    gst: "",
    account: "",
    createdBy: "", // Added createdBy field
    status: "",
    document: null,
  });

  const fetchExpenses = async () => {
    try {
      const res = await axios.get(FETCH_ENDPOINT);
      console.log("Payment Requests Response:", res.data);
      setExpenses(res.data.data || []);
      setError(null);
    } catch (err) {
      console.error("Error fetching payment requests:", err);
      setError("Failed to fetch payment requests: " + (err.response?.data?.message || err.message));
    }
  };

  const fetchEmployees = async () => {
    try {
      const res = await axios.get(EMPLOYEES_ENDPOINT);
      console.log("Employees Response:", res.data);
      setEmployees(res.data.data || []);
    } catch (err) {
      console.error("Error fetching employees:", err);
      setError("Failed to fetch employees: " + (err.response?.data?.message || err.message));
    }
  };

  useEffect(() => {
    fetchExpenses();
    fetchEmployees(); // Fetch employees on mount
  }, []);

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this payment request?")) {
      try {
        const response = await axios.post(`${DELETE_ENDPOINT}/${id}`);
        setExpenses(expenses.filter((expense) => expense.id !== id));
        alert(response.data.message);
      } catch (err) {
        console.error("Error deleting payment request:", err);
        alert("Failed to delete payment request: " + (err.response?.data?.message || err.message));
      }
    }
  };

  const handleEdit = (expense) => {
    setSelectedExpense(expense);
    setFormData({
      type: expense.type || "",
      purpose: expense.purpose || "",
      projectId: expense.projectId || "",
      amount: String(expense.amount) || "",
      gst: expense.gst || "",
      account: String(expense.accountId) || "",
      createdBy: expense.createdBy || "", // Added createdBy
      status: expense.status || "",
      document: null,
      existingDocumentPath: expense.documentPath || ""
    });
    setShowPopup(true);
  };

  const handlePopupSubmit = async (e) => {
    e.preventDefault();
    try {
      const formDataToSend = new FormData();
      formDataToSend.append("type", formData.type);
      formDataToSend.append("purpose", formData.type === "Miscellaneous" ? formData.purpose : "");
      formDataToSend.append("projectId", formData.type === "Project" ? formData.projectId : "");
      formDataToSend.append("amount", Number(formData.amount));
      formDataToSend.append("gst", formData.gst);
      formDataToSend.append("account", formData.account);
      formDataToSend.append("createdBy", formData.createdBy); // Added createdBy
      formDataToSend.append("status", formData.status);
      if (formData.document) {
        formDataToSend.append("document", formData.document);
      } else {
        formDataToSend.append("existingDocumentPath", formData.existingDocumentPath);
      }

      const response = await axios.post(`${UPDATE_ENDPOINT}/${selectedExpense.id}`, formDataToSend, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      await fetchExpenses();
      setShowPopup(false);
      alert(response.data.message || "Expense updated successfully");
    } catch (err) {
      console.error("Error updating payment request:", err);
      alert("Failed to update payment request: " + (err.response?.data?.message || err.message));
    }
  };

  const getStatusChip = (status) => {
    const statusStyles = {
      "Pending for Approval": { background: "#FFA500", color: "white" },
      Approve: { background: "#4CAF50", color: "white" },
      Reject: { background: "#F44336", color: "white" },
      "Payment Done": { background: "#2196F3", color: "white" },
      default: { background: "#757575", color: "white" },
    };
    return (
      <span className="status-chip" style={statusStyles[status] || statusStyles.default}>
        {status || "Pending for Approval"}
      </span>
    );
  };

  return (
    <div className="expense-container">
     

      {error && <p className="error-message">{error}</p>}

      <div className="table-container">
        <table className="expense-table">
          <thead>
            <tr>
              <th>Types</th>
              <th>Purpose / Project ID</th>
              <th>Amount</th>
              <th>GST</th>
              <th>Created By</th> {/* Added Created By column */}
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
  {expenses.length > 0 ? (
    expenses
      .filter((expense) => expense.status === "Approved") // Sirf "Approve" wale filter karein
      .map((expense) => (
        <tr key={expense.id}>
          <td>{expense.type || "N/A"}</td>
          <td>{expense.type === "Project" ? expense.projectId || "N/A" : expense.purpose || "N/A"}</td>
          <td>₹{expense.amount || 0}</td>
          <td>{expense.gst || "N/A"}</td>
          <td>{expense.createdBy || "N/A"}</td> 
          <td>{getStatusChip(expense.status)}</td>
          <td>
            <button className="action-btn edit-btn" onClick={() => handleEdit(expense)}>
              Edit
            </button>
            <button className="action-btn delete-btn" onClick={() => handleDelete(expense.id)}>
              Delete
            </button>
          </td>
        </tr>
      ))
  ) : (
    <tr>
      <td colSpan="8">No approved payment requests found.</td>
    </tr>
  )}
</tbody>

        </table>
      </div>

      {showPopup && (
        <div className="popup-overlay">
          <div className="popup-content">
            <h2>Edit Payment Request</h2>
            <form onSubmit={handlePopupSubmit} encType="multipart/form-data">
              <div className="form-group">
                <label>Type:</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                >
                  <option value="Project">Project</option>
                  <option value="Miscellaneous">Miscellaneous</option>
                </select>
              </div>
              {formData.type === "Project" ? (
                <div className="form-group">
                  <label>Project ID:</label>
                  <input
                    type="number"
                    value={formData.projectId}
                    onChange={(e) => setFormData({ ...formData, projectId: e.target.value })}
                  />
                </div>
              ) : (
                <div className="form-group">
                  <label>Purpose:</label>
                  <input
                    type="text"
                    value={formData.purpose}
                    onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                  />
                </div>
              )}
              <div className="form-group">
                <label>Amount:</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>GST:</label>
                <input
                  type="text"
                  value={formData.gst}
                  onChange={(e) => setFormData({ ...formData, gst: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Account ID:</label>
                <input
                  type="number"
                  value={formData.account}
                  onChange={(e) => setFormData({ ...formData, account: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label>Created By:</label>
                <select
                  value={formData.createdBy}
                  onChange={(e) => setFormData({ ...formData, createdBy: e.target.value })}
                >
                  <option value="">Select</option>
                  {Array.isArray(employees) ? (
                    employees.map((emp) => (
                      <option key={emp.id} value={emp.name}>
                        {emp.name}
                      </option>
                    ))
                  ) : (
                    <option value="">No employees available</option>
                  )}
                </select>
              </div>
              <div className="form-group">
                <label>Status:</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                >
                  <option value="Pending for Approval">Pending for Approval</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Payment Done">Payment Done</option>
                </select>
              </div>
              <div className="form-group">
                <label>Document (optional):</label>
                <input
                  type="file"
                  accept=".jpeg,.jpg,.png,.pdf"
                  onChange={(e) => setFormData({ ...formData, document: e.target.files[0] })}
                />
                {formData.existingDocumentPath && !formData.document && (
                  <p>Current file: {formData.existingDocumentPath.split('/').pop()}</p>
                )}
              </div>
              <div className="popup-buttons">
                <button type="submit" className="submit-btn">Save</button>
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => setShowPopup(false)}
                >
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

export default Expense;