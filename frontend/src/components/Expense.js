import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../css/expense.css";

const API_URL = "      http://localhost:8005";
const FETCH_ENDPOINT = `${API_URL}/payment/requests`;
const UPDATE_ENDPOINT = `${API_URL}/payment/edit`;
const DELETE_ENDPOINT = `${API_URL}/payment/delete`;
const EMPLOYEES_ENDPOINT = `${API_URL}/employee/getAll`;

const Expense = () => {
  const navigate = useNavigate();
  const [expenses, setExpenses] = useState([]);
  const [employees, setEmployees] = useState([]);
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
    createdBy: "",
    status: "Pending for Approval",
    document: null,
    paymentSlip: null,
  });

  const userEmail = localStorage.getItem('userEmail') || 'unknown@pragyavani.com';
  const userRole = localStorage.getItem('userRole') || 'employee'; // Assume roles: 'employee', 'manager', 'accountant'

  const fetchExpenses = async () => {
    try {
      const res = await axios.get(`${FETCH_ENDPOINT}?email=${userEmail}`, {
        headers: {
          "User-Email": userEmail,
        },
      });
      console.log("Payment Requests Response:", res.data);
      let filteredExpenses = res.data.data || [];
      
      // Filter expenses based on user role
      if (userRole === 'employee') {
        filteredExpenses = filteredExpenses.filter(exp => exp.createdBy === userEmail);
      } else if (userRole === 'manager') {
        // Managers see requests from their team
        const teamEmails = employees
          .filter(emp => emp.managerEmail === userEmail)
          .map(emp => emp.email);
        filteredExpenses = filteredExpenses.filter(
          exp => exp.createdBy === userEmail || teamEmails.includes(exp.createdBy)
        );
      } // Accountants see all expenses
      
      setExpenses(filteredExpenses);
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
    fetchEmployees();
  }, []);

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this payment request?")) {
      try {
        const expenseToDelete = expenses.find((expense) => expense.id === id);
        if (!expenseToDelete) {
          throw new Error("Expense not found in the list");
        }
        const requestBody = { id: id, type: expenseToDelete.type };
        const response = await axios.delete(`${DELETE_ENDPOINT}/${id}`, {
          headers: {
            "User-Email": userEmail,
            "Content-Type": "application/json",
          },
          data: requestBody,
        });
        console.log("Delete Response:", response.data);
        if (response.status === 200) {
          setExpenses(expenses.filter((expense) => expense.id !== id));
          alert(response.data.message || "Payment request deleted successfully");
        } else {
          throw new Error("Unexpected response status: " + response.status);
        }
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
      createdBy: expense.createdBy || "",
      status: expense.status || "Pending for Approval",
      document: null,
      paymentSlip: null,
      existingDocumentPath: expense.documentPath || "",
      existingPaymentSlipPath: expense.paymentSlipPath || "",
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
      formDataToSend.append("createdBy", formData.createdBy);
      
      // Restrict status updates based on role
      if (userRole === 'accountant' && formData.status === "Payment Done" && !formData.paymentSlip && !formData.existingPaymentSlipPath) {
        throw new Error("Payment slip is required for 'Payment Done' status");
      }
      if (userRole === 'manager' && formData.status !== "Approve" && formData.status !== "Reject") {
        throw new Error("Managers can only set status to 'Approve' or 'Reject'");
      }
      if (userRole === 'employee' && formData.status !== "Pending for Approval") {
        throw new Error("Employees cannot update payment status");
      }
      formDataToSend.append("status", formData.status);

      if (formData.document) {
        formDataToSend.append("document", formData.document);
      } else {
        formDataToSend.append("existingDocumentPath", formData.existingDocumentPath);
      }
      if (formData.paymentSlip) {
        formDataToSend.append("paymentSlip", formData.paymentSlip);
      } else {
        formDataToSend.append("existingPaymentSlipPath", formData.existingPaymentSlipPath);
      }

      const response = await axios.put(`${UPDATE_ENDPOINT}/${selectedExpense.id}`, formDataToSend, {
        headers: {
          "Content-Type": "multipart/form-data",
          "User-Email": userEmail,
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

  const getCreatedByName = (createdByEmail) => {
    const employee = employees.find(emp => emp.email === createdByEmail);
    return employee ? employee.name : 'N/A';
  };

  return (
    <div className="expense-container">
      <button className="raise-request-btn" onClick={() => navigate("/Raiserequest")}>
        Raise Request
      </button>

      {error && <p className="error-message">{error}</p>}

      <div className="table-container">
        <table className="expense-table">
          <thead>
            <tr>
              <th>Types</th>
              <th>Purpose / Project ID</th>
              <th>Amount</th>
              <th>GST</th>
              <th>Created By</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {expenses.length > 0 ? (
              expenses.map((expense, index) => (
                <tr key={`${expense.id}-${index}`}>
                  <td>{expense.type || "N/A"}</td>
                  <td>{expense.type === "Project" ? expense.projectId || "N/A" : expense.purpose || "N/A"}</td>
                  <td>₹{expense.amount || 0}</td>
                  <td>{expense.gst || "N/A"}</td>
                  <td>{getCreatedByName(expense.createdBy)}</td>
                  <td>{getStatusChip(expense.status)}</td>
                  <td>
                    <button
                      className="action-btn edit-btn"
                      onClick={() => handleEdit(expense)}
                    >
                      Edit
                    </button>
                    <button
                      className="action-btn delete-btn"
                      onClick={() => handleDelete(expense.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8">No payment requests found.</td>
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
                  disabled={userRole !== 'employee'}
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
                    disabled={userRole !== 'employee'}
                  />
                </div>
              ) : (
                <div className="form-group">
                  <label>Purpose:</label>
                  <input
                    type="text"
                    value={formData.purpose}
                    onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
                    disabled={userRole !== 'employee'}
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
                  disabled={userRole !== 'employee'}
                />
              </div>
              <div className="form-group">
                <label>GST:</label>
                <input
                  type="text"
                  value={formData.gst}
                  onChange={(e) => setFormData({ ...formData, gst: e.target.value })}
                  disabled={userRole !== 'employee'}
                />
              </div>
              <div className="form-group">
                <label>Account ID:</label>
                <input
                  type="number"
                  value={formData.account}
                  onChange={(e) => setFormData({ ...formData, account: e.target.value })}
                  disabled={userRole !== 'employee'}
                />
              </div>
              <div className="form-group">
                <label>Created By:</label>
                <select
                  value={formData.createdBy}
                  onChange={(e) => setFormData({ ...formData, createdBy: e.target.value })}
                  disabled
                >
                  <option value="">Select</option>
                  {Array.isArray(employees) ? (
                    employees.map((emp) => (
                      <option key={emp.id} value={emp.email}>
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
                  disabled={userRole === 'employee'}
                >
                  {userRole === 'manager' ? (
                    <>
                      <option value="Approve">Approve</option>
                      <option value="Reject">Reject</option>
                    </>
                  ) : userRole === 'accountant' ? (
                    <>
                      <option value="Pending for Approval">Pending for Approval</option>
                      <option value="Approve">Approve</option>
                      <option value="Reject">Reject</option>
                      <option value="Payment Done">Payment Done</option>
                    </>
                  ) : (
                    <option value="Pending for Approval">Pending for Approval</option>
                  )}
                </select>
              </div>
              <div className="form-group">
                <label>Document (optional):</label>
                <input
                  type="file"
                  accept=".jpeg,.jpg,.png,.pdf"
                  onChange={(e) => setFormData({ ...formData, document: e.target.files[0] })}
                  disabled={userRole !== 'employee'}
                />
                {formData.existingDocumentPath && !formData.document && (
                  <p>Current file: {formData.existingDocumentPath.split('/').pop()}</p>
                )}
              </div>
              {userRole === 'accountant' && (
                <div className="form-group">
                  <label>Payment Slip (required for Payment Done):</label>
                  <input
                    type="file"
                    accept=".jpeg,.jpg,.png,.pdf"
                    onChange={(e) => setFormData({ ...formData, paymentSlip: e.target.files[0] })}
                  />
                  {formData.existingPaymentSlipPath && !formData.paymentSlip && (
                    <p>Current file: {formData.existingPaymentSlipPath.split('/').pop()}</p>
                  )}
                </div>
              )}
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