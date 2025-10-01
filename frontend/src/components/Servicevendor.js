import React, { useState, useEffect } from "react";
import "../css/Servicevendor.css";
import { useNavigate } from "react-router-dom";
import axios from "axios";

export default function Servicevendor() {
  const [vendors, setVendors] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [editData, setEditData] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const fetchData = async () => {
      await fetchVendors();
      await fetchEmployees();
    };
    fetchData();
  }, []);

  const fetchVendors = async () => {
    try {
      const response = await axios.get(
        "      http://localhost:8005/Vendor/GetVendor",
        { headers: { "Content-Type": "application/json" } }
      );
      console.log("Fetched Vendors:", response.data);
      if (response.data.Success) {
        const uniqueVendors = [];
        const seenVendorCodes = new Set();

        (response.data.Data || []).forEach((vendor) => {
          if (!seenVendorCodes.has(vendor.VendorCode)) {
            seenVendorCodes.add(vendor.VendorCode);
            uniqueVendors.push(vendor);
          }
        });

        setVendors(uniqueVendors);
      } else {
        throw new Error(response.data.Message || "Failed to fetch vendors");
      }
    } catch (error) {
      console.error("Fetch Error:", error.response?.data || error.message);
      alert("Failed to fetch vendors: " + (error.response?.data?.Message || error.message));
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await axios.get("      http://localhost:8005/employee/getAll");
      console.log("Fetch Employees Response:", response.data);
      setEmployees(response.data.data || []);
    } catch (error) {
      console.error("Fetch Employees Error:", error);
      if (error.response) {
        console.error("Status:", error.response.status);
        console.error("Response Data:", error.response.data);
      }
      alert(`Failed to fetch employees: ${error.response?.data?.message || error.message}`);
    }
  };

  const backToHome = () => navigate("/dash");

  const addVendor = () => navigate("/vendorform");

  const editVendor = (vendor) => setEditData(vendor);

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(
        "      http://localhost:8005/Vendor/UpdateVendor",
        editData,
        { headers: { "Content-Type": "application/json" } }
      );
      if (response.data.Success) {
        alert("Vendor updated successfully!");
        setVendors(vendors.map((v) => (v.VendorCode === editData.VendorCode ? editData : v)));
        setEditData(null);
      } else {
        throw new Error(response.data.Message || "Failed to update vendor");
      }
    } catch (error) {
      console.error("Update Error:", error.response?.data || error.message);
      alert("Failed to update vendor: " + (error.response?.data?.Message || error.message));
    }
  };

  const deleteVendor = async (vendorCode) => {
    if (!window.confirm("Are you sure you want to delete this vendor?")) return;

    try {
      const response = await axios.post(
        "      http://localhost:8005/Vendor/DeleteVendor",
        { VendorCode: vendorCode },
        { headers: { "Content-Type": "application/json" } }
      );
      if (response.data.Success) {
        alert("Vendor deleted successfully!");
        setVendors(vendors.filter((vendor) => vendor.VendorCode !== vendorCode));
      } else {
        throw new Error(response.data.Message || "Failed to delete vendor");
      }
    } catch (error) {
      console.error("Delete Error:", error.response?.data || error.message);
      alert("Failed to delete vendor: " + (error.response?.data?.Message || error.message));
    }
  };

  const toggleDetails = (vendorCode) => {
    setExpandedRow(expandedRow === vendorCode ? null : vendorCode);
  };

  const getCreatedByName = (createdByEmail) => {
    const employee = employees.find(emp => emp.email === createdByEmail);
    return employee ? employee.name : 'N/A';
  };

  const downloadCSV = async () => {
    try {
      const response = await axios.get(
        "      http://localhost:8005/Vendor/GetVendor",
        { headers: { "Content-Type": "application/json" } }
      );
      if (response.data.Success) {
        const csvHeaders = [
          "id", "VendorCode", "VendorName", "VendorAddress", "PinCode", 
          "PocName", "PocContact", "GstNumber", "ServiceType", 
          "AccountNo", "IfscCode", "AccountHolderName", "BankName", 
          "CreatedBy", "CreatedDate"
        ];

        const csvRows = [csvHeaders.join(",")];
        (response.data.Data || []).forEach(vendor => {
          const row = csvHeaders.map(header => {
            const value = vendor[header] || "N/A";
            return `"${String(value).replace(/"/g, '""')}"`;
          }).join(",");
          csvRows.push(row);
        });

        const csvContent = csvRows.join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", "vendors.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } else {
        throw new Error(response.data.Message || "Failed to fetch vendors for CSV");
      }
    } catch (error) {
      console.error("CSV Download Error:", error.response?.data || error.message);
      alert("Failed to download CSV: " + (error.response?.data?.Message || error.message));
    }
  };

  const filteredVendors = vendors.filter(vendor =>
    vendor.VendorName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
      {editData && (
        <div className="edit-form">
          <h3>Edit Vendor</h3>
          <form onSubmit={handleUpdate}>
            <label>Vendor Name:</label>
            <input
              type="text"
              value={editData.VendorName || ""}
              onChange={(e) => setEditData({ ...editData, VendorName: e.target.value })}
              required
            />
            <label>Vendor Address:</label>
            <input
              type="text"
              value={editData.VendorAddress || ""}
              onChange={(e) => setEditData({ ...editData, VendorAddress: e.target.value })}
              required
            />
            <label>Pin Code:</label>
            <input
              type="text"
              value={editData.PinCode || ""}
              onChange={(e) => setEditData({ ...editData, PinCode: e.target.value })}
            />
            <label>POC Name:</label>
            <input
              type="text"
              value={editData.PocName || ""}
              onChange={(e) => setEditData({ ...editData, PocName: e.target.value })}
            />
            <label>POC Contact:</label>
            <input
              type="text"
              value={editData.PocContact || ""}
              onChange={(e) => setEditData({ ...editData, PocContact: e.target.value })}
            />
            <label>GST Number:</label>
            <input
              type="text"
              value={editData.GstNumber || ""}
              onChange={(e) => setEditData({ ...editData, GstNumber: e.target.value })}
            />
            <label>Service Type:</label>
            <input
              type="text"
              value={editData.ServiceType || ""}
              onChange={(e) => setEditData({ ...editData, ServiceType: e.target.value })}
            />
            <label>Account Number:</label>
            <input
              type="text"
              value={editData.AccountNo || ""}
              onChange={(e) => setEditData({ ...editData, AccountNo: e.target.value })}
            />
            <label>IFSC Code:</label>
            <input
              type="text"
              value={editData.IfscCode || ""}
              onChange={(e) => setEditData({ ...editData, IfscCode: e.target.value })}
            />
            <label>Account Holder Name:</label>
            <input
              type="text"
              value={editData.AccountHolderName || ""}
              onChange={(e) => setEditData({ ...editData, AccountHolderName: e.target.value })}
            />
            <label>Bank Name:</label>
            <input
              type="text"
              value={editData.BankName || ""}
              onChange={(e) => setEditData({ ...editData, BankName: e.target.value })}
            />
            <div className="form-buttons">
              <button type="submit">Update</button>
              <button type="button" onClick={() => setEditData(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div className="vendor-container">
        <div className="search-container">
          <input
            type="text"
            placeholder="Search by Vendor Name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
        <button onClick={addVendor} className="add-btn">Add</button>
        {filteredVendors.length === 0 && <p>No vendors to display</p>}
        <table className="vendor-table">
          <thead>
            <tr>
              <th>S/N</th>
              <th>Vendor Code</th>
              <th>Vendor Name</th>
              <th>Vendor Address</th>
              <th>Created By</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredVendors.map((vendor, index) => (
              <React.Fragment key={vendor.VendorCode || index}>
                <tr>
                  <td>{index + 1}</td>
                  <td>{vendor.VendorCode || "N/A"}</td>
                  <td>{vendor.VendorName || "N/A"}</td>
                  <td>{vendor.VendorAddress || "N/A"}</td>
                  <td>{getCreatedByName(vendor.CreatedBy) || "N/A"}</td>
                  <td className="action-buttons">
                    <button className="edit-btn" onClick={() => editVendor(vendor)}>
                      <i className="fas fa-edit"></i>
                    </button>
                    <button className="delete-btn" onClick={() => deleteVendor(vendor.VendorCode)}>
                      <i className="fas fa-trash"></i>
                    </button>
                    <button className="details-btn" onClick={() => toggleDetails(vendor.VendorCode)}>
                      <i className={expandedRow === vendor.VendorCode ? "fas fa-minus" : "fas fa-plus"}></i>
                    </button>
                    <button className="download-btn" onClick={downloadCSV}>
                      <i style={{ fontSize: "24px" }} className="fas"></i>
                    </button>
                  </td>
                </tr>
                {expandedRow === vendor.VendorCode && (
                  <tr className="details-row">
                    <td colSpan="7">
                      <div className="details-content">
                        <p><strong>Vendor Code:</strong> {vendor.VendorCode || "N/A"}</p>
                        <p><strong>Vendor Name:</strong> {vendor.VendorName || "N/A"}</p>
                        <p><strong>Vendor Address:</strong> {vendor.VendorAddress || "N/A"}</p>
                        <p><strong>POC Name:</strong> {vendor.PocName || "N/A"}</p>
                        <p><strong>POC Contact:</strong> {vendor.PocContact || "N/A"}</p>
                        <p><strong>GST Number:</strong> {vendor.GstNumber || "N/A"}</p>
                        <p><strong>Service Type:</strong> {vendor.ServiceType || "N/A"}</p>
                        <p><strong>Account Number:</strong> {vendor.AccountNo || "N/A"}</p>
                        <p><strong>IFSC Code:</strong> {vendor.IfscCode || "N/A"}</p>
                        <p><strong>Account Holder Name:</strong> {vendor.AccountHolderName || "N/A"}</p>
                        <p><strong>Bank Name:</strong> {vendor.BankName || "N/A"}</p>
                        <p><strong>Created By:</strong> {vendor.CreatedBy || "N/A"}</p>
                        <p><strong>Created By Name:</strong> {getCreatedByName(vendor.CreatedBy) || "N/A"}</p>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}