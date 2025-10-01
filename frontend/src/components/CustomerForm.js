import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "../css/Customerform.css";

const CustomerForm = () => {
  const navigate = useNavigate();
  const [customer, setCustomer] = useState({
    CustomerName: "",
    CustomerAddress: "",
    POCName: "",
    ContactNumber: "",
    EmailId: "",
    GSTNumber: "",
    createdBy: localStorage.getItem("userEmail") || "",
  });
  const [errors, setErrors] = useState({});

  // Validation patterns
  const contactNumberPattern = /^[6-9]\d{9}$/; // 10 digits starting with 6-9
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // Basic email format
  const gstPattern = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/; // GST number format

  const validate = () => {
    let tempErrors = {};
    if (!customer.CustomerName) tempErrors.CustomerName = "Customer Name is required";
    if (!customer.CustomerAddress) tempErrors.CustomerAddress = "Customer Address is required";
    if (!customer.POCName) tempErrors.POCName = "POC Name is required";
    if (!contactNumberPattern.test(customer.ContactNumber))
      tempErrors.ContactNumber = "Contact Number must be 10 digits starting with 6-9";
    if (!emailPattern.test(customer.EmailId)) tempErrors.EmailId = "Invalid Email ID";
    if (customer.GSTNumber && !gstPattern.test(customer.GSTNumber))
      tempErrors.GSTNumber = "Invalid GST Number";

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleChange = (e) => {
    setCustomer({ ...customer, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    try {
      const response = await axios.post(
        "http://localhost:8005/customer/addcustomer",
        customer,
        {
          headers: {
            "Content-Type": "application/json",
            "User-Email": customer.createdBy,
          },
        }
      );
      console.log("Response:", response.data);
      alert("Customer added successfully!");
      navigate("/customers");
    } catch (error) {
      console.error("Error adding customer:", error);
      alert(
        "Failed to add customer: " +
          (error.response?.data?.message || error.message)
      );
    }
  };

  const handleBack = () => {
    navigate("/customers");
  };

  return (
    <div className="customer-form-container">
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="input-group">
            <label>Customer Name</label>
            <input
              type="text"
              name="CustomerName"
              value={customer.CustomerName}
              onChange={handleChange}
              required
            />
            {errors.CustomerName && <span className="error">{errors.CustomerName}</span>}
          </div>
          <div className="input-group">
            <label>Customer Address</label>
            <textarea
              name="CustomerAddress"
              value={customer.CustomerAddress}
              onChange={handleChange}
              required
            />
            {errors.CustomerAddress && <span className="error">{errors.CustomerAddress}</span>}
          </div>
          <div className="input-group">
            <label>POC Name</label>
            <input
              type="text"
              name="POCName"
              value={customer.POCName}
              onChange={handleChange}
              required
            />
            {errors.POCName && <span className="error">{errors.POCName}</span>}
          </div>
          <div className="input-group">
            <label>Contact Number</label>
            <input
              type="text"
              name="ContactNumber"
              value={customer.ContactNumber}
              onChange={handleChange}
              required
            />
            {errors.ContactNumber && <span className="error">{errors.ContactNumber}</span>}
          </div>
          <div className="input-group">
            <label>Email ID</label>
            <input
              type="email"
              name="EmailId"
              value={customer.EmailId}
              onChange={handleChange}
              required
            />
            {errors.EmailId && <span className="error">{errors.EmailId}</span>}
          </div>
          <div className="input-group">
            <label>GST Number (Optional)</label>
            <input
              type="text"
              name="GSTNumber"
              value={customer.GSTNumber}
              onChange={handleChange}
              maxLength="15"
            />
            {errors.GSTNumber && <span className="error">{errors.GSTNumber}</span>}
          </div>
          <input type="hidden" name="createdBy" value={customer.createdBy} />
        </div>
        <div className="button-group">
          <button type="submit">Submit</button>
          <button type="button" onClick={handleBack}>Cancel</button>
        </div>
      </form>
    </div>
  );
};

export default CustomerForm;