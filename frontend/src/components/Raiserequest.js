import React, { useState, useEffect } from "react";
import "../css/raiserequest.css";
import axios from "axios";

const API_URL = "      http://localhost:8005";

const Raiserequest = () => {
  const [type, setType] = useState("");
  const [purpose, setPurpose] = useState("");
  const [projectId, setProjectId] = useState("");
  const [amount, setAmount] = useState("");
  const [gst, setGst] = useState("");
  const [account, setAccount] = useState("");
  const [createdBy] = useState(localStorage.getItem("userEmail") || "");
  const [document, setDocument] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    axios
      .get(`${API_URL}/Vendor/GetVendor`, {
        headers: {
          "User-Email": createdBy,
        },
      })
      .then((res) => {
        const vendorData = res.data.Data || [];
        console.log("Vendors fetched:", vendorData);
        setAccounts(Array.isArray(vendorData) ? vendorData : []);
      })
      .catch((err) => {
        console.error("Error fetching vendors:", err);
        setError("Failed to fetch vendors.");
        setAccounts([]);
      });

    axios
      .get(`${API_URL}/project/getAll`, {
        headers: {
          "User-Email": createdBy,
        },
      })
      .then((res) => {
        const projectData = res.data.data || [];
        setProjects(Array.isArray(projectData) ? projectData : []);
      })
      .catch((err) => {
        console.error("Error fetching projects:", err);
        setError("Failed to fetch projects.");
        setProjects([]);
      });
  }, []);

  const getVendorName = (acc) => {
    const vendorName = acc.VendorName || acc.vendorName || acc.name || acc.accountName || acc.companyName || "Unnamed Vendor";
    const vendorCode = acc.VendorCode || "N/A";
    return `${vendorCode} - ${vendorName}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !type ||
      !amount ||
      !gst ||
      !document ||
      !account ||
      !createdBy ||
      (type === "Miscellaneous" && !purpose) ||
      (type === "Project" && !projectId)
    ) {
      setError("All fields are required.");
      return;
    }

    const formData = new FormData();
    formData.append("type", type);
    formData.append("purpose", type === "Miscellaneous" ? purpose : "");
    formData.append("projectId", type === "Project" ? projectId : "");
    formData.append("amount", Number(amount));
    formData.append("gst", gst);
    formData.append("account", parseInt(account));
    formData.append("createdBy", createdBy);
    formData.append("document", document);
    formData.append("status", "Pending for Approval"); // Hardcoded to prevent user selection

    try {
      const response = await axios.post(
        `${API_URL}/payment/raise-request`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
            "User-Email": createdBy,
          },
        }
      );

      if (response.status === 201) {
        setSuccess(`Request successfully raised! Request ID: ${response.data.requestId}.`);
        setError(null);
        setType("");
        setPurpose("");
        setProjectId("");
        setAmount("");
        setGst("");
        setAccount("");
        setDocument(null);
        console.log("Payment request submitted successfully:", response.data);
      } else {
        throw new Error(`Unexpected status code: ${response.status}`);
      }
    } catch (err) {
      console.error("Error raising request:", err);
      setError("Failed to raise request: " + (err.response?.data?.message || err.message));
      setSuccess(null);
    }
  };

  return (
    <div className="raise-request-container">
      <h2 className="raise-request-title">Raise Payment Request</h2>
      {error && <p className="error-message">{error}</p>}
      {success && <p className="success-message">{success}</p>}

      <form onSubmit={handleSubmit} className="raise-request-form">
        <div className="form-group">
          <label>Type of Payment</label>
          <select value={type} onChange={(e) => setType(e.target.value)} required>
            <option value="">Select</option>
            <option value="Miscellaneous">Miscellaneous</option>
            <option value="Project">Project</option>
          </select>
        </div>

        {type === "Miscellaneous" && (
          <div className="form-group">
            <label>Purpose</label>
            <input
              type="text"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              required
            />
          </div>
        )}

        {type === "Project" && (
          <div className="form-group">
            <label>Project ID</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              required
            >
              <option value="">Select</option>
              {projects.map((proj) => (
                <option key={proj.projectID} value={proj.projectID}>
                  {proj.projectID}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="form-group">
          <label>Amount</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            step="0.01"
          />
        </div>

        <div className="form-group">
          <label>GST</label>
          <select value={gst} onChange={(e) => setGst(e.target.value)} required>
            <option value="">Select</option>
            <option value="With GST">With GST</option>
            <option value="Without GST">Without GST</option>
          </select>
        </div>

        <div className="form-group">
          <label>Service Vendor</label>
          <select
            className="custom-dropdown"
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            required
          >
            <option value="">Select</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {getVendorName(acc)}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Upload Document</label>
          <input
            type="file"
            accept="image/*, .pdf"
            onChange={(e) => setDocument(e.target.files[0])}
            required
          />
        </div>

        <input type="hidden" name="createdBy" value={createdBy} />

        <button type="submit" className="submit-button">
          Submit Request
        </button>
      </form>
    </div>
  );
};

export default Raiserequest;