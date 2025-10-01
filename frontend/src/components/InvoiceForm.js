import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import logo from "../assets/logo.png";
import "../css/InvoiceForm.css";

const InvoiceForm = () => {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState([]);
  const [customerInvoices, setCustomerInvoices] = useState([]);
  const [projects, setProjects] = useState([]);
  const [boqNumbers, setBoqNumbers] = useState([]);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    invoiceNo: "",
    invoiceDate: "",
    customer: "",
    shippingAddress: "",
    email: "",
    contact: "",
    orderNo: "",
    projectId: "PROJ001", // Dummy projectId
    boqNo: "BOQ001", // Dummy boqNo
    materialDetails: "",
    invoiceFormat: "Standard",
    terms: `1. GST 18% is excluded in all above prices.
2. Extra Work beyond the BOQ will be chargeable.
3. Accessories/Running Meter/On Actual will be as per actual, will be confirm by your POC/DC's.
4. Wireless microphone will not be communicate if concrete blockage is there.
5. 50% advance along with the PO rest 50% after work submission.
6. Response time:
   * On most urgent emergency calls.
   * 12 hours - On Urgent break down calls.
   * Regular maintenance calls - 24-48 hours response time.`,
    CreatedBy: localStorage.getItem("userEmail") || "",
  });

  const [items, setItems] = useState([
    {
      id: 1,
      description: "1500W Amplifier - Model: SPA15,000",
      qty: 1,
      unit: "Nos.",
      price: 3000,
      hsnSac: "997331",
      cgstPercent: 9,
      cgstAmount: 270,
      sgstPercent: 9,
      sgstAmount: 270,
      total: 3000,
    },
  ]);

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const response = await axios.get("http://localhost:8005/customer/getAll");
        console.log("Fetch Customers Response:", response.data);
        if (!response.data.Success) {
          throw new Error(response.data.Message || "Failed to fetch customers");
        }
        const customerData = (response.data.Data || []).map((customer) => ({
          ...customer,
          ContactNumber: customer.ContactNo,
        }));
        setCustomers(customerData);
      } catch (error) {
        console.error("Error fetching customers:", error);
        setError(`Failed to fetch customers: ${error.message}`);
        const mockCustomers = [
          {
            id: "1",
            CustomerName: "John Doe",
            EmailId: "john.doe@example.com",
            ContactNumber: "9876543210",
            CustomerAddress: "123 Main St, City",
          },
        ];
        setCustomers(mockCustomers);
      }
    };

    const fetchProjects = async () => {
      try {
        const response = await axios.get("http://localhost:8005/project/getAll");
        console.log("Fetch Projects Response:", response.data);
        if (!response.data.Success) {
          throw new Error(response.data.Message || "Failed to fetch projects");
        }
        // Handle different possible response structures
        let projectsData = [];
        if (Array.isArray(response.data.Data)) {
          projectsData = response.data.Data;
        } else if (Array.isArray(response.data)) {
          projectsData = response.data; // Handle case where response.data is an array directly
        } else {
          throw new Error("Unexpected projects response format");
        }
        // Ensure project objects have an 'id' field; map projectId to id if necessary
        const normalizedProjects = projectsData.map(project => ({
          ...project,
          id: project.id || project.projectId || project._id, // Map projectId or _id to id
          projectName: project.projectName || project.name || `Project ${project.id || project.projectId || project._id}`, // Fallback project name
        }));
        setProjects(normalizedProjects);
      } catch (error) {
        console.error("Error fetching projects:", error);
        setError(`Failed to fetch projects: ${error.message}`);
      }
    };

    const fetchBoqNumbers = async () => {
      try {
        const response = await axios.get("http://localhost:8005/boq/getAll");
        console.log("Fetch BOQ Numbers Response:", response.data);
        if (!response.data.Success) {
          throw new Error(response.data.Message || "Failed to fetch BOQ numbers");
        }
        setBoqNumbers(response.data.Data || []);
      } catch (error) {
        console.error("Error fetching BOQ numbers:", error);
        setError(`Failed to fetch BOQ numbers: ${error.message}`);
      }
    };

    const fetchLatestInvoiceNo = async () => {
      try {
        const response = await axios.get("http://localhost:8005/invoice/latestInvoiceNo");
        console.log("Fetch Latest InvoiceNo Response:", response.data);
        const latestInvoiceNo = response.data.latestInvoiceNo;
        if (!latestInvoiceNo) {
          setFormData((prev) => ({ ...prev, invoiceNo: "INV0001" }));
        } else {
          const numberPart = parseInt(latestInvoiceNo.replace("INV", ""), 10);
          const nextNumber = numberPart + 1;
          const nextInvoiceNo = `INV${nextNumber.toString().padStart(4, "0")}`;
          setFormData((prev) => ({ ...prev, invoiceNo: nextInvoiceNo }));
        }
      } catch (error) {
        console.error("Error fetching latest invoice number:", error);
        setFormData((prev) => ({ ...prev, invoiceNo: "INV0001" }));
        setError(`Failed to fetch latest invoice number: ${error.message}`);
      }
    };

    const today = new Date();
    const formattedDate = `${today.getDate().toString().padStart(2, "0")}/${(today.getMonth() + 1)
      .toString()
      .padStart(2, "0")}/${today.getFullYear()}`;
    setFormData((prev) => ({ ...prev, invoiceDate: formattedDate }));

    fetchCustomers();
    fetchProjects();
    fetchBoqNumbers();
    fetchLatestInvoiceNo();
  }, []);

  const calculatedItems = useMemo(() => {
    return items.map((item) => {
      const total = item.price * item.qty;
      const cgstAmount = (total * (item.cgstPercent || 9)) / 100;
      const sgstAmount = (total * (item.sgstPercent || 9)) / 100;
      return {
        ...item,
        cgstAmount,
        sgstAmount,
        total,
      };
    });
  }, [items]);

  useEffect(() => {
    setItems((prevItems) => {
      if (JSON.stringify(prevItems) !== JSON.stringify(calculatedItems)) {
        return calculatedItems;
      }
      return prevItems;
    });
  }, [calculatedItems]);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const validateFormData = () => {
    const errors = [];
    if (!formData.customer) errors.push("Customer Name is required");
    if (!formData.shippingAddress) errors.push("Shipping Address is required");
    if (!formData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email))
      errors.push("Valid Email is required");
    if (!formData.contact || !/^[6-9]\d{9}$/.test(formData.contact))
      errors.push("Contact Number must be 10 digits starting with 6-9");
    if (!formData.orderNo) errors.push("Order Number is required");
    if (!formData.projectId) errors.push("Project ID is required");
    if (!formData.boqNo) errors.push("BOQ Number is required");
    if (!formData.materialDetails) errors.push("Material Details is required");
    if (!formData.invoiceFormat) errors.push("Invoice Format is required");

    items.forEach((item, index) => {
      if (!item.description) errors.push(`Item ${index + 1}: Description is required`);
      if (item.qty <= 0) errors.push(`Item ${index + 1}: Quantity must be greater than 0`);
      if (!item.unit) errors.push(`Item ${index + 1}: Unit is required`);
      if (item.price <= 0) errors.push(`Item ${index + 1}: Price must be greater than 0`);
      if (!item.hsnSac) errors.push(`Item ${index + 1}: HSN/SAC code is required`);
      if (item.cgstPercent < 0) errors.push(`Item ${index + 1}: CGST % must be non-negative`);
      if (item.sgstPercent < 0) errors.push(`Item ${index + 1}: SGST % must be non-negative`);
    });

    if (errors.length > 0) {
      alert("Please fix the following errors:\n" + errors.join("\n"));
      return false;
    }
    return true;
  };

  const handleCustomerChange = async (e) => {
    const customerName = e.target.value;
    const selectedCustomer = customers.find((c) => c.CustomerName === customerName);
    if (selectedCustomer) {
      setFormData({
        ...formData,
        customer: selectedCustomer.CustomerName,
        shippingAddress: selectedCustomer.CustomerAddress || "",
        email: selectedCustomer.EmailId || "",
        contact: selectedCustomer.ContactNumber || "",
      });

      try {
        const response = await axios.get(`http://localhost:8005/invoice/customer/${customerName}`);
        console.log("Fetch Customer Invoices Response:", response.data);
        if (!response.data.Success) {
          throw new Error(response.data.Message || "Failed to fetch invoices");
        }
        const invoices = response.data.Data || [];
        setCustomerInvoices(invoices);
        if (invoices.length > 0) {
          const latestInvoice = invoices[invoices.length - 1];
          setFormData((prev) => ({
            ...prev,
            terms: latestInvoice.terms || prev.terms,
            invoiceFormat: latestInvoice.invoiceFormat || prev.invoiceFormat,
            orderNo: latestInvoice.orderNo || "",
            projectId: latestInvoice.projectId || "PROJ001", // Fallback to dummy projectId
            boqNo: latestInvoice.boqNo || "BOQ001", // Fallback to dummy boqNo
          }));
          setItems(latestInvoice.items || items);
        }
      } catch (error) {
        console.error("Error fetching invoices:", error);
        setCustomerInvoices([]);
        setError(`Failed to fetch customer invoices: ${error.message}`);
      }
    } else {
      setFormData({
        ...formData,
        customer: "",
        shippingAddress: "",
        email: "",
        contact: "",
        orderNo: "",
        projectId: "PROJ001", // Reset to dummy projectId
        boqNo: "BOQ001", // Reset to dummy boqNo
      });
      setCustomerInvoices([]);
    }
  };

  const handleInvoiceChange = (e) => {
    const selectedInvoiceNo = e.target.value;
    if (selectedInvoiceNo === "") {
      const today = new Date();
      const formattedDate = `${today.getDate().toString().padStart(2, "0")}/${(today.getMonth() + 1)
        .toString()
        .padStart(2, "0")}/${today.getFullYear()}`;
      setFormData((prev) => ({
        ...prev,
        invoiceNo: prev.invoiceNo,
        invoiceDate: formattedDate,
        terms: prev.terms,
        invoiceFormat: "Standard",
        orderNo: "",
        projectId: "PROJ001", // Reset to dummy projectId
        boqNo: "BOQ001", // Reset to dummy boqNo
      }));
      setItems([
        {
          id: 1,
          description: "1500W Amplifier - Model: SPA15,000",
          qty: 1,
          unit: "Nos.",
          price: 3000,
          hsnSac: "997331",
          cgstPercent: 9,
          cgstAmount: 270,
          sgstPercent: 9,
          sgstAmount: 270,
          total: 3000,
        },
      ]);
    } else {
      const selectedInvoice = customerInvoices.find((i) => i.invoiceNo === selectedInvoiceNo);
      if (selectedInvoice) {
        setFormData({
          ...formData,
          invoiceNo: selectedInvoice.invoiceNo,
          invoiceDate: selectedInvoice.invoiceDate,
          shippingAddress: selectedInvoice.shippingAddress || "",
          email: selectedInvoice.email || "",
          contact: selectedInvoice.contact || "",
          materialDetails: selectedInvoice.materialDetails || "",
          terms: selectedInvoice.terms || formData.terms,
          invoiceFormat: selectedInvoice.invoiceFormat || formData.invoiceFormat,
          orderNo: selectedInvoice.orderNo || "",
          projectId: selectedInvoice.projectId || "PROJ001", // Fallback to dummy projectId
          boqNo: selectedInvoice.boqNo || "BOQ001", // Fallback to dummy boqNo
        });
        setItems(selectedInvoice.items || items);
      }
    }
  };

  const handleItemChange = (index, field, value) => {
    const updatedItems = [...items];
    updatedItems[index][field] =
      field === "qty" || field === "price" || field === "cgstPercent" || field === "sgstPercent"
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
        hsnSac: "997331",
        cgstPercent: 9,
        cgstAmount: 0,
        sgstPercent: 9,
        sgstAmount: 0,
        total: 0,
      },
    ]);
  };

  const removeItem = (index) => {
    const updatedItems = items.filter((_, i) => i !== index);
    setItems(updatedItems);
  };

  const calculateGrandTotal = () => {
    return items.reduce((sum, item) => sum + item.total + (item.cgstAmount || 0) + (item.sgstAmount || 0), 0);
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
    doc.text("INVOICE", pageWidth / 2, yPosition + 5, { align: "center" });
    yPosition += 15;

    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.setFont("helvetica", "normal");
    const leftColumnX = margin;
    const rightColumnX = pageWidth / 2 + 5;

    doc.text(`Invoice No: ${formData.invoiceNo}`, leftColumnX, yPosition);
    doc.text(`Date: ${formData.invoiceDate}`, rightColumnX, yPosition);
    yPosition += 7;

    doc.text(`Order No: ${formData.orderNo}`, leftColumnX, yPosition);
    doc.text(`Project ID: ${formData.projectId}`, rightColumnX, yPosition);
    yPosition += 7;

    doc.text(`BOQ No: ${formData.boqNo}`, leftColumnX, yPosition);
    doc.text(`Customer: ${formData.customer}`, rightColumnX, yPosition);
    yPosition += 7;

    doc.text(`Shipping Address: ${formData.shippingAddress}`, leftColumnX, yPosition);
    doc.text(`Email: ${formData.email}`, rightColumnX, yPosition);
    yPosition += 7;

    doc.text(`Contact No: ${formData.contact}`, leftColumnX, yPosition + 7);
    yPosition += 7;

    doc.setFont("helvetica", "bold");
    doc.text(`Invoice Format: ${formData.invoiceFormat}`, pageWidth / 2, yPosition + 5, { align: "center" });
    yPosition += 15;

    autoTable(doc, {
      startY: yPosition,
      head: [
        ["S.No", "Description", "HSN/SAC", "Qty", "Unit", "Price", "CGST %", "CGST Amt", "SGST %", "SGST Amt", "Total"],
      ],
      body: items.map((item, index) => [
        index + 1,
        item.description,
        item.hsnSac,
        item.qty,
        item.unit,
        item.price,
        item.cgstPercent,
        item.cgstAmount.toFixed(2),
        item.sgstPercent,
        item.sgstAmount.toFixed(2),
        item.total.toFixed(2),
      ]),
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
        1: { cellWidth: 40 },
        2: { cellWidth: 20 },
        3: { cellWidth: 15 },
        4: { cellWidth: 15 },
        5: { cellWidth: 20 },
        6: { cellWidth: 15 },
        7: { cellWidth: 20 },
        8: { cellWidth: 15 },
        9: { cellWidth: 20 },
        10: { cellWidth: 25 },
      },
    });

    yPosition = doc.lastAutoTable.finalY + 10;

    const subTotal = items.reduce((sum, item) => sum + item.total, 0);
    const cgstTotal = items.reduce((sum, item) => sum + (item.cgstAmount || 0), 0);
    const sgstTotal = items.reduce((sum, item) => sum + (item.sgstAmount || 0), 0);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Sub Total: ${subTotal.toFixed(2)}`, pageWidth - margin - 60, yPosition);
    yPosition += 5;
    doc.text(`CGST (9%): ${cgstTotal.toFixed(2)}`, pageWidth - margin - 60, yPosition);
    yPosition += 5;
    doc.text(`SGST (9%): ${sgstTotal.toFixed(2)}`, pageWidth - margin - 60, yPosition);
    yPosition += 5;
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 102, 204);
    doc.text(`Grand Total: ${calculateGrandTotal().toFixed(2)}`, pageWidth - margin - 60, yPosition);
    yPosition += 10;

    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text("Material Details", margin, yPosition);
    doc.setLineWidth(0.5);
    doc.setDrawColor(0, 102, 204);
    doc.line(margin, yPosition + 1, margin + 40, yPosition + 1);
    yPosition += 7;

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    const materialDetailsLines = doc.splitTextToSize(formData.materialDetails || "N/A", pageWidth - 2 * margin);
    doc.text(materialDetailsLines, margin, yPosition);
    yPosition += materialDetailsLines.length * 5 + 10;

    doc.setFontSize(12);
    doc.setTextColor(0, 0, 0);
    doc.text("Terms & Conditions", margin, yPosition);
    doc.setLineWidth(0.5);
    doc.setDrawColor(0, 102, 204);
    doc.line(margin, yPosition + 1, margin + 40, yPosition + 1);
    yPosition += 7;

    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    const termsLines = doc.splitTextToSize(formData.terms, pageWidth - 2 * margin);
    doc.text(termsLines, margin, yPosition);
    yPosition += termsLines.length * 5 + 10;

    doc.setFillColor(0, 102, 204);
    doc.rect(0, pageHeight - 15, pageWidth, 15, "F");
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text("Generated by Pragyavani Solutions", pageWidth / 2, pageHeight - 5, { align: "center" });

    doc.save(`Invoice_${formData.invoiceNo || "Draft"}.pdf`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateFormData()) {
      return;
    }
    const adjustedItems = items.map((item) => ({
      description: item.description,
      qty: item.qty,
      unit: item.unit,
      price: item.price,
      hsnSac: item.hsnSac || "997331",
      cgstPercent: item.cgstPercent || 9,
      cgstAmount: item.cgstAmount || 0,
      sgstPercent: item.sgstPercent || 9,
      sgstAmount: item.sgstAmount || 0,
      total: item.total,
    }));
    const payload = {
      ...formData,
      items: adjustedItems,
      invoiceDate: formData.invoiceDate.split("/").reverse().join("-"),
    };
    try {
      const response = await axios.post("http://localhost:8005/invoice/addInvoice", payload, {
        headers: {
          "Content-Type": "application/json",
          "User-Email": formData.CreatedBy,
        },
      });
      console.log("Submit Invoice Response:", response.data);
      alert("Invoice Submitted Successfully!");
      navigate("/invoices");
    } catch (error) {
      console.error("Submission error:", error.response?.data || error.message);
      setError(`Failed to submit invoice: ${error.response?.data?.message || error.message}`);
    }
  };

  return (
    <div className="invoice-form-container">
      {error && <div className="error-message">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label>
              Invoice Date:<span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="invoiceDate"
              value={formData.invoiceDate}
              onChange={handleChange}
              readOnly
              disabled
            />
          </div>
          <div className="form-group">
            <label>
              Invoice No:<span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="invoiceNo"
              value={formData.invoiceNo}
              onChange={handleChange}
              readOnly
              disabled
            />
          </div>
          <div className="form-group">
            <label>
              Order No:<span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="orderNo"
              value={formData.orderNo}
              onChange={handleChange}
              required
              placeholder="Enter Order Number"
            />
          </div>
          <div className="form-group">
            <label>
              Project ID:<span className="required-asterisk">*</span>
            </label>
            <select
              name="projectId"
              value={formData.projectId}
              onChange={handleChange}
              required
            >
              <option value="">Select Project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.projectName || project.id}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>
              BOQ No:<span className="required-asterisk">*</span>
            </label>
            <select
              name="boqNo"
              value={formData.boqNo}
              onChange={handleChange}
              required
            >
              <option value="">Select BOQ No</option>
              {boqNumbers.map((boq) => (
                <option key={boq.id} value={boq.boqNo}>
                  {boq.boqNo}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>
              Customer Name:<span className="required-asterisk">*</span>
            </label>
            <select
              name="customer"
              value={formData.customer}
              onChange={handleCustomerChange}
              required
            >
              <option value="">Select Customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.CustomerName}>
                  {customer.CustomerName}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Select Invoice:</label>
            <select
              name="invoiceNo"
              value={formData.invoiceNo}
              onChange={handleInvoiceChange}
              disabled={!customerInvoices.length}
            >
              <option value="">Select Invoice (or New)</option>
              {customerInvoices.map((invoice) => (
                <option key={invoice.invoiceNo} value={invoice.invoiceNo}>
                  {invoice.invoiceNo}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>
              Shipping Address:<span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="shippingAddress"
              value={formData.shippingAddress}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label>
              Email:<span className="required-asterisk">*</span>
            </label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label>
              Contact No:<span className="required-asterisk">*</span>
            </label>
            <input
              type="text"
              name="contact"
              value={formData.contact}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label>
              Material Details:<span className="required-asterisk">*</span>
            </label>
            <textarea
              name="materialDetails"
              value={formData.materialDetails}
              onChange={handleChange}
              rows="4"
              required
            />
          </div>
          <div className="form-group">
            <label>
              Invoice Format:<span className="required-asterisk">*</span>
            </label>
            <select
              name="invoiceFormat"
              value={formData.invoiceFormat}
              onChange={handleChange}
              required
            >
              <option value="Standard">Standard</option>
              <option value="Detailed">Detailed</option>
              <option value="Custom">Custom</option>
            </select>
          </div>
          <div className="form-group">
            <label>Terms & Conditions:</label>
            <textarea
              name="terms"
              value={formData.terms}
              onChange={handleChange}
              rows="6"
            />
          </div>
          <input type="hidden" name="CreatedBy" value={formData.CreatedBy} />
        </div>

        <h3>Items</h3>
        <table>
          <thead>
            <tr>
              <th>S.No</th>
              <th>Description</th>
              <th>HSN/SAC</th>
              <th>Qty</th>
              <th>Unit</th>
              <th>Price</th>
              <th>CGST %</th>
              <th>CGST Amt</th>
              <th>SGST %</th>
              <th>SGST Amt</th>
              <th>Total</th>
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
                    onChange={(e) => handleItemChange(index, "description", e.target.value)}
                    required
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={item.hsnSac}
                    onChange={(e) => handleItemChange(index, "hsnSac", e.target.value)}
                    required
                  />
                </td>
                <td>
                  <input
                    type="number"
                    value={item.qty}
                    onChange={(e) => handleItemChange(index, "qty", e.target.value)}
                    required
                  />
                </td>
                <td>
                  <input
                    type="text"
                    value={item.unit}
                    onChange={(e) => handleItemChange(index, "unit", e.target.value)}
                    required
                  />
                </td>
                <td>
                  <input
                    type="number"
                    value={item.price}
                    onChange={(e) => handleItemChange(index, "price", e.target.value)}
                    required
                  />
                </td>
                <td>
                  <input
                    type="number"
                    value={item.cgstPercent}
                    onChange={(e) => handleItemChange(index, "cgstPercent", e.target.value)}
                    required
                  />
                </td>
                <td>{item.cgstAmount.toFixed(2)}</td>
                <td>
                  <input
                    type="number"
                    value={item.sgstPercent}
                    onChange={(e) => handleItemChange(index, "sgstPercent", e.target.value)}
                    required
                  />
                </td>
                <td>{item.sgstAmount.toFixed(2)}</td>
                <td>{item.total.toFixed(2)}</td>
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
          <h3>Grand Total: {calculateGrandTotal().toFixed(2)}</h3>
        </div>

        <div className="button-group">
          <button type="button" onClick={addItem}>+ Add Item</button>
          <button type="submit">Submit Invoice</button>
          <button type="button" onClick={handleDownloadPDF}>Download as PDF</button>
          <button type="button" onClick={() => navigate("/invoices")}>Cancel</button>
        </div>
      </form>
    </div>
  );
};

export default InvoiceForm;