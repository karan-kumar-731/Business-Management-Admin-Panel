import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import "../css/Quotation.css";
import logo from "../assets/logo.png";
import signature from "../assets/signature.jpeg";
import backgroundImage from "../assets/background_image.png";

export default function QuotationList() {
  const [quotations, setQuotations] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [filteredQuotations, setFilteredQuotations] = useState([]);
  const [editData, setEditData] = useState(null);
  const [expandedRow, setExpandedRow] = useState(null);
  const [searchName, setSearchName] = useState("");
  const [searchQuotationNo, setSearchQuotationNo] = useState("");
  const navigate = useNavigate();

  const loggedInEmail = localStorage.getItem("userEmail") || "";

  useEffect(() => {
    const fetchData = async () => {
      await fetchQuotations();
      await fetchEmployees();
    };
    fetchData();
  }, []);

  const fetchQuotations = async () => {
    try {
      setQuotations([]);
      setFilteredQuotations([]);
      const response = await axios.get("      http://localhost:8005/quotation/getAll");
      const quotationData = response.data.data || [];
      const allQuotations = Array.isArray(quotationData) ? quotationData : [];

      let filteredData;
      if (loggedInEmail === "manoj@pragyavani.com"  || loggedInEmail === "pragya@pragyavani.com" || loggedInEmail === "kartik@pragyavani.com") {
        filteredData = allQuotations; // Show all quotations
        
      } else if (loggedInEmail === "tabrez@pragyavani.com") {
        filteredData = allQuotations.filter(
          (quote) => quote.CreatedBy === loggedInEmail || quote.CreatedBy === "atul@pragyavani.com"
        ); // Show own and Atul's quotations
      } else if (loggedInEmail === "atul@pragyavani.com") {
        filteredData = allQuotations.filter(
          (quote) => quote.CreatedBy === loggedInEmail || quote.CreatedBy === "ankit@pragyavani.com"
        ); // Show own and Ankit's quotations
      } else {
        filteredData = allQuotations.filter(
          (quote) => quote.CreatedBy === loggedInEmail
        ); // Show only own quotations for other users
      }

      setQuotations(filteredData);
      setFilteredQuotations(filteredData);
    } catch (error) {
      console.error("Error fetching quotations:", error);
      setQuotations([]);
      setFilteredQuotations([]);
    }
  };

  const fetchEmployees = async () => {
    try {
      setEmployees([]);
      const response = await axios.get("      http://localhost:8005/employee/getAll");
      setEmployees(response.data.data || []);
    } catch (error) {
      console.error("Fetch Employees Error:", error);
      alert(`Failed to fetch employees: ${error.response?.data?.message || error.message}`);
    }
  };

  const handleSearch = () => {
    const filtered = quotations.filter((quote) => {
      const nameMatch = quote.CustomerName.toLowerCase().includes(searchName.toLowerCase());
      const qNoMatch = quote.QuotationNo.toLowerCase().includes(searchQuotationNo.toLowerCase());
      return (searchName ? nameMatch : true) && (searchQuotationNo ? qNoMatch : true);
    });
    setFilteredQuotations(filtered);
  };

  const handleAddNew = () => navigate("/quotationform");

  const editQuotation = (quote) => {
    setEditData({
      ...quote,
      Items: quote.Items && quote.Items.length > 0 ? quote.Items : [{
        id: 1,
        description: "",
        qty: 0,
        unit: "",
        price: 0,
        supply: 0,
        installation: 0,
        total: 0,
        totalSupply: 0,
        totalInstallation: 0,
        hsnSac: "",
        cgstPercent: 9,
        cgstAmount: 0,
        sgstPercent: 9,
        sgstAmount: 0,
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
      const updatedItems = [...prev.Items];
      updatedItems[index] = {
        ...updatedItems[index],
        [field]: field === "qty" || field === "price" || field === "supply" || field === "installation" || 
                 field === "total" || field === "totalSupply" || field === "totalInstallation" || 
                 field === "cgstPercent" || field === "cgstAmount" || field === "sgstPercent" || field === "sgstAmount" 
          ? value ? parseFloat(value) : 0 
          : value,
      };
      return { ...prev, Items: updatedItems };
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    const adjustedItems = editData.Items.map(item => {
      if (editData.Format === "1") {
        const total = item.price * item.qty;
        const cgstAmount = (total * (item.cgstPercent || 9)) / 100;
        const sgstAmount = (total * (item.sgstPercent || 9)) / 100;
        return {
          id: item.id,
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
      } else {
        const totalSupply = item.supply * item.qty;
        const totalInstallation = item.installation * item.qty;
        const total = totalSupply + totalInstallation;
        const cgstAmount = (total * (item.cgstPercent || 9)) / 100;
        const sgstAmount = (total * (item.sgstPercent || 9)) / 100;
        return {
          id: item.id,
          description: item.description,
          qty: item.qty,
          unit: item.unit,
          price: item.price,
          supply: item.supply,
          installation: item.installation,
          total: total,
          totalSupply: totalSupply,
          totalInstallation: totalInstallation,
          hsnSac: item.hsnSac || "997331",
          cgstPercent: item.cgstPercent || 9,
          cgstAmount: cgstAmount,
          sgstPercent: item.sgstPercent || 9,
          sgstAmount: sgstAmount,
        };
      }
    });
    const payload = {
      id: editData.id,
      ContactDetails: editData.ContactDetails,
      ContactNo: editData.ContactNo,
      CustomerName: editData.CustomerName,
      EmailId: editData.EmailId,
      Format: editData.Format,
      Items: adjustedItems,
      QuotationDate: editData.QuotationDate.split("/").reverse().join("-"),
      QuotationNo: editData.QuotationNo,
      Terms: editData.Terms,
      WorkLocation: editData.WorkLocation,
      WorkType: editData.WorkType || null,
      Reference: editData.Reference || null,
      PlaceOfSupply: editData.PlaceOfSupply || "Uttar Pradesh (09)",
      ShipTo: editData.ShipTo || editData.CustomerName,
    };
    try {
      const response = await axios.post("      http://localhost:8005/quotation/updateQuotation", payload, {
        headers: { "Content-Type": "application/json" },
      });
      alert(response.data.message);
      fetchQuotations();
      setEditData(null);
    } catch (error) {
      console.error("Update error:", error.response || error);
      alert("Failed to update quotation: " + (error.response?.data?.message || error.message));
    }
  };

  const deleteQuotation = async (id) => {
    if (!window.confirm("Are you sure you want to delete this quotation?")) return;
    try {
      const response = await axios.post("      http://localhost:8005/quotation/deleteQuotation", { id }, {
        headers: { "Content-Type": "application/json" },
      });
      alert(response.data.message);
      fetchQuotations();
    } catch (error) {
      alert("Failed to delete quotation: " + (error.response?.data?.message || error.message));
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

  const calculateGrandTotal = (quote, data) => {
    const subTotal = data.reduce((sum, row) => sum + parseFloat(row[quote.Format === "1" ? 9 : 11]), 0);
    const cgstTotal = data.reduce((sum, row) => sum + parseFloat(row[quote.Format === "1" ? 6 : 8]), 0);
    const sgstTotal = data.reduce((sum, row) => sum + parseFloat(row[quote.Format === "1" ? 8 : 10]), 0);
    return subTotal + cgstTotal + sgstTotal;
  };

  const downloadQuotation = (quote) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 10;
    let y = margin;

    const companyDetails = [
      "FIRST FLOOR, H-BLOCKANORA KALA, NEAR GOEL TOWER",
      "FAIZABAD ROAD",
      "LUCKNOW Uttar Pradesh 226010",
      "India",
      "GSTIN 09ABBFP5267E1Z5",
      "manoj@pragyavani.com",
      "www.pragyavani.com",
    ];
    const headers = quote.Format === "1"
      ? ["#", "Item & Description", "HSN/SAC", "Qty", "Rate", "CGST %", "CGST Amt", "SGST %", "SGST Amt", "Amount"]
      : ["#", "Item & Description", "HSN/SAC", "Qty", "Rate", "Supply", "Install", "CGST %", "CGST Amt", "SGST %", "SGST Amt", "Amount"];
    const data = quote.Items.map((item, index) => {
      const total = quote.Format === "1"
        ? (item.price || 0) * (item.qty || 0)
        : (item.supply || 0) * (item.qty || 0) + (item.installation || 0) * (item.qty || 0);
      const cgstPercent = item.cgstPercent || 9;
      const sgstPercent = item.sgstPercent || 9;
      const cgstAmount = (total * cgstPercent) / 100;
      const sgstAmount = (total * sgstPercent) / 100;
      if (quote.Format === "1") {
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
      } else {
        return [
          index + 1,
          item.description || "N/A",
          item.hsnSac || "997331",
          item.qty || 0,
          (item.price || 0).toFixed(2),
          (item.supply || 0).toFixed(2),
          (item.installation || 0).toFixed(2),
          cgstPercent.toFixed(2),
          cgstAmount.toFixed(2),
          sgstPercent.toFixed(2),
          sgstAmount.toFixed(2),
          total.toFixed(2),
        ];
      }
    });
    const notes = quote.Notes || "Looking forward for your business.";
    const signatureSpace = 30;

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
          doc.addImage(backgroundImage, "PNG", margin, y, pageWidth - (2 * margin), 25);
          y += 25;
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
        doc.text("Quote", pageWidth / 2, y, { align: "center" });
        y += 15;

        // Company Details on the left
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
        const companyDetailsHeight = y; // Capture the end position of company details
        const companyDetailsWidth = Math.max(...companyDetails.map(line => doc.getTextWidth(line))) + margin; // Approximate width

        // Quotation Details on the right, with 38 units (approx 100px) horizontal space
        const rightX = margin + companyDetailsWidth + 38; // Start 38 units (approx 100px) right of company details
        let rightY = margin + 55; // Align top of quotation details with top of company details
        doc.setFontSize(8);
        doc.setFont("", "normal");
        doc.text(`Quotation No: ${quote.QuotationNo || "PS01312"}`, rightX, rightY);
        rightY += 5;
        doc.text(`Quotation Date: ${quote.QuotationDate || "27/03/2025"}`, rightX, rightY);
        rightY += 5;
        const customerName = `Customer Name: ${quote.CustomerName || "InstaKart Services Private Limited - UP"}`;
        const customerNameLines = doc.splitTextToSize(customerName, pageWidth - rightX - margin);
        doc.text(customerNameLines, rightX, rightY);
        rightY += customerNameLines.length * 5;
        doc.text(`Work Location: ${quote.WorkLocation || "Tiwari Gunj , Lucknow , UP"}`, rightX, rightY);

        y = companyDetailsHeight; // Sync y to the lower of the two sections
        y += 10; // Add space between sections and next content

        doc.setFontSize(8);
        doc.setFont("", "bold");
        doc.text("Bill To", margin, y);
        doc.text("Ship To", pageWidth / 2 + 10, y);
        doc.setFontSize(7);
        doc.setFont("", "normal");
        const billTo = doc.splitTextToSize(quote.CustomerName || "N/A", (pageWidth / 2) - margin - 20);
        const shipTo = doc.splitTextToSize(quote.ShipTo || quote.CustomerName || "N/A", (pageWidth / 2) - margin - 20);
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
            5: { cellWidth: quote.Format === "1" ? 12 : 15, halign: "right" },
            6: { cellWidth: quote.Format === "1" ? 12 : 15, halign: "right" },
            7: { cellWidth: quote.Format === "1" ? 12 : 12, halign: "right" },
            8: { cellWidth: 12, halign: "right" },
            9: { cellWidth: 12, halign: "right" },
            10: { cellWidth: quote.Format === "1" ? 15 : 12, halign: "right" },
            11: { cellWidth: quote.Format === "1" ? 0 : 15, halign: "right" },
          },
          margin: { left: margin, right: margin },
        });
        y = doc.lastAutoTable.finalY + 10;

        const subTotal = data.reduce((sum, row) => sum + parseFloat(row[quote.Format === "1" ? 9 : 11]), 0);
        const cgstTotal = data.reduce((sum, row) => sum + parseFloat(row[quote.Format === "1" ? 6 : 8]), 0);
        const sgstTotal = data.reduce((sum, row) => sum + parseFloat(row[quote.Format === "1" ? 8 : 10]), 0);
        doc.setFont("Times-Roman"); // Change to Times-Roman font
        doc.setFontSize(9);
        doc.setFont("", "normal"); // Set to normal style
        doc.text(`Sub Total: ₹${subTotal.toFixed(2)}`, pageWidth - margin - 60, y);
        y += 5; // Reduced from 6 to tighten vertical spacing
        doc.text(`CGST9 (9%): ₹${cgstTotal.toFixed(2)}`, pageWidth - margin - 60, y);
        y += 5;
        doc.text(`SGST9 (9%): ₹${sgstTotal.toFixed(2)}`, pageWidth - margin - 60, y);
        y += 5;
        doc.setFontSize(10);
        doc.text(`Total: ₹${calculateGrandTotal(quote, data).toFixed(2)}`, pageWidth - margin - 60, y);
        y += 10;

        doc.setFontSize(8);
        doc.setFont("", "normal");
        const totalInWords = doc.splitTextToSize(`Total In Words: ${numberToWords(calculateGrandTotal(quote, data))}`, pageWidth - (2 * margin) - 10);
        doc.text(totalInWords, margin, y);
        y += totalInWords.length * 4 + 10;

        doc.setFontSize(8);
        doc.setFont("", "bold");
        doc.text("Notes", margin, y);
        doc.setFontSize(7);
        doc.setFont("", "normal");
        const notesLines = doc.splitTextToSize(notes, pageWidth - (2 * margin) - 10);
        doc.text(notesLines, margin, y + 4);
        y += notesLines.length * 4 + 10;

        doc.setFontSize(8);
        doc.setFont("", "bold");
        doc.text("Terms & Conditions", margin, y);
        doc.setFontSize(7);
        doc.setFont("", "normal");
        const termsLines = doc.splitTextToSize(quote.Terms || "1. GST is excluded in all above prices.\n2. Extra work beyond BOQ will be chargeable.\n3. Work starts after 100% advance.\n4. Wireless mic communicated if blockage.\n5. 50% advance with PO, 50% post completion.\n6. Response time:", pageWidth - (2 * margin) - 10);
        doc.text(termsLines, margin, y + 4);
        y += termsLines.length * 4 + 10;

        if (y + signatureSpace > pageHeight - margin) {
          doc.addPage();
          y = margin;
        }

        doc.setFontSize(8);
        doc.setFont("", "normal");
        doc.text("Authorized Signature", pageWidth - margin - 40, y);
        y += 8;
        try {
          doc.addImage(signature, "JPEG", pageWidth - margin - 40, y, 30, 20);
        } catch (error) {
          console.error("Failed to load signature image:", error);
          doc.text("(Signature not available)", pageWidth - margin - 40, y);
        }
        y += 20;

        doc.save(`Quotation_${quote.QuotationNo || quote.id}.pdf`);
      });
  };

  const downloadQuotationExcel = (quote) => {
    const wb = XLSX.utils.book_new();

    const companyDetails = [
      ["Quote"],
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

    const quotationDetails = [
      ["#:", quote.QuotationNo || "N/A"],
      ["Quote Date:", quote.QuotationDate || "N/A"],
      ["Reference#:", quote.Reference || "N/A"],
      ["Place Of Supply:", quote.PlaceOfSupply || "Uttar Pradesh (09)"],
      [],
    ];

    const customerDetails = [
      ["Bill To:", quote.CustomerName || "N/A"],
      ["Shipil To:", quote.ShipTo || quote.CustomerName || "N/A"],
      [],
    ];

    const headers = quote.Format === "0"
      ? ["#", "Item & Description", "HSN/SAC", "Qty", "Rate", "CGST %", "CGST Amt", "SGST %", "SGST Amt", "Amount"]
      : ["#", "Item & Description", "HSN/SAC", "Qty", "Rate", "Supply", "Installation", "CGST %", "CGST Amt", "SGST %", "SGST Amt", "Amount"];

    const data = quote.Items.map((item, index) => {
      const total = quote.Format === "1"
        ? (item.price || 0) * (item.qty || 0)
        : (item.supply || 0) * (item.qty || 0) + (item.installation || 0) * (item.qty || 0);
      const cgstPercent = item.cgstPercent || 9;
      const sgstPercent = item.sgstPercent || 9;
      const cgstAmount = (total * cgstPercent) / 100;
      const sgstAmount = (total * sgstPercent) / 100;
      if (quote.Format === "1") {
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
      } else {
        return [
          index + 1,
          item.description || "N/A",
          item.hsnSac || "997331",
          item.qty || 0,
          (item.price || 0).toFixed(0),
          (item.supply || 0).toFixed(0),
          (item.installation || 0).toFixed(0),
          cgstPercent.toFixed(0),
          cgstAmount.toFixed(0),
          sgstPercent.toFixed(0),
          sgstAmount.toFixed(0),
          total.toFixed(0),
        ];
      }
    });

    const itemsTable = [
      ["Items"],
      headers,
      ...data,
      [],
    ];

    const subTotal = data.reduce((sum, row) => sum + parseFloat(row[quote.Format === "1" ? 9 : 11]), 0);
    const cgstTotal = data.reduce((sum, row) => sum + parseFloat(row[quote.Format === "1" ? 6 : 8]), 0);
    const sgstTotal = data.reduce((sum, row) => sum + parseFloat(row[quote.Format === "1" ? 8 : 10]), 0);
    const summaryData = [
      ["Summary"],
      ["Sub Total", subTotal.toFixed(0)],
      ["CGST9 (9%)", cgstTotal.toFixed(0)],
      ["SGST9 (9%)", sgstTotal.toFixed(0)],
      ["Total", calculateGrandTotal(quote, data).toFixed(0)],
      ["Total In Words", numberToWords(calculateGrandTotal(quote, data))],
      ["Notes", quote.Notes || "Looking forward for your business."],
      ["Terms & Conditions", quote.Terms || "1. GST is excluded in all above prices.\n2. Extra work beyond BOQ will be chargeable.\n3. Work starts after 100% advance.\n4. Wireless mic communicated if blockage.\n5. 50% advance with PO, 50% post completion.\n6. Response time:"],
      [],
    ];

    const sheetData = [
      ...companyDetails,
      ...quotationDetails,
      ...customerDetails,
      ...itemsTable,
      ...summaryData,
    ];

    const sheet = XLSX.utils.aoa_to_sheet(sheetData);
    XLSX.utils.book_append_sheet(wb, sheet, "Quotation");

    XLSX.writeFile(wb, `Quotation_${quote.QuotationNo || quote.id}.xlsx`);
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
          placeholder="Search by Quotation No"
          value={searchQuotationNo}
          onChange={(e) => setSearchQuotationNo(e.target.value)}
        />
        <button className="add-btn" onClick={handleSearch}>Search</button>
      </div>
      <button className="add-btn" onClick={handleAddNew}>Add</button>
      {editData && (
        <div className="modal">
          <div className="modal-content">
            <h3>Edit Quotation</h3>
            <form onSubmit={handleUpdate} className="edit-form">
              <label>Quotation No:</label>
              <input name="QuotationNo" value={editData.QuotationNo || ""} onChange={handleEditChange} required />
              <label>Quotation Date:</label>
              <input name="QuotationDate" value={editData.QuotationDate || ""} onChange={handleEditChange} required />
              <label>Reference:</label>
              <input name="Reference" value={editData.Reference || ""} onChange={handleEditChange} />
              <label>Place Of Supply:</label>
              <input name="PlaceOfSupply" value={editData.PlaceOfSupply || "Uttar Pradesh (09)"} onChange={handleEditChange} />
              <label>Customer Name (Bill To):</label>
              <input name="CustomerName" value={editData.CustomerName || ""} onChange={handleEditChange} required />
              <label>Ship To:</label>
              <input name="ShipTo" value={editData.ShipTo || ""} onChange={handleEditChange} />
              <label>Contact Details:</label>
              <input name="ContactDetails" value={editData.ContactDetails || ""} onChange={handleEditChange} required />
              <label>Email:</label>
              <input name="EmailId" value={editData.EmailId || ""} onChange={handleEditChange} required />
              <label>Contact No:</label>
              <input name="ContactNo" value={editData.ContactNo || ""} onChange={handleEditChange} required />
              <label>Work Location:</label>
              <input name="WorkLocation" value={editData.WorkLocation || ""} onChange={handleEditChange} required />
              <label>Work Type:</label>
              <input name="WorkType" value={editData.WorkType || ""} onChange={handleEditChange} />
              <label>Notes:</label>
              <textarea name="Notes" value={editData.Notes || ""} onChange={handleEditChange} />
              <label>Terms & Conditions:</label>
              <textarea name="Terms" value={editData.Terms || ""} onChange={handleEditChange} required />

              <h4>Item Details</h4>
              {editData.Items.map((item, index) => (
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
                  {editData.Format !== "1" && (
                    <>
                      <label>Supply:</label>
                      <input
                        type="number"
                        value={item.supply || ""}
                        onChange={(e) => handleItemChange(index, "supply", e.target.value)}
                        required
                      />
                      <label>Installation:</label>
                      <input
                        type="number"
                        value={item.installation || ""}
                        onChange={(e) => handleItemChange(index, "installation", e.target.value)}
                        required
                      />
                    </>
                  )}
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
                  {editData.Format !== "1" && (
                    <>
                      <label>Total Supply:</label>
                      <input
                        type="number"
                        value={item.totalSupply || ""}
                        onChange={(e) => handleItemChange(index, "totalSupply", e.target.value)}
                        required
                      />
                      <label>Total Installation:</label>
                      <input
                        type="number"
                        value={item.totalInstallation || ""}
                        onChange={(e) => handleItemChange(index, "totalInstallation", e.target.value)}
                        required
                      />
                    </>
                  )}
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
              <th>Q. No.</th>
              <th>Name</th>
              <th>Work Location</th>
              <th>Quotation Date</th>
              <th>Created By</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredQuotations.length > 0 ? (
              filteredQuotations.map((quote) => (
                <React.Fragment key={quote.id}>
                  <tr>
                    <td>{quote.QuotationNo || "N/A"}</td>
                    <td>{quote.CustomerName || "N/A"}</td>
                    <td>{quote.WorkLocation || "N/A"}</td>
                    <td>{quote.QuotationDate || "N/A"}</td>
                    <td>{getCreatedByName(quote.CreatedBy) || "N/A"}</td>
                    <td className="action-buttons">
                      <button className="edit-btn" onClick={() => editQuotation(quote)}>
                        <i className="fas fa-edit"></i>
                      </button>
                      <button className="delete-btn" onClick={() => deleteQuotation(quote.id)}>
                        <i className="fas fa-trash"></i>
                      </button>
                      <button className="more-btn" onClick={() => downloadQuotation(quote)}>
                        <i className="fas fa-download"></i>
                      </button>
                      <button className="more-btn" onClick={() => downloadQuotationExcel(quote)}>
                        <i style={{ fontSize: "24px" }} className="fa"></i>
                      </button>
                      <button className="more-btn" onClick={() => toggleDetails(quote.id)}>
                        <i className={expandedRow === quote.id ? "fas fa-minus" : "fas fa-plus"}></i>
                      </button>
                    </td>
                  </tr>
                  {expandedRow === quote.id && (
                    <tr className="details-row">
                      <td colSpan="6">
                        <div className="details-content">
                          <h4>Details</h4>
                          <p><strong>Quotation No:</strong> {quote.QuotationNo || "N/A"}</p>
                          <p><strong>Reference:</strong> {quote.Reference || "N/A"}</p>
                          <p><strong>Place Of Supply:</strong> {quote.PlaceOfSupply || "N/A"}</p>
                          <p><strong>Contact Details:</strong> {quote.ContactDetails || "N/A"}</p>
                          <p><strong>Email:</strong> {quote.EmailId || "N/A"}</p>
                          <p><strong>Contact:</strong> {quote.ContactNo || "N/A"}</p>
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
                              {quote.Items && quote.Items.length > 0 ? (
                                quote.Items.map((item, index) => (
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
                          <h5>Notes:</h5>
                          <p>{quote.Notes || "N/A"}</p>
                          <h5>Terms & Conditions:</h5>
                          <p>{quote.Terms || "N/A"}</p>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))
            ) : (
              <tr>
                <td colSpan="6">No quotations available</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}