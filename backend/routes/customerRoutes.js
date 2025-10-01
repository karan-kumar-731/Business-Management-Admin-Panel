const express = require("express");
const sql = require("mssql");
const poolPromise = require("../models/Customer");
const router = express.Router();
const { sendEmailNotification } = require("../email/emailService");

// Function to extract name from email
const getCreatedByName = (email) => {
  if (!email) return "N/A";
  return email.split("@")[0]; // Extracts name before '@' symbol
};

// Validate email format
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Validate contact number
const isValidContactNumber = (number) => {
  return /^[6-9]\d{9}$/.test(number);
};

// Add customer
router.post("/addcustomer", async (req, res) => {
  try {
    const {
      CustomerName,
      CustomerAddress,
      POCName,
      ContactNumber,
      EmailId,
      GSTNumber,
      createdBy,
    } = req.body;

    // Use createdBy from request body or header, fallback to 'unknown@pragyavani.com'
    let userEmail = createdBy || req.headers["user-email"] || "unknown@pragyavani.com";
    if (!isValidEmail(userEmail)) {
      console.warn(`Invalid email format for CreatedBy: ${userEmail}, using fallback`);
      userEmail = "unknown@pragyavani.com";
    }

    // Validation
    if (!CustomerName || !CustomerAddress || !POCName || !ContactNumber || !EmailId) {
      return res.status(400).json({
        Success: false,
        message: "Please fill all required fields",
      });
    }
    if (!isValidContactNumber(ContactNumber)) {
      return res.status(400).json({
        Success: false,
        message: "Contact Number must be 10 digits starting with 6-9",
      });
    }
    if (!isValidEmail(EmailId)) {
      return res.status(400).json({
        Success: false,
        message: "Invalid Email ID format",
      });
    }
    if (GSTNumber && GSTNumber.length > 15) {
      return res.status(400).json({
        Success: false,
        message: "GST Number must be 15 characters or fewer",
      });
    }

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("CustomerName", sql.NVarChar, CustomerName)
      .input("CustomerAddress", sql.NVarChar, CustomerAddress)
      .input("POCName", sql.NVarChar, POCName)
      .input("ContactNumber", sql.NVarChar, ContactNumber)
      .input("EmailId", sql.NVarChar, EmailId)
      .input("GSTNumber", sql.NVarChar, GSTNumber || null)
      .input("CreatedBy", sql.NVarChar, userEmail)
      .query(`
        INSERT INTO customers (CustomerName, CustomerAddress, POCName, ContactNo, EmailId, GSTNumber, CreatedBy)
        OUTPUT INSERTED.FormattedCustomerId AS CustomerID
        VALUES (@CustomerName, @CustomerAddress, @POCName, @ContactNumber, @EmailId, @GSTNumber, @CreatedBy)
      `);

    const customerID = result.recordset[0].CustomerID;

    // Email notification
    try {
      const subject = `New Customer Added: ${CustomerName}`;
      const description = `New Customer Added: ${CustomerName}\nCreated By: ${getCreatedByName(userEmail) || "N/A"}`;
      await sendEmailNotification(userEmail, null, subject, description, [
        "pragya@pragyavani.com",
        "manoj@pragyavani.com",
      ]);
    } catch (emailError) {
      console.error("Error sending email notification:", emailError.message);
    }

    res.status(201).json({
      Success: true,
      Message: "Customer added successfully",
      Data: { CustomerID: customerID, CreatedBy: userEmail, ...req.body },
    });
  } catch (error) {
    console.error("Add Customer Error:", error);
    res.status(500).json({
      Success: false,
      message: "Failed to add customer",
      error: error.message,
    });
  }
});

// Get all customers
router.get("/getAll", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query("SELECT * FROM customers");
    res.status(200).json({
      Success: true,
      Data: result.recordset || [],
      Message: "Customers fetched successfully",
    });
  } catch (error) {
    console.error("Get All Customers Error:", error);
    res.status(500).json({
      Success: false,
      message: "Failed to fetch customers",
      error: error.message,
    });
  }
});

// Delete customer
router.post("/delete/:id", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("id", sql.Int, req.params.id)
      .query("DELETE FROM customers WHERE id = @id");

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({
        Success: false,
        message: "Customer not found",
      });
    }

    res.status(200).json({
      Success: true,
      Message: "Customer deleted successfully",
    });
  } catch (error) {
    console.error("Delete Customer Error:", error);
    res.status(500).json({
      Success: false,
      message: "Failed to delete customer",
      error: error.message,
    });
  }
});

// Update customer
router.post("/update", async (req, res) => {
  try {
    const {
      id,
      CustomerName,
      CustomerAddress,
      POCName,
      ContactNumber,
      EmailId,
      GSTNumber,
      createdBy,
    } = req.body;

    // Use createdBy from request body or header, fallback to 'unknown@pragyavani.com'
    let userEmail = createdBy || req.headers["user-email"] || "unknown@pragyavani.com";
    if (!isValidEmail(userEmail)) {
      console.warn(`Invalid email format for CreatedBy: ${userEmail}, using fallback`);
      userEmail = "unknown@pragyavani.com";
    }

    // Validation
    if (!id) {
      return res.status(400).json({
        Success: false,
        message: "Customer ID is required for update",
      });
    }
    if (!CustomerName || !CustomerAddress || !POCName || !ContactNumber || !EmailId) {
      return res.status(400).json({
        Success: false,
        message: "Please fill all required fields",
      });
    }
    if (!isValidContactNumber(ContactNumber)) {
      return res.status(400).json({
        Success: false,
        message: "Contact Number must be 10 digits starting with 6-9",
      });
    }
    if (!isValidEmail(EmailId)) {
      return res.status(400).json({
        Success: false,
        message: "Invalid Email ID format",
      });
    }
    if (GSTNumber && GSTNumber.length > 15) {
      return res.status(400).json({
        Success: false,
        message: "GST Number must be 15 characters or fewer",
      });
    }

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("id", sql.Int, id)
      .input("CustomerName", sql.NVarChar, CustomerName)
      .input("CustomerAddress", sql.NVarChar, CustomerAddress)
      .input("POCName", sql.NVarChar, POCName)
      .input("ContactNumber", sql.NVarChar, ContactNumber)
      .input("EmailId", sql.NVarChar, EmailId)
      .input("GSTNumber", sql.NVarChar, GSTNumber || null)
      .input("CreatedBy", sql.NVarChar, userEmail)
      .query(`
        UPDATE customers 
        SET CustomerName = @CustomerName, 
            CustomerAddress = @CustomerAddress, 
            POCName = @POCName,
            ContactNo = @ContactNumber, 
            EmailId = @EmailId, 
            GSTNumber = @GSTNumber, 
            CreatedBy = @CreatedBy
        WHERE id = @id
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({
        Success: false,
        message: "Customer not found",
      });
    }

    // Email notification
    try {
      const subject = `Customer Updated: ${CustomerName}`;
      const description = `Customer Updated: ${CustomerName}\nCreated By: ${getCreatedByName(userEmail) || "N/A"}`;
      await sendEmailNotification(userEmail, null, subject, description, [
        "pragya@pragyavani.com",
        "manoj@pragyavani.com",
      ]);
    } catch (emailError) {
      console.error("Error sending email notification:", emailError.message);
    }

    res.status(200).json({
      Success: true,
      Message: "Customer updated successfully",
      Data: { CreatedBy: userEmail },
    });
  } catch (error) {
    console.error("Update Customer Error:", error);
    res.status(500).json({
      Success: false,
      message: "Failed to update customer",
      error: error.message,
    });
  }
});

module.exports = router;