import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import "../css/Invoice.css";
import logo from "../assets/logo.png";
import signature from "../assets/signature.jpeg";
import backgroundImage from "../assets/background_image.png";

export default function InvoiceList() {
  const [invoices, setInvoices] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [filteredInvoices, setFilteredInvoices] = useState([]);
  const [editData, setEditData] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const [searchName, setSearchName] = useState("");
  const [searchInvoiceNo, setSearchInvoiceNo] = useState("");
  const navigate = useNavigate();

  const loggedInEmail = localStorage.getItem("userEmail") || "";

  useEffect(() => {
    const fetchData = async () => {
      await fetchInvoices();
      await fetchEmployees();
    };
    fetchData();
  }, []);

  const fetchInvoices = async () => {
    try {
      setInvoices([]);
      setFilteredInvoices([]);
      const response = await axios.get("http://localhost:8005/invoice/getAll");
      console.log("Fetch Invoices Response:", response.data);
      if (!response.data.Success) {
        throw new Error(response.data.Message || "Failed to fetch invoices");
      }
      let invoiceData = response.data.Data || response.data.data || [];
      if (!Array.isArray(invoiceData)) {
        throw new Error("Unexpected invoices response format: Data is not an array");
      }
      // Normalize invoice data to ensure consistent fields
      const normalizedInvoices = invoiceData.map((invoice) => ({
        ...invoice,
        id: invoice.id || invoice._id || "",
        invoiceNo: invoice.invoiceNo || "N/A",
        customer: invoice.customer || "N/A",
        shippingAddress: invoice.shippingAddress || "N/A",
        invoiceDate: invoice.invoiceDate || "N/A",
        CreatedBy: invoice.CreatedBy || "N/A",
        email: invoice.email || "N/A",
        contact: invoice.contact || "N/A",
        materialDetails: invoice.materialDetails || "N/A",
        invoiceFormat: invoice.invoiceFormat || "N/A",
        items: Array.isArray(invoice.items) ? invoice.items.map(item => ({
          ...item,
          description: item.description || "N/A",
          qty: item.qty || 0,
          unit: item.unit || "",
          price: item.price || 0,
          hsnSac: item.hsnSac || "997331",
          cgstPercent: item.cgstPercent || 9,
          cgstAmount: item.cgstAmount || 0,
          sgstPercent: item.sgstPercent || 9,
          sgstAmount: item.sgstAmount || 0,
          total: item.total || 0,
        })) : [{
          description: "N/A",
          qty: 0,
          unit: "",
          price: 0,
          hsnSac: "997331",
          cgstPercent: 9,
          cgstAmount: 0,
          sgstPercent: 9,
          sgstAmount: 0,
          total: 0,
        }],
      }));
      console.log("Normalized Invoices:", normalizedInvoices);

      let filteredData;
      if (loggedInEmail === "manoj@pragyacode.com") {
        filteredData = normalizedInvoices;
      } else {
        filteredData = normalizedInvoices.filter(
          (invoice) => invoice.CreatedBy === loggedInEmail
        );
      }

      setInvoices(filteredData);
      setFilteredInvoices(filteredData);
    } catch (error) {
      console.error("Error fetching invoices:", error);
      setInvoices([]);
      setFilteredInvoices([]);
      // Set mock invoices to prevent empty table
      const mockInvoices = [
        {
          id: "1",
          invoiceNo: "INV0001",
          customer: "Mock Customer",
          shippingAddress: "123 Mock St, City",
          invoiceDate: "01/01/2025",
          CreatedBy: loggedInEmail || "mock@pragyacode.com",
          email: "mock@pragyacode.com",
          contact: "9876543210",
          materialDetails: "Mock material details",
          invoiceFormat: "Standard",
          items: [{
            description: "Mock Item",
            qty: 1,
            unit: "Nos.",
            price: 1000,
            hsnSac: "997331",
            cgstPercent: 9,
            cgstAmount: 90,
            sgstPercent: 9,
            sgstAmount: 90,
            total: 1000,
          }],
        },
      ];
      setInvoices(mockInvoices);
      setFilteredInvoices(mockInvoices);
      alert(`Failed to fetch invoices: ${error.message}. Displaying mock data.`);
    }
  };

  const fetchEmployees = async () => {
    try {
      setEmployees([]);
      const response = await axios.get("http://localhost:8005/employee/getAll");
      console.log("Fetch Employees Response:", response.data);
      setEmployees(response.data.data || []);
    } catch (error) {
      console.error("Fetch Employees Error:", error);
      alert(`Failed to fetch employees: ${error.response?.data?.message || error.message}`);
    }
  };

  const handleSearch = () => {
    const filtered = invoices.filter((invoice) => {
      const nameMatch = invoice.customer.toLowerCase().includes(searchName.toLowerCase());
      const invoiceNoMatch = invoice.invoiceNo.toLowerCase().includes(searchInvoiceNo.toLowerCase());
      return (searchName ? nameMatch : true) && (searchInvoiceNo ? invoiceNoMatch : true);
    });
    setFilteredInvoices(filtered);
  };

  const handleAddNew = () => navigate("/Invoiceform");

  const editInvoice = (invoice) => {
    setEditData({
      ...invoice,
      items: invoice.items && invoice.items.length > 0 ? invoice.items : [{
        description: "",
        qty: 0,
        unit: "",
        price: 0,
        hsnSac: "997331",
        cgstPercent: 9,
        cgstAmount: 0,
        sgstPercent: 9,
        sgstAmount: 0,
        total: 0,
      }],
    });
  };

  const toggleDetails = (id) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditData((prev) => ({ ...prev, [name]: value }));
  };

  const handleItemChange = (index, field, value) => {
    setEditData((prev) => {
      const updatedItems = [...prev.items];
      updatedItems[index] = {
        ...updatedItems[index],
        [field]: field === "qty" || field === "price" || field === "cgstPercent" || field === "cgstAmount" || field === "sgstPercent" || field === "sgstAmount"
          ? value ? parseFloat(value) : 0
          : value,
      };
      return { ...prev, items: updatedItems };
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    const adjustedItems = editData.items.map(item => {
      const total = (item.price || 0) * (item.qty || 0);
      const cgstAmount = (total * (item.cgstPercent || 9)) / 100;
      const sgstAmount = (total * (item.sgstPercent || 9)) / 100;
      return {
        description: item.description,
        qty: item.qty,
        unit: item.unit,
        price: item.price,
        total: total,
        hsnSac: item.hsnSac || "997331",
        cgstPercent: item.cgstPercent || 9,
        cgstAmount: cgstAmount,
        sgstPercent: item.sgstPercent || 9,
        sgstAmount: sgstAmount,
      };
    });
    const payload = {
      id: editData.id,
      customer: editData.customer,
      invoiceNo: editData.invoiceNo,
      invoiceDate: editData.invoiceDate.split("/").reverse().join("-"),
      shippingAddress: editData.shippingAddress,
      email: editData.email,
      contact: editData.contact,
      materialDetails: editData.materialDetails,
      invoiceFormat: editData.invoiceFormat,
      items: adjustedItems,
    };
    try {
      const response = await axios.post("http://localhost:8005/invoice/updateInvoice", payload, {
        headers: { "Content-Type": "application/json" },
      });
      alert(response.data.message);
      fetchInvoices();
      setEditData(null);
    } catch (error) {
      console.error("Update error:", error.response || error);
      alert("Failed to update invoice: " + (error.response?.data?.message || error.message));
    }
  };

  const deleteInvoice = async (id) => {
    if (!window.confirm("Are you sure you want to delete this invoice?")) return;
    try {
      const response = await axios.post("http://localhost:8005/invoice/deleteInvoice", { id }, {
        headers: { "Content-Type": "application/json" },
      });
      alert(response.data.message);
      fetchInvoices();
    } catch (error) {
      alert("Failed to delete invoice: " + (error.response?.data?.message || error.message));
    }
  };

  const numberToWords = (num) => {
    const units = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
    const tens = ["", "Ten", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
    const thousands = ["", "Thousand", "Lakh"];

    let amount = Math.round(num);
    let words = "Indian Rupee ";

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

  const calculateGrandTotal = (items) => {
    const subTotal = items.reduce((sum, item) => sum + ((item.price || 0) * (item.qty || 0)), 0);
    const cgstTotal = items.reduce((sum, item) => sum + ((item.cgstAmount || 0)), 0);
    const sgstTotal = items.reduce((sum, item) => sum + ((item.sgstAmount || 0)), 0);
    return subTotal + cgstTotal + sgstTotal;
  };

  const downloadInvoice = (invoice) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 10;
    let y = 0;

    const companyDetails = [
      "PRAGYAVANI SOLUTIONS LLP",
      "FIRST FLOOR, H-BLOCKANORA KALA, NEAR GOEL TOWER",
      "FAIZABAD ROAD",
      "LUCKNOW Uttar Pradesh 226010",
      "India",
      "GSTIN 09ABBFP5267E1Z5",
      "manoj@pragyavani.com",
      "www.pragyavani.com",
    ];
    const headers = ["#", "Item & Description", "HSN/SAC", "Qty", "Rate", "CGST %", "CGST Amt", "SGST %", "SGST Amt", "Amount"];
    const data = invoice.items.map((item, index) => {
      const total = (item.price || 0) * (item.qty || 0);
      const cgstPercent = item.cgstPercent || 9;
      const sgstPercent = item.sgstPercent || 9;
      const cgstAmount = (total * cgstPercent) / 100;
      const sgstAmount = (total * sgstPercent) / 100;
      return [
        index + 1,
        item.description || "N/A",
        item.hsnSac || "997331",
        item.qty || 0,
        (item.price || 0).toFixed(2),
        cgstPercent.toFixed(2),
        cgstAmount.toFixed(2),
        sgstPercent.toFixed(2),
        sgstAmount.toFixed(2),
        total.toFixed(2),
      ];
    });
    const terms = invoice.terms || `1. GST 18% is excluded in all above prices.
2. Extra Work beyond the BOQ will be chargeable.
3. Accessories/Running Meter/On Actual will be as per actual, will be confirm by your POC/DC's.
4. Wireless microphone will not be communicate if concrete blockage is there.
5. 50% advance along with the PO rest 50% after work completion.
6. Response time:
   • On most urgent emergency calls.
   • 12 hours - On Urgent break down calls.
   • Regular maintenance calls - 24-48 hours response time.`;
    const signatureSpace = 40;

    fetch("/fonts/DejaVuSans.ttf")
      .then(response => response.arrayBuffer())
      .then(fontArrayBuffer => {
        const fontData = new Uint8Array(fontArrayBuffer);
        doc.addFileToVFS("DejaVuSans.ttf", fontData);
        doc.addFont("DejaVuSans.ttf", "DejaVuSans", "normal");
        doc.setFont("DejaVuSans");
      })
      .catch(error => {
        console.error("Failed to load font:", error);
        doc.setFont("helvetica");
      })
      .finally(() => {
        doc.setFontSize(10);

        try {
          doc.addImage(backgroundImage, "PNG", 0, y, pageWidth, 20);
          y += 20;
        } catch (error) {
          console.error("Failed to load background image:", error);
        }

        try {
          doc.addImage(logo, "PNG", margin, y, 40, 15);
          y += 15;
        } catch (error) {
          console.error("Failed to load logo image:", error);
        }

        doc.setFontSize(14);
        doc.setFont("", "bold");
        doc.text("Invoice", pageWidth / 2, y, { align: "center" });
        y += 15;

        doc.setFontSize(10);
        doc.setFont("", "bold");
        doc.text("PRAGYAVANI SOLUTIONS LLP", margin, y);
        doc.setFontSize(8);
        doc.setFont("", "normal");
        y += 5;
        companyDetails.forEach((line) => {
          doc.text(line, margin, y);
          y += 4;
        });
        const companyDetailsHeight = y;
        const companyDetailsWidth = Math.max(...companyDetails.map(line => doc.getTextWidth(line))) + margin;

        const rightX = margin + companyDetailsWidth + 38;
        let rightY = 55;
        doc.setFontSize(8);
        doc.setFont("", "normal");
        doc.text(`Invoice No: ${invoice.invoiceNo || "N/A"}`, rightX, rightY);
        rightY += 5;
        doc.text(`Invoice Date: ${invoice.invoiceDate || "N/A"}`, rightX, rightY);
        rightY += 5;
        const customerName = `Customer: ${invoice.customer || "N/A"}`;
        const customerNameLines = doc.splitTextToSize(customerName, pageWidth - rightX - margin);
        doc.text(customerNameLines, rightX, rightY);
        rightY += customerNameLines.length * 5;
        doc.text(`Shipping Address: ${invoice.shippingAddress || "N/A"}`, rightX, rightY);

        y = Math.max(companyDetailsHeight, rightY);
        y += 20;

        doc.setFontSize(8);
        doc.setFont("", "bold");
        doc.text("Bill To", margin, y);
        doc.text("Ship To", pageWidth / 2 + 10, y);
        doc.setFontSize(7);
        doc.setFont("", "normal");
        const billTo = doc.splitTextToSize(invoice.customer || "N/A", (pageWidth / 2) - margin - 20);
        const shipTo = doc.splitTextToSize(invoice.shippingAddress || invoice.customer || "N/A", (pageWidth / 2) - margin - 20);
        doc.text(billTo, margin, y + 4);
        doc.text(shipTo, pageWidth / 2 + 10, y + 4);
        y += Math.max(billTo.length, shipTo.length) * 4 + 10;

        autoTable(doc, {
          startY: y,
          head: [headers],
          body: data,
          styles: {
            fontSize: 7,
            font: "",
            fontStyle: "normal",
            cellPadding: 2,
            textColor: [0, 0, 0],
            overflow: "linebreak",
            cellWidth: "wrap",
            lineWidth: 0,
          },
          headStyles: {
            fillColor: [255, 255, 255],
            textColor: [0, 0, 0],
            fontStyle: "bold",
            lineWidth: 0,
          },
          bodyStyles: {
            fillColor: [255, 255, 255],
            lineWidth: 0,
          },
          alternateRowStyles: {
            fillColor: [245, 245, 245],
          },
          columnStyles: {
            0: { cellWidth: 10, halign: "center" },
            1: { cellWidth: 40, halign: "left" },
            2: { cellWidth: 15, halign: "center" },
            3: { cellWidth: 12, halign: "center" },
            4: { cellWidth: 15, halign: "right" },
            5: { cellWidth: 12, halign: "right" },
            6: { cellWidth: 12, halign: "right" },
            7: { cellWidth: 12, halign: "right" },
            8: { cellWidth: 12, halign: "right" },
            9: { cellWidth: 15, halign: "right" },
          },
          margin: { left: margin, right: margin },
        });
        y = doc.lastAutoTable.finalY + 10;

        const subTotal = data.reduce((sum, row) => sum + parseFloat(row[9]), 0);
        const cgstTotal = data.reduce((sum, row) => sum + parseFloat(row[6]), 0);
        const sgstTotal = data.reduce((sum, row) => sum + parseFloat(row[8]), 0);
        doc.setFont("Times-Roman");
        doc.setFontSize(8);
        doc.setFont("normal");
        doc.text(`Sub Total: ${subTotal.toFixed(2)}`, pageWidth - margin - 60, y);
        y += 4;
        doc.text(`CGST9 (9%): ${cgstTotal.toFixed(2)}`, pageWidth - margin - 60, y);
        y += 4;
        doc.text(`SGST9 (9%): ${sgstTotal.toFixed(2)}`, pageWidth - margin - 60, y);
        y += 4;
        doc.setFontSize(10);
        doc.text(`Total: ${calculateGrandTotal(invoice.items).toFixed(2)}`, pageWidth - margin - 60, y);
        y += 8;

        doc.setFontSize(8);
        doc.setFont("normal");
        const totalInWords = doc.splitTextToSize(`Total In Words: ${numberToWords(calculateGrandTotal(invoice.items))}`, pageWidth - (2 * margin) - 10);
        doc.text(totalInWords, margin, y);
        y += totalInWords.length * 4 + 10;

        doc.setFontSize(8);
        doc.setFont("", "bold");
        doc.text("Material Details", margin, y);
        doc.setFontSize(7);
        doc.setFont("", "normal");
        const materialDetailsLines = doc.splitTextToSize(invoice.materialDetails || "N/A", pageWidth - (2 * margin) - 10);
        doc.text(materialDetailsLines, margin, y + 4);
        y += materialDetailsLines.length * 4 + 10;

        doc.setFontSize(8);
        doc.setFont("", "bold");
        doc.text("Terms & Conditions", margin, y);
        doc.setFontSize(7);
        doc.setFont("", "normal");
        const termsLines = doc.splitTextToSize(terms, pageWidth - (2 * margin) - 10);
        doc.text(termsLines, margin, y + 4);
        y += termsLines.length * 4 + 10;

        if (y + signatureSpace > pageHeight - margin) {
          doc.addPage();
          y = margin;
        }

        doc.setFontSize(8);
        doc.setFont("", "normal");
        doc.text("Authorized Signature", pageWidth - margin - 60, y);
        y += 5;
        try {
          doc.addImage(signature, "JPEG", pageWidth - margin - 60, y, 60, 60);
        } catch (error) {
          console.error("Failed to load signature image:", error);
          doc.text("(Signature not available)", pageWidth - margin - 40, y);
        }
        y += 40;

        doc.save(`Invoice_${invoice.invoiceNo || invoice.id}.pdf`);
      });
  };

  const downloadInvoiceExcel = (invoice) => {
    const wb = XLSX.utils.book_new();

    const companyDetails = [
      ["Invoice"],
      ["PRAGYAVANI SOLUTIONS LLP"],
      ["FIRST FLOOR, H-BLOCKANORA KALA, NEAR GOEL TOWER"],
      ["FAIZABAD ROAD"],
      ["LUCKNOW Uttar Pradesh 226010"],
      ["India"],
      ["GSTIN 09ABBFP5267E1Z5"],
      ["manoj@pragyavani.com"],
      ["www.pragyavani.com"],
      [],
    ];

    const invoiceDetails = [
      ["Invoice No:", invoice.invoiceNo || "N/A"],
      ["Invoice Date:", invoice.invoiceDate || "N/A"],
      [],
    ];

    const customerDetails = [
      ["Bill To:", invoice.customer || "N/A"],
      ["Ship To:", invoice.shippingAddress || invoice.customer || "N/A"],
      ["Email:", invoice.email || "N/A"],
      ["Contact:", invoice.contact || "N/A"],
      [],
    ];

    const headers = ["#", "Item & Description", "HSN/SAC", "Qty", "Rate", "CGST %", "CGST Amt", "SGST %", "SGST Amt", "Amount"];
    const data = invoice.items.map((item, index) => {
      const total = (item.price || 0) * (item.qty || 0);
      const cgstPercent = item.cgstPercent || 9;
      const sgstPercent = item.sgstPercent || 9;
      const cgstAmount = (total * cgstPercent) / 100;
      const sgstAmount = (total * sgstPercent) / 100;
      return [
        index + 1,
        item.description || "N/A",
        item.hsnSac || "997331",
        item.qty || 0,
        (item.price || 0).toFixed(0),
        cgstPercent.toFixed(0),
        cgstAmount.toFixed(0),
        sgstPercent.toFixed(0),
        sgstAmount.toFixed(0),
        total.toFixed(0),
      ];
    });

    const itemsTable = [
      ["Items"],
      headers,
      ...data,
      [],
    ];

    const subTotal = data.reduce((sum, row) => sum + parseFloat(row[9]), 0);
    const cgstTotal = data.reduce((sum, row) => sum + parseFloat(row[6]), 0);
    const sgstTotal = data.reduce((sum, row) => sum + parseFloat(row[8]), 0);
    const summaryData = [
      ["Summary"],
      ["Sub Total", subTotal.toFixed(0)],
      ["CGST9 (9%)", cgstTotal.toFixed(0)],
      ["SGST9 (9%)", sgstTotal.toFixed(0)],
      ["Total", calculateGrandTotal(invoice.items).toFixed(0)],
      ["Total In Words", numberToWords(calculateGrandTotal(invoice.items))],
      ["Material Details", invoice.materialDetails || "N/A"],
      [],
    ];

    const sheetData = [
      ...companyDetails,
      ...invoiceDetails,
      ...customerDetails,
      ...itemsTable,
      ...summaryData,
    ];

    const sheet = XLSX.utils.aoa_to_sheet(sheetData);
    XLSX.utils.book_append_sheet(wb, sheet, "Invoice");

    XLSX.writeFile(wb, `Invoice_${invoice.invoiceNo || invoice.id}.xlsx`);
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
          placeholder="Search by Customer Name"
          value={searchName}
          onChange={(e) => setSearchName(e.target.value)}
        />
        <input
          type="text"
          className="search-input"
          placeholder="Search by Invoice No"
          value={searchInvoiceNo}
          onChange={(e) => setSearchInvoiceNo(e.target.value)}
        />
        <button className="add-btn" onClick={handleSearch}>Search</button>
      </div>
      <button className="add-btn" onClick={handleAddNew}>Add</button>
      {editData && (
        <div className="modal">
          <div className="modal-content">
            <h3>Edit Invoice</h3>
            <form onSubmit={handleUpdate} className="edit-form">
              <label>Customer Name:</label>
              <input name="customer" value={editData.customer || ""} onChange={handleEditChange} required />
              <label>Invoice No:</label>
              <input name="invoiceNo" value={editData.invoiceNo || ""} onChange={handleEditChange} required />
              <label>Invoice Date:</label>
              <input name="invoiceDate" value={editData.invoiceDate || ""} onChange={handleEditChange} required />
              <label>Shipping Address:</label>
              <input name="shippingAddress" value={editData.shippingAddress || ""} onChange={handleEditChange} required />
              <label>Email:</label>
              <input name="email" value={editData.email || ""} onChange={handleEditChange} required />
              <label>Contact No:</label>
              <input name="contact" value={editData.contact || ""} onChange={handleEditChange} required />
              <label>Material Details:</label>
              <textarea name="materialDetails" value={editData.materialDetails || ""} onChange={handleEditChange} required />
              <label>Invoice Format:</label>
              <select name="invoiceFormat" value={editData.invoiceFormat || ""} onChange={handleEditChange} required>
                <option value="">-- Select Format --</option>
                <option value="Standard">Standard</option>
                <option value="Detailed">Detailed</option>
                <option value="Custom">Custom</option>
              </select>

              <h4>Item Details</h4>
              {editData.items.map((item, index) => (
                <div key={index} style={{ marginBottom: "20px", border: "1px solid #ccc", padding: "10px" }}>
                  <h5>Item {index + 1}</h5>
                  <label>Description:</label>
                  <input
                    value={item.description || ""}
                    onChange={(e) => handleItemChange(index, "description", e.target.value)}
                    required
                  />
                  <label>HSN/SAC:</label>
                  <input
                    value={item.hsnSac || ""}
                    onChange={(e) => handleItemChange(index, "hsnSac", e.target.value)}
                  />
                  <label>Quantity:</label>
                  <input
                    type="number"
                    value={item.qty || ""}
                    onChange={(e) => handleItemChange(index, "qty", e.target.value)}
                    required
                  />
                  <label>Unit:</label>
                  <input
                    value={item.unit || ""}
                    onChange={(e) => handleItemChange(index, "unit", e.target.value)}
                    required
                  />
                  <label>Price/Rate:</label>
                  <input
                    type="number"
                    value={item.price || ""}
                    onChange={(e) => handleItemChange(index, "price", e.target.value)}
                    required
                  />
                  <label>CGST %:</label>
                  <input
                    type="number"
                    value={item.cgstPercent || 9}
                    onChange={(e) => handleItemChange(index, "cgstPercent", e.target.value)}
                  />
                  <label>CGST Amount:</label>
                  <input
                    type="number"
                    value={item.cgstAmount || ""}
                    onChange={(e) => handleItemChange(index, "cgstAmount", e.target.value)}
                  />
                  <label>SGST %:</label>
                  <input
                    type="number"
                    value={item.sgstPercent || 9}
                    onChange={(e) => handleItemChange(index, "sgstPercent", e.target.value)}
                  />
                  <label>SGST Amount:</label>
                  <input
                    type="number"
                    value={item.sgstAmount || ""}
                    onChange={(e) => handleItemChange(index, "sgstAmount", e.target.value)}
                  />
                  <label>Total:</label>
                  <input
                    type="number"
                    value={item.total || ""}
                    onChange={(e) => handleItemChange(index, "total", e.target.value)}
                    required
                  />
                </div>
              ))}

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
              <th>Invoice No.</th>
              <th>Customer</th>
              <th>Shipping Address</th>
              <th>Invoice Date</th>
              <th>Created By</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredInvoices.length > 0 ? (
              filteredInvoices.map((invoice) => (
                <React.Fragment key={invoice.id}>
                  <tr>
                    <td>{invoice.invoiceNo || "N/A"}</td>
                    <td>{invoice.customer || "N/A"}</td>
                    <td>{invoice.shippingAddress || "N/A"}</td>
                    <td>{invoice.invoiceDate || "N/A"}</td>
                    <td>{getCreatedByName(invoice.CreatedBy) || "N/A"}</td>
                    <td className="action-buttons">
                      <button className="edit-btn" onClick={() => editInvoice(invoice)}>
                        <i className="fas fa-edit"></i>
                      </button>
                      <button className="delete-btn" onClick={() => deleteInvoice(invoice.id)}>
                        <i className="fas fa-trash"></i>
                      </button>
                      <button className="more-btn" onClick={() => downloadInvoice(invoice)}>
                        <i className="fas fa-download"></i>
                      </button>
                      <button className="more-btn" onClick={() => downloadInvoiceExcel(invoice)}>
                        <i style={{ fontSize: "24px" }} className="fa"></i>
                      </button>
                      <button className="more-btn" onClick={() => toggleDetails(invoice.id)}>
                        <i className={expandedRow === invoice.id ? "fas fa-minus" : "fas fa-plus"}></i>
                      </button>
                    </td>
                  </tr>
                  {expandedRow === invoice.id && (
                    <tr className="details-row">
                      <td colSpan="6">
                        <div className="details-content">
                          <h4>Details</h4>
                          <p><strong>Invoice No:</strong> {invoice.invoiceNo || "N/A"}</p>
                          <p><strong>Customer:</strong> {invoice.customer || "N/A"}</p>
                          <p><strong>Shipping Address:</strong> {invoice.shippingAddress || "N/A"}</p>
                          <p><strong>Email:</strong> {invoice.email || "N/A"}</p>
                          <p><strong>Contact:</strong> {invoice.contact || "N/A"}</p>
                          <p><strong>Material Details:</strong> {invoice.materialDetails || "N/A"}</p>
                          <p><strong>Invoice Format:</strong> {invoice.invoiceFormat || "N/A"}</p>
                          <h5>Items:</h5>
                          <table className="items-table">
                            <thead>
                              <tr>
                                <th>#</th>
                                <th>Description</th>
                                <th>HSN/SAC</th>
                                <th>Qty</th>
                                <th>Rate</th>
                                <th>Amount</th>
                              </tr>
                            </thead>
                            <tbody>
                              {invoice.items && invoice.items.length > 0 ? (
                                invoice.items.map((item, index) => (
                                  <tr key={index}>
                                    <td>{index + 1}</td>
                                    <td>{item.description || "N/A"}</td>
                                    <td>{item.hsnSac || "N/A"}</td>
                                    <td>{item.qty || 0}</td>
                                    <td>{item.price || 0}</td>
                                    <td>{item.total || 0}</td>
                                  </tr>
                                ))
                              ) : (
                                <tr>
                                  <td colSpan="6">No items available</td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                          <h5>Material Details:</h5>
                          <p>{invoice.materialDetails || "N/A"}</p>
                          <h5>Terms & Conditions:</h5>
                          <p>{invoice.terms || "N/A"}</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            ) : (
              <tr>
                <td colSpan="6">No invoices found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}