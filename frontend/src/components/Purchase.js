import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import "../css/Quotation.css";
import logo from "../assets/logo.png";

export default function Purchase() {
  const [vendors, setVendors] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [filteredVendors, setFilteredVendors] = useState([]);
  const [editData, setEditData] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const [searchName, setSearchName] = useState("");
  const [searchQuotationNo, setSearchQuotationNo] = useState("");
  const navigate = useNavigate();

  const loggedInEmail = localStorage.getItem("userEmail") || "";

  useEffect(() => {
    const fetchData = async () => {
      await fetchVendors();
      await fetchEmployees();
    };
    fetchData();
  }, []);

  const fetchVendors = async () => {
    try {
      const response = await axios.get("      http://localhost:8005/vendor/getAll");
      const vendorData = response.data.data || [];
      const mappedVendors = vendorData.map(vendor => ({
        id: vendor.id,
        QuotationNo: vendor.VendorCode || `V${vendor.id}`, // Use VendorCode or generate a placeholder
        CustomerName: vendor.VendorName,
        WorkLocation: vendor.VendorAddress,
        ContactNo: vendor.PocContact,
        EmailId: "", // Default empty if not available
        QuotationDate: vendor.CreatedDate || new Date().toISOString().split('T')[0],
        CreatedBy: vendor.CreatedBy,
        Terms: "", // Default empty
      }));

      let filteredData;
      if (loggedInEmail === "manoj@pragyavani.com") {
        filteredData = mappedVendors;
      } else {
        filteredData = mappedVendors.filter(
          (vendor) => vendor.CreatedBy === loggedInEmail
        );
      }

      setVendors(filteredData);
      setFilteredVendors(filteredData);
    } catch (error) {
      console.error("Error fetching vendors:", error);
      setVendors([]);
      setFilteredVendors([]);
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

  const handleSearch = () => {
    const filtered = vendors.filter((vendor) => {
      const nameMatch = vendor.CustomerName.toLowerCase().includes(searchName.toLowerCase());
      const qNoMatch = vendor.QuotationNo.toLowerCase().includes(searchQuotationNo.toLowerCase());
      return (searchName ? nameMatch : true) && (searchQuotationNo ? qNoMatch : true);
    });
    setFilteredVendors(filtered);
  };

  const handleAddNew = () => navigate("/purchaseform");

  const editVendor = (vendor) => {
    setEditData(vendor);
  };

  const toggleDetails = (id) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditData((prev) => ({ ...prev, [name]: value }));
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    const payload = {
      id: editData.id,
      QuotationNo: editData.QuotationNo,
      CustomerName: editData.CustomerName,
      WorkLocation: editData.WorkLocation,
      ContactNo: editData.ContactNo,
      EmailId: editData.EmailId,
      QuotationDate: editData.QuotationDate.split("/").reverse().join("-"),
      Terms: editData.Terms,
      CreatedBy: editData.CreatedBy,
    };
    console.log("Payload sent to server:", JSON.stringify(payload, null, 2));
    try {
      const response = await axios.post("      http://localhost:8005/vendor/updateVendor", payload, {
        headers: { "Content-Type": "application/json" },
      });
      alert(response.data.message);
      fetchVendors();
      setEditData(null);
    } catch (error) {
      console.error("Update error:", error.response || error);
      alert("Failed to update vendor: " + (error.response?.data?.message || error.message));
    }
  };

  const deleteVendor = async (id) => {
    if (!window.confirm("Are you sure you want to delete this vendor?")) return;
    try {
      const response = await axios.post("      http://localhost:8005/vendor/deleteVendor", { id }, {
        headers: { "Content-Type": "application/json" },
      });
      alert(response.data.message);
      fetchVendors();
    } catch (error) {
      alert("Failed to delete vendor: " + (error.response?.data?.message || error.message));
    }
  };

  const numberToWords = (num) => {
    const units = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
    const tens = ["", "Ten", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
    const thousands = ["", "Thousand", "Lakh"];

    let amount = Math.round(num);
    let words = "Indian Rupees ";

    if (amount >= 100000) {
      const lakhs = Math.floor(amount / 100000);
      words += `${units[lakhs]} Lakh `;
      amount %= 100000;
    }
    if (amount >= 1000) {
      const thousandsNum = Math.floor(amount / 1000);
      words += `${tens[Math.floor(thousandsNum / 10)]} ${units[thousandsNum % 10]} Thousand `;
      amount %= 1000;
    }
    if (amount >= 100) {
      const hundreds = Math.floor(amount / 100);
      words += `${units[hundreds]} Hundred `;
      amount %= 100;
    }
    if (amount > 0) {
      if (amount >= 20) {
        words += `${tens[Math.floor(amount / 10)]} ${units[amount % 10]}`;
      } else {
        words += units[amount];
      }
    }
    return words.trim() + " Only";
  };

  const calculateGrandTotal = (vendor, data) => {
    return data.reduce((sum, row) => sum + parseFloat(row[5]), 0); // Simplified for default format
  };

  const downloadVendor = (vendor) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();

    doc.setFontSize(14);
    doc.setFont("helvetica", "normal");
    doc.text("Vendor Details", pageWidth / 2, 20, { align: "center" });

    doc.addImage(logo, "PNG", 10, 30, 50, 20);

    doc.setFontSize(12);
    doc.text("PRAGYAVANI SOLUTIONS LLP", 10, 60);
    doc.setFontSize(10);
    doc.text("FIRST FLOOR, H-BLOCKANORA KALA, NEAR GOEL", 10, 65);
    doc.text("POWER, FAIZABAD ROAD", 10, 70);
    doc.text("LUCKNOW Uttar Pradesh 226010", 10, 75);
    doc.text("India", 10, 80);
    doc.text("GSTIN 09ABBFP5267E1Z5", 10, 85);
    doc.text("manoj@pragyavani.com", 10, 90);
    doc.text("www.pragyavani.com", 10, 95);

    doc.setFontSize(12);
    doc.text(`To: ${vendor.CustomerName}`, 10, 110);
    doc.setFontSize(10);
    doc.text(`Contact: ${vendor.ContactNo || "N/A"}`, 10, 115);
    doc.text(`Email: ${vendor.EmailId || "N/A"}`, 10, 120);
    doc.text(`Work Location: ${vendor.WorkLocation || "N/A"}`, 10, 125);
    doc.text(`PO No: ${vendor.QuotationNo || "N/A"}`, 150, 110);
    doc.text(`PO Date: ${vendor.QuotationDate || "N/A"}`, 150, 115);

    const headers = ["S.No", "Description", "Qty", "Unit", "Price", "Total"]; // Default format
    const data = [
      [1, "N/A", 0, "N/A", 0, 0], // Placeholder data since no items
    ];

    autoTable(doc, {
      startY: 140,
      head: [headers],
      body: data,
      styles: { fontSize: 8, font: "helvetica", fontStyle: "normal" },
      headStyles: { fillColor: [217, 119, 6], textColor: [107, 76, 28], fontStyle: "normal" },
      alternateRowStyles: { fillColor: [240, 240, 240] },
    });

    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(`Grand Total: 0.00`, 150, finalY); // Default to 0 since no items

    doc.setFont("helvetica", "normal");
    doc.text(`Total In Words: ${numberToWords(0)}`, 10, finalY + 10);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Terms:", 10, finalY + 20);
    doc.setFontSize(8);
    const termsLines = doc.splitTextToSize(vendor.Terms || "N/A", 180);
    doc.text(termsLines, 10, finalY + 25);

    doc.save(`Vendor_${vendor.QuotationNo || vendor.id}.pdf`);
  };

  const downloadVendorExcel = (vendor) => {
    const wb = XLSX.utils.book_new();

    const companyDetails = [
      ["Vendor"],
      ["PRAGYAVANI SOLUTIONS LLP"],
      ["FIRST FLOOR, H-BLOCKANORA KALA, NEAR GOEL"],
      ["POWER, FAIZABAD ROAD"],
      ["LUCKNOW Uttar Pradesh 226010"],
      ["India"],
      ["GSTIN 09ABBFP5267E1Z5"],
      ["manoj@pragyavani.com"],
      ["www.pragyavani.com"],
      [],
    ];

    const customerDetails = [
      ["To:", vendor.CustomerName || "N/A"],
      ["Contact:", vendor.ContactNo || "N/A"],
      ["Email:", vendor.EmailId || "N/A"],
      ["Work Location:", vendor.WorkLocation || "N/A"],
      ["PO No:", vendor.QuotationNo || "N/A"],
      ["PO Date:", vendor.QuotationDate || "N/A"],
      [],
    ];

    const headers = ["S.No", "Description", "Qty", "Unit", "Price", "Total"]; // Default format
    const data = [
      [1, "N/A", 0, "N/A", 0, 0], // Placeholder data since no items
    ];

    const itemsTable = [
      ["Items"],
      headers,
      ...data,
      [],
    ];

    const summaryData = [
      ["Summary"],
      ["Grand Total", "0.00"],
      ["Total In Words", numberToWords(0)],
      ["Terms", vendor.Terms || "N/A"],
      [],
    ];

    const sheetData = [
      ...companyDetails,
      ...customerDetails,
      ...itemsTable,
      ...summaryData,
    ];

    const sheet = XLSX.utils.aoa_to_sheet(sheetData);
    XLSX.utils.book_append_sheet(wb, sheet, "Vendor");

    XLSX.writeFile(wb, `Vendor_${vendor.QuotationNo || vendor.id}.xlsx`);
  };

  const getCreatedByName = (createdByEmail) => {
    const employee = employees.find(emp => emp.email === createdByEmail);
    return employee ? employee.name : 'N/A';
  };

  return (
    <div className="quotation-container">
      <div className="search-container">
        <input
          type="text"
          className="search-input"
          placeholder="Search by Vendor Name"
          value={searchName}
          onChange={(e) => setSearchName(e.target.value)}
        />
        <input
          type="text"
          className="search-input"
          placeholder="Search by PO Number"
          value={searchQuotationNo}
          onChange={(e) => setSearchQuotationNo(e.target.value)}
        />
        <button className="add-btn" onClick={handleSearch}>Search</button>
      </div>
      <button className="add-btn" onClick={handleAddNew}>Add</button>
      {editData && (
        <div className="modal">
          <div className="modal-content">
            <h3>Edit Vendor</h3>
            <form onSubmit={handleUpdate} className="edit-form">
              <label>PO No:</label>
              <input name="QuotationNo" value={editData.QuotationNo || ""} onChange={handleEditChange} required />
              <label>PO Date:</label>
              <input name="QuotationDate" value={editData.QuotationDate || ""} onChange={handleEditChange} required />
              <label>Vendor Name:</label>
              <input name="CustomerName" value={editData.CustomerName || ""} onChange={handleEditChange} required />
              <label>Contact No:</label>
              <input name="ContactNo" value={editData.ContactNo || ""} onChange={handleEditChange} required />
              <label>Email:</label>
              <input name="EmailId" value={editData.EmailId || ""} onChange={handleEditChange} />
              <label>Work Location:</label>
              <input name="WorkLocation" value={editData.WorkLocation || ""} onChange={handleEditChange} required />
              <label>Terms:</label>
              <textarea name="Terms" value={editData.Terms || ""} onChange={handleEditChange} />

              <div className="button-container">
                <button type="submit" className="add-btn">Update</button>
                <button type="button" className="back-btn" onClick={() => setEditData(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="table-wrapper">
        <table className="quotation-table">
          <thead>
            <tr>
              <th>PO No.</th>
              <th>Vendor Name</th>
              <th>Vendor Address</th>
              <th>PO Date</th>
              <th>Created By</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredVendors.length > 0 ? (
              filteredVendors.map((vendor) => (
                <React.Fragment key={vendor.id}>
                  <tr>
                    <td>{vendor.QuotationNo || "N/A"}</td>
                    <td>{vendor.CustomerName || "N/A"}</td>
                    <td>{vendor.WorkLocation || "N/A"}</td>
                    <td>{vendor.QuotationDate || "N/A"}</td>
                    <td>{getCreatedByName(vendor.CreatedBy) || "N/A"}</td>
                    <td className="action-buttons">
                      <button className="edit-btn" onClick={() => editVendor(vendor)}>
                        <i className="fas fa-edit"></i>
                      </button>
                      <button className="delete-btn" onClick={() => deleteVendor(vendor.id)}>
                        <i className="fas fa-trash"></i>
                      </button>
                      <button className="more-btn" onClick={() => downloadVendor(vendor)}>
                        <i className="fas fa-download"></i>
                      </button>
                      <button className="more-btn" onClick={() => downloadVendorExcel(vendor)}>
                        <i style={{ fontSize: "24px" }} className="fa"></i>
                      </button>
                      <button className="more-btn" onClick={() => toggleDetails(vendor.id)}>
                        <i className={expandedRow === vendor.id ? "fas fa-minus" : "fas fa-plus"}></i>
                      </button>
                    </td>
                  </tr>
                  {expandedRow === vendor.id && (
                    <tr className="details-row">
                      <td colSpan="6">
                        <div className="details-content">
                          <h4>Details</h4>
                          <p><strong>PO No:</strong> {vendor.QuotationNo || "N/A"}</p>
                          <p><strong>Contact No:</strong> {vendor.ContactNo || "N/A"}</p>
                          <p><strong>Email:</strong> {vendor.EmailId || "N/A"}</p>
                          <h5>Terms:</h5>
                          <p>{vendor.Terms || "N/A"}</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            ) : (
              <tr>
                <td colSpan="6">No vendors available</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}