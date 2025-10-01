import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import logo from "../assets/logo.png";
import "../css/QuotationForm.css";

const QuotationForm = () => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [customerQuotations, setCustomerQuotations] = useState([]);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    QuotationNo: "",
    QuotationDate: "",
    CustomerName: "",
    ContactDetails: "",
    EmailId: "",
    ContactNo: "",
    WorkLocation: "",
    WorkType: "",
    Terms:
      "1. GST 18% is excluded in all above prices.\n2. Extra Work beyond the BOQ will be chargeable.\n3. Accessories/Running Meter/On Actual will be as per actual, will be confirm by your POC/DC's.\n4. Wireless microphone will not be communicate if concrete blockage is there.\n5. 50% advance along with the PO rest 50% after work completion.\n6. Response time:\n   * On most urgent emergency calls.\n   * 12 hours - On Urgent break down calls.\n   * Regular maintenance calls - 24-48 hours response time.",
    Format: "1",
    CreatedBy: localStorage.getItem("userEmail") || "",
  });

  const [items, setItems] = useState([
    {
      id: 1,
      description: "1500W Amplifier - Model: SPA15,000",
      qty: 1,
      unit: "Nos.",
      price: 3000,
      supply: 3000,
      installation: 2300,
      total: 0,
      totalSupply: 0,
      totalInstallation: 0,
    },
  ]);

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const response = await axios.get("http://localhost:8005/customer/getAll");
        console.log("Fetch Customers Response:", response.data);
        if (!response.data.Success) {
          throw new Error(response.data.message || "Failed to fetch customers");
        }
        const customerData = (response.data.Data || []).map(customer => ({
          ...customer,
          ContactNumber: customer.ContactNo, // Map ContactNo to ContactNumber
        }));
        setCustomers(customerData);
      } catch (error) {
        console.error("Error fetching customers:", error);
        setError(`Failed to fetch customers: ${error.message}`);
      }
    };

    const fetchLatestQuotationNo = async () => {
      try {
        const response = await axios.get("http://localhost:8005/quotation/latestQuotationNo");
        const latestQuotationNo = response.data.latestQuotationNo;

        if (!latestQuotationNo) {
          setFormData(prev => ({ ...prev, QuotationNo: "PS0001" }));
        } else {
          const numberPart = parseInt(latestQuotationNo.replace("PS", ""), 10);
          const nextNumber = numberPart + 1;
          const nextQuotationNo = `PS${nextNumber.toString().padStart(4, "0")}`;
          setFormData(prev => ({ ...prev, QuotationNo: nextQuotationNo }));
        }
      } catch (error) {
        console.error("Error fetching latest quotation number:", error);
        setFormData(prev => ({ ...prev, QuotationNo: "PS0001" }));
        setError(`Failed to fetch quotation number: ${error.message}`);
      }
    };

    const today = new Date();
    const formattedDate = `${today.getDate().toString().padStart(2, "0")}/${(today.getMonth() + 1)
      .toString()
      .padStart(2, "0")}/${today.getFullYear()}`;
    setFormData(prev => ({ ...prev, QuotationDate: formattedDate }));

    fetchCustomers();
    fetchLatestQuotationNo();
  }, []);

  const calculatedItems = useMemo(() => {
    return items.map(item => ({
      ...item,
      totalSupply: formData.Format === "2" ? item.supply * item.qty : 0,
      totalInstallation: formData.Format === "2" ? item.installation * item.qty : 0,
      total:
        formData.Format === "1"
          ? item.price * item.qty
          : item.supply * item.qty + item.installation * item.qty,
    }));
  }, [items, formData.Format]);

  useEffect(() => {
    setItems(prevItems => {
      if (JSON.stringify(prevItems) !== JSON.stringify(calculatedItems)) {
        return calculatedItems;
      }
      return prevItems;
    });
  }, [calculatedItems]);

  const handleCustomerChange = async e => {
    const customerName = e.target.value;
    const selectedCustomer = customers.find(c => c.CustomerName === customerName);
    if (selectedCustomer) {
      setFormData({
        ...formData,
        CustomerName: selectedCustomer.CustomerName,
        ContactDetails: selectedCustomer.POCName || "",
        EmailId: selectedCustomer.EmailId || "",
        ContactNo: selectedCustomer.ContactNumber || "",
        WorkLocation: selectedCustomer.CustomerAddress || "",
      });

      try {
        const response = await axios.get(`http://localhost:8005/quotation/customer/${customerName}`);
        const quotations = response.data.data || [];
        setCustomerQuotations(quotations);

        if (quotations.length > 0) {
          const latestQuotation = quotations[quotations.length - 1];
          setFormData(prev => ({
            ...prev,
            Terms: latestQuotation.Terms || prev.Terms,
            Format: latestQuotation.Format || prev.Format,
            WorkType: latestQuotation.WorkType || prev.WorkType || "",
          }));
          setItems(latestQuotation.Items || items);
        }
      } catch (error) {
        console.error("Error fetching quotations:", error);
        setCustomerQuotations([]);
        setError(`Failed to fetch customer quotations: ${error.message}`);
      }
    } else {
      setFormData({
        ...formData,
        CustomerName: "",
        ContactDetails: "",
        EmailId: "",
        ContactNo: "",
        WorkLocation: "",
        WorkType: "",
      });
      setCustomerQuotations([]);
    }
  };

  const handleQuotationChange = e => {
    const selectedQuotationNo = e.target.value;
    if (selectedQuotationNo === "") {
      const today = new Date();
      const formattedDate = `${today.getDate().toString().padStart(2, "0")}/${(today.getMonth() + 1)
        .toString()
        .padStart(2, "0")}/${today.getFullYear()}`;
      setFormData(prev => ({
        ...prev,
        QuotationNo: prev.QuotationNo,
        QuotationDate: formattedDate,
        Terms: prev.Terms,
        Format: "1",
        WorkType: "",
      }));
      setItems([
        {
          id: 1,
          description: "1500W Amplifier - Model: SPA15,000",
          qty: 1,
          unit: "Nos.",
          price: 3000,
          supply: 3000,
          installation: 2300,
          total: 0,
          totalSupply: 0,
          totalInstallation: 0,
        },
      ]);
    } else {
      const selectedQuotation = customerQuotations.find(q => q.QuotationNo === selectedQuotationNo);
      if (selectedQuotation) {
        setFormData({
          ...formData,
          QuotationNo: selectedQuotation.QuotationNo,
          QuotationDate: selectedQuotation.QuotationDate,
          ContactDetails: selectedQuotation.ContactDetails || "",
          EmailId: selectedQuotation.EmailId || "",
          ContactNo: selectedQuotation.ContactNo || "",
          WorkLocation: selectedQuotation.WorkLocation || "",
          WorkType: selectedQuotation.WorkType || "",
          Terms: selectedQuotation.Terms || formData.Terms,
          Format: selectedQuotation.Format || formData.Format,
        });
        setItems(selectedQuotation.Items || items);
      }
    }
  };

  const handleChange = e => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleItemChange = (index, field, value) => {
    const updatedItems = [...items];
    updatedItems[index][field] =
      field === "qty" || field === "price" || field === "supply" || field === "installation"
        ? Number(value)
        : value;
    setItems(updatedItems);
  };

  const addItem = () => {
    setItems([
      ...items,
      {
        id: items.length + 1,
        description: "",
        qty: 0,
        unit: "",
        price: 0,
        supply: 0,
        installation: 0,
        total: 0,
        totalSupply: 0,
        totalInstallation: 0,
      },
    ]);
  };

  const removeItem = index => {
    const updatedItems = items.filter((_, i) => i !== index);
    setItems(updatedItems);
  };

  const calculateGrandTotal = () => {
    return items.reduce((sum, item) => sum + item.total, 0);
  };

  const handleDownloadPDF = () => {
    const doc = new jsPDF("p", "mm", "a4");
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    let yPosition = margin;

    doc.setFillColor(0, 102, 204);
    doc.rect(0, 0, pageWidth, 25, "F");
    doc.addImage(logo, "PNG", margin, 5, 30, 15);
    doc.setFontSize(16);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(255, 255, 255);
    doc.text("Pragyavani Solutions", pageWidth / 2, 15, { align: "center" });
    doc.setFontSize(8);
    doc.text(
      "First floor, H-Block, Anora Kala, Near Goel Tower, Faizabad road, Lucknow, Uttar Pradesh - 226010",
      pageWidth / 2,
      22,
      { align: "center" }
    );
    yPosition += 25;

    doc.setFontSize(14);
    doc.setTextColor(0, 102, 204);
    doc.setFont("helvetica", "bold");
    doc.text("QUOTATION", pageWidth / 2, yPosition + 5, { align: "center" });
    yPosition += 15;

    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "normal");
    const leftColumnX = margin;
    const rightColumnX = pageWidth / 2 + 5;

    doc.text(`Quotation No: ${formData.QuotationNo}`, leftColumnX, yPosition);
    doc.text(`Date: ${formData.QuotationDate}`, rightColumnX, yPosition);
    yPosition += 7;

    doc.text(`Customer Name: ${formData.CustomerName}`, leftColumnX, yPosition);
    doc.text(`Contact Details: ${formData.ContactDetails}`, rightColumnX, yPosition);
    yPosition += 7;

    doc.text(`Email: ${formData.EmailId}`, leftColumnX, yPosition);
    doc.text(`Contact No: ${formData.ContactNo}`, rightColumnX, yPosition);
    yPosition += 7;

    doc.text(`Work Type: ${formData.WorkType}`, leftColumnX, yPosition);
    yPosition += 7;

    doc.setFont("helvetica", "bold");
    doc.text(`Work Location: ${formData.WorkLocation}`, pageWidth / 2, yPosition + 5, { align: "center" });
    yPosition += 15;

    autoTable(doc, {
      startY: yPosition,
      head: [
        formData.Format === "1"
          ? ["S.No", "Description", "Qty", "Unit", "Price", "Total"]
          : [
              "S.No",
              "Description",
              "Qty",
              "Unit",
              "Supply",
              "Installation",
              "Total Supply",
              "Total Installation",
              "Total",
            ],
      ],
      body: items.map((item, index) => {
        if (formData.Format === "1") {
          return [index + 1, item.description, item.qty, item.unit, item.price, item.total];
        } else {
          return [
            index + 1,
            item.description,
            item.qty,
            item.unit,
            item.supply,
            item.installation,
            item.totalSupply,
            item.totalInstallation,
            item.total,
          ];
        }
      }),
      theme: "striped",
      headStyles: {
        fillColor: [0, 102, 204],
        textColor: [255, 255, 255],
        fontSize: 11,
        fontStyle: "bold",
      },
      bodyStyles: { fontSize: 10, textColor: [50, 50, 50] },
      alternateRowStyles: { fillColor: [240, 240, 240] },
      margin: { left: margin, right: margin },
      columnStyles: {
        0: { cellWidth: 15 },
        1: { cellWidth: 50 },
        2: { cellWidth: 20 },
        3: { cellWidth: 20 },
        4: { cellWidth: 25 },
        5: { cellWidth: 25 },
        6: formData.Format === "2" ? { cellWidth: 25 } : {},
        7: formData.Format === "2" ? { cellWidth: 25 } : {},
        8: formData.Format === "2" ? { cellWidth: 25 } : {},
      },
    });

    yPosition = doc.lastAutoTable.finalY + 10;

    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 102, 204);
    doc.text(`Grand Total: ${calculateGrandTotal()}`, pageWidth - margin, yPosition, { align: "right" });
    yPosition += 10;

    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text("Terms & Conditions", margin, yPosition);
    doc.setLineWidth(0.5);
    doc.setDrawColor(0, 102, 204);
    doc.line(margin, yPosition + 1, margin + 40, yPosition + 1);
    yPosition += 7;

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    const termsLines = doc.splitTextToSize(formData.Terms, pageWidth - 2 * margin);
    doc.text(termsLines, margin, yPosition);
    yPosition += termsLines.length * 5 + 10;

    doc.setFillColor(0, 102, 204);
    doc.rect(0, pageHeight - 15, pageWidth, 15, "F");
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text("Generated by Pragyavani Solutions", pageWidth / 2, pageHeight - 5, { align: "center" });

    doc.save(`Quotation_${formData.QuotationNo || "Draft"}.pdf`);
  };

  const validateForm = () => {
    const errors = [];
    if (!formData.CustomerName) errors.push("Customer Name is required");
    if (!formData.WorkLocation) errors.push("Work Location is required");
    if (!formData.WorkType) errors.push("Work Type is required");
    if (!formData.ContactNo || !/^[6-9]\d{9}$/.test(formData.ContactNo))
      errors.push("Contact Number must be 10 digits starting with 6-9");
    if (!formData.EmailId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.EmailId))
      errors.push("Invalid Email ID");

    items.forEach((item, index) => {
      if (!item.description) errors.push(`Item ${index + 1}: Description is required`);
      if (item.qty <= 0) errors.push(`Item ${index + 1}: Quantity must be greater than 0`);
      if (!item.unit) errors.push(`Item ${index + 1}: Unit is required`);
      if (formData.Format === "1" && item.price <= 0)
        errors.push(`Item ${index + 1}: Price must be greater than 0`);
      if (formData.Format === "2" && item.supply <= 0)
        errors.push(`Item ${index + 1}: Supply cost must be greater than 0`);
      if (formData.Format === "2" && item.installation <= 0)
        errors.push(`Item ${index + 1}: Installation cost must be greater than 0`);
    });

    return errors;
  };

  const handleSubmit = async e => {
    e.preventDefault();
    const errors = validateForm();
    if (errors.length > 0) {
      alert("Please fix the following errors:\n" + errors.join("\n"));
      return;
    }

    const payload = { ...formData, Items: items };
    console.log("Submitting payload:", payload);
    const itemsString = JSON.stringify(items);
    console.log("Items string length:", itemsString.length);
    if (itemsString.length > 2147483647) {
      alert("Items data too large for database!");
      return;
    }
    try {
      await axios.post("http://localhost:8005/quotation/addquotation", payload, {
        headers: {
          "Content-Type": "application/json",
          "User-Email": formData.CreatedBy,
        },
      });
      alert("BOQ Submitted Successfully!");
      navigate("/quotation");
    } catch (error) {
      console.error("Submission error:", error.response?.data || error.message);
      alert("Failed to submit BOQ: " + (error.response?.data?.message || error.message));
    }
  };

  return (
    <div className="quotation-form-container">
      {error && <div className="error-message">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label>Quotation Date:</label>
            <input
              type="text"
              name="QuotationDate"
              value={formData.QuotationDate}
              onChange={handleChange}
              readOnly
            />
          </div>
          <div className="form-group">
            <label>Quotation No:</label>
            <input
              type="text"
              name="QuotationNo"
              value={formData.QuotationNo}
              onChange={handleChange}
              readOnly
            />
          </div>
          <div className="form-group">
            <label>Customer Name:</label>
            <select
              name="CustomerName"
              value={formData.CustomerName}
              onChange={handleCustomerChange}
              required
            >
              <option value="">Select Customer</option>
              {customers.map(customer => (
                <option key={customer.id} value={customer.CustomerName}>
                  {customer.CustomerName}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Select Quotation:</label>
            <select
              name="QuotationNo"
              value={formData.QuotationNo}
              onChange={handleQuotationChange}
              disabled={!customerQuotations.length}
            >
              <option value="">Select Quotation (or New)</option>
              {customerQuotations.map(quotation => (
                <option key={quotation.QuotationNo} value={quotation.QuotationNo}>
                  {quotation.QuotationNo}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Contact Details:</label>
            <input
              type="text"
              name="ContactDetails"
              value={formData.ContactDetails}
              onChange={handleChange}
            />
          </div>
          <div className="form-group">
            <label>Email ID:</label>
            <input
              type="email"
              name="EmailId"
              value={formData.EmailId}
              onChange={handleChange}
            />
          </div>
          <div className="form-group">
            <label>Contact No:</label>
            <input
              type="text"
              name="ContactNo"
              value={formData.ContactNo}
              onChange={handleChange}
            />
          </div>
          <div className="form-group">
            <label>Work Location:</label>
            <input
              type="text"
              name="WorkLocation"
              value={formData.WorkLocation}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label>Work Type:</label>
            <input
              type="text"
              name="WorkType"
              value={formData.WorkType}
              onChange={handleChange}
              placeholder="Enter work type"
              required
            />
          </div>
          <div className="form-group">
            <label>Select BOQ Format:</label>
            <select name="Format" value={formData.Format} onChange={handleChange}>
              <option value="1">Format 1</option>
              <option value="2">Format 2</option>
            </select>
          </div>
          <div className="form-group">
            <label>Terms & Conditions:</label>
            <textarea name="Terms" value={formData.Terms} onChange={handleChange} rows="6" />
          </div>
          <input type="hidden" name="CreatedBy" value={formData.CreatedBy} />
        </div>

        <h3>Items</h3>
        <table>
          <thead>
            <tr>
              <th>S.No</th>
              <th>Description</th>
              <th>Qty</th>
              <th>Unit</th>
              {formData.Format === "1" ? (
                <>
                  <th>Price</th>
                  <th>Total</th>
                </>
              ) : (
                <>
                  <th>Supply</th>
                  <th>Installation</th>
                  <th>Total Supply</th>
                  <th>Total Installation</th>
                  <th>Total</th>
                </>
              )}
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={item.id}>
                <td>{index + 1}</td>
                <td>
                  <input
                    type="text"
                    value={item.description}
                    onChange={e => handleItemChange(index, "description", e.target.value)}
                    required
                  />
                </td>
                <td>
                  <input
                    type="number"
                    value={item.qty}
                    onChange={e => handleItemChange(index, "qty", e.target.value)}
                    required
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={item.unit}
                    onChange={e => handleItemChange(index, "unit", e.target.value)}
                    required
                  />
                </td>
                {formData.Format === "1" ? (
                  <>
                    <td>
                      <input
                        type="number"
                        value={item.price}
                        onChange={e => handleItemChange(index, "price", e.target.value)}
                        required
                      />
                    </td>
                    <td>{item.total}</td>
                  </>
                ) : (
                  <>
                    <td>
                      <input
                        type="number"
                        value={item.supply}
                        onChange={e => handleItemChange(index, "supply", e.target.value)}
                        required
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        value={item.installation}
                        onChange={e => handleItemChange(index, "installation", e.target.value)}
                        required
                      />
                    </td>
                    <td>{item.totalSupply}</td>
                    <td>{item.totalInstallation}</td>
                    <td>{item.total}</td>
                  </>
                )}
                <td>
                  <button type="button" onClick={() => removeItem(index)}>
                    X
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="grand-total">
          <h3>Grand Total: {calculateGrandTotal()}</h3>
        </div>

        <div className="button-group">
          <button type="button" onClick={addItem}>+ Add Item</button>
          <button type="submit">Submit BOQ</button>
          <button type="button" onClick={handleDownloadPDF}>Download as PDF</button>
          <button type="button" onClick={() => navigate("/quotation")}>Cancel</button>
        </div>
      </form>
    </div>
  );
};

export default QuotationForm;