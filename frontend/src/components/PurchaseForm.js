import React, { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import logo from "../assets/logo.png";
import "../css/PurchaseForm.css"


const PurchaseForm = () => {
  const navigate = useNavigate();
  const [vendors, setVendors] = useState([]);
  const [formData, setFormData] = useState({
    QuotationNo: "",
    QuotationDate: "",
    VendorName: "",
    EmailId: "",
    ContactNo: "",
    DeliveryAddress: "",
    MaterialWorkDetails: "",
    Terms:
      "1. GST 18% is excluded in all above prices.\n2. Extra Work beyond the BOQ will be chargeable.\n3. Accessories/Running Meter/On Actual will be as per actual, will be confirm by your POC/DC's.\n4. Wireless microphone will not be communicate if concrete blockage is there.\n5. 50% advance along with the PO rest 50% after work completion.\n6. Response time:\n   * On most urgent emergency calls.\n   * 12 hours - On Urgent break down calls.\n   * Regular maintenance calls - 24-48 hours response time.",
    Format: "1",
    CreatedBy: localStorage.getItem('userEmail') || '',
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
    const fetchVendors = async () => {
      try {
        const response = await axios.get("      http://localhost:8005/vendor/getAll");
        setVendors(response.data.data || []);
      } catch (error) {
        console.error("Error fetching vendors:", error);
        alert("Failed to load vendors: " + (error.response?.data?.message || error.message));
      }
    };

    const fetchLatestQuotationNo = async () => {
      try {
        const response = await axios.get("      http://localhost:8005/quotation/latestQuotationNo");
        const latestQuotationNo = response.data.latestQuotationNo;

        if (!latestQuotationNo) {
          setFormData((prev) => ({ ...prev, QuotationNo: "PS0001" }));
        } else {
          const numberPart = parseInt(latestQuotationNo.replace("PS", ""), 10);
          const nextNumber = numberPart + 1;
          const nextQuotationNo = `PS${nextNumber.toString().padStart(4, "0")}`;
          setFormData((prev) => ({ ...prev, QuotationNo: nextQuotationNo }));
        }
      } catch (error) {
        console.error("Error fetching latest quotation number:", error);
        setFormData((prev) => ({ ...prev, QuotationNo: "PS0001" }));
      }
    };

    const today = new Date();
    const formattedDate = `${today.getFullYear()}-${(today.getMonth() + 1)
      .toString()
      .padStart(2, "0")}-${today.getDate().toString().padStart(2, "0")}`;
    setFormData((prev) => ({ ...prev, QuotationDate: formattedDate }));

    fetchVendors();
    fetchLatestQuotationNo();
  }, []);

  const calculatedItems = useMemo(() => {
    return items.map((item) => ({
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
    setItems((prevItems) => {
      if (JSON.stringify(prevItems) !== JSON.stringify(calculatedItems)) {
        return calculatedItems;
      }
      return prevItems;
    });
  }, [calculatedItems]);

  const handleVendorChange = (e) => {
    const vendorName = e.target.value;
    const selectedVendor = vendors.find((v) => v.VendorName === vendorName);
    if (selectedVendor) {
      setFormData({
        ...formData,
        VendorName: selectedVendor.VendorName,
        EmailId: selectedVendor.EmailId || "",
        ContactNo: selectedVendor.ContactNo || "",
        DeliveryAddress: selectedVendor.VendorAddress || "",
        MaterialWorkDetails: selectedVendor.WorkType || "",
      });
    } else {
      setFormData({
        ...formData,
        VendorName: "",
        EmailId: "",
        ContactNo: "",
        DeliveryAddress: "",
        MaterialWorkDetails: "",
      });
    }
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleItemChange = (index, field, value) => {
    const updatedItems = [...items];
    updatedItems[index][field] =
      field === "qty" || field === "price" || field === "supply" || field === "installation"
        ? Number(value) || 0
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

  const removeItem = (index) => {
    const updatedItems = items.filter((_, i) => i !== index);
    setItems(updatedItems);
  };

  const calculateGrandTotal = () => {
    return items.reduce((sum, item) => sum + item.total, 0).toFixed(2);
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

    doc.text(`PO No: ${formData.QuotationNo}`, leftColumnX, yPosition);
    doc.text(`PO Date: ${formData.QuotationDate}`, rightColumnX, yPosition);
    yPosition += 7;

    doc.text(`Vendor Name: ${formData.VendorName || "N/A"}`, leftColumnX, yPosition);
    doc.text(`Email: ${formData.EmailId || "N/A"}`, rightColumnX, yPosition);
    yPosition += 7;

    doc.text(`Contact No: ${formData.ContactNo || "N/A"}`, leftColumnX, yPosition);
    yPosition += 7;

    doc.text(`Material/Work Details: ${formData.MaterialWorkDetails || "N/A"}`, leftColumnX, yPosition);
    yPosition += 7;

    doc.setFont("helvetica", "bold");
    doc.text(`Delivery Address: ${formData.DeliveryAddress || "N/A"}`, pageWidth / 2, yPosition + 5, { align: "center" });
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
          return [
            index + 1,
            item.description || "N/A",
            item.qty || 0,
            item.unit || "N/A",
            item.price || 0,
            item.total || 0,
          ];
        } else {
          return [
            index + 1,
            item.description || "N/A",
            item.qty || 0,
            item.unit || "N/A",
            item.supply || 0,
            item.installation || 0,
            item.totalSupply || 0,
            item.totalInstallation || 0,
            item.total || 0,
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
    const termsLines = doc.splitTextToSize(formData.Terms || "", pageWidth - 2 * margin);
    doc.text(termsLines, margin, yPosition);
    yPosition += termsLines.length * 5 + 10;

    doc.setFillColor(0, 102, 204);
    doc.rect(0, pageHeight - 15, pageWidth, 15, "F");
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text("Generated by Pragyavani Solutions", pageWidth / 2, pageHeight - 5, { align: "center" });

    doc.save(`Quotation_${formData.QuotationNo || "Draft"}.pdf`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.QuotationNo || !formData.VendorName || !formData.DeliveryAddress || !formData.MaterialWorkDetails) {
      alert("Please fill in all required fields: PO No, Vendor Name, Delivery Address, and Material/Work Details");
      return;
    }
    if (items.length === 0 || items.some(item => !item.description || item.qty <= 0 || !item.unit)) {
      alert("Please add at least one valid item with description, quantity, and unit");
      return;
    }
    const payload = {
      ...formData,
      Items: items,
    };
    console.log("Submitting payload:", payload);
    try {
      const response = await axios.post("      http://localhost:8005/quotation/addquotation", payload, {
        headers: {
          'User-Email': formData.CreatedBy,
          'Content-Type': 'application/json',
        },
      });
      alert("BOQ Submitted Successfully!");
      navigate("/quotation");
    } catch (error) {
      console.error("Submission error:", error.response?.data || error);
      alert("Failed to submit BOQ: " + (error.response?.data?.message || error.message));
    }
  };

  return (
    <div className="quotation-form-container">
      <h2>New Purchase</h2>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label>PO Date:</label>
            <input
              type="text"
              name="QuotationDate"
              value={formData.QuotationDate}
              onChange={handleChange}
              readOnly
            />
          </div>
          <div className="form-group">
            <label>PO No:</label>
            <input
              type="text"
              name="QuotationNo"
              value={formData.QuotationNo}
              onChange={handleChange}
              readOnly
            />
          </div>
          <div className="form-group">
            <label>Vendor Name:</label>
            <select
              name="VendorName"
              value={formData.VendorName}
              onChange={handleVendorChange}
              required
            >
              <option value="">Select Vendor</option>
              {vendors.map((vendor) => (
                <option key={vendor.id} value={vendor.VendorName}>
                  {vendor.VendorName}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Email ID:</label>
            <input
              type="email"
              name="EmailId"
              value={formData.EmailId}
              onChange={handleChange}
              readOnly
            />
          </div>
          <div className="form-group">
            <label>Contact No:</label>
            <input
              type="text"
              name="ContactNo"
              value={formData.ContactNo}
              onChange={handleChange}
              readOnly
            />
          </div>
          <div className="form-group">
            <label>Delivery Address:</label>
            <input
              type="text"
              name="DeliveryAddress"
              value={formData.DeliveryAddress}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label>Material/Work Details:</label>
            <input
              type="text"
              name="MaterialWorkDetails"
              value={formData.MaterialWorkDetails}
              onChange={handleChange}
              placeholder="Enter material/work details"
              required
            />
          </div>
          <div className="form-group">
            <label>Select BOQ Format:</label>
            <select name="Format" value={formData.Format} onChange={handleChange}>
              <option value="1">Format 1 (Price)</option>
              <option value="2">Format 2 (Supply & Installation)</option>
            </select>
          </div>
          <div className="form-group">
            <label>Terms & Conditions:</label>
            <textarea name="Terms" value={formData.Terms} onChange={handleChange} rows="6" />
          </div>
          <input
            type="hidden"
            name="CreatedBy"
            value={formData.CreatedBy}
          />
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
                    onChange={(e) => handleItemChange(index, "description", e.target.value)}
                    required
                  />
                </td>
                <td>
                  <input
                    type="number"
                    value={item.qty}
                    onChange={(e) => handleItemChange(index, "qty", e.target.value)}
                    min="0"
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
                {formData.Format === "1" ? (
                  <>
                    <td>
                      <input
                        type="number"
                        value={item.price}
                        onChange={(e) => handleItemChange(index, "price", e.target.value)}
                        min="0"
                        required
                      />
                    </td>
                    <td>{item.total.toFixed(2)}</td>
                  </>
                ) : (
                  <>
                    <td>
                      <input
                        type="number"
                        value={item.supply}
                        onChange={(e) => handleItemChange(index, "supply", e.target.value)}
                        min="0"
                        required
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        value={item.installation}
                        onChange={(e) => handleItemChange(index, "installation", e.target.value)}
                        min="0"
                        required
                      />
                    </td>
                    <td>{item.totalSupply.toFixed(2)}</td>
                    <td>{item.totalInstallation.toFixed(2)}</td>
                    <td>{item.total.toFixed(2)}</td>
                  </>
                )}
                <td>
                  <button type="button" onClick={() => removeItem(index)}>X</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="grand-total">
          <h3>Grand Total: {calculateGrandTotal()}</h3>
        </div>

        <div className="form-buttons">
          <button type="button" onClick={addItem}>+ Add Item</button>
          <button type="submit">Submit BOQ</button>
          <button type="button" onClick={handleDownloadPDF}>Download as PDF</button>
          <button type="button" onClick={() => navigate("/purchase")}>Cancel</button>
        </div>
      </form>
    </div>
  );
};

export default PurchaseForm;