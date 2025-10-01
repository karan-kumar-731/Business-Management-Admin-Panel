const express = require("express");
const poolPromise = require("../models/Quotation"); // Adjust path as needed
const router = express.Router();
const { sendEmailNotification } = require("../email/emailService");

// Function to extract name from email
const getCreatedByName = (email) => {
  if (!email) return 'N/A';
  return email.split('@')[0]; // Extracts name before '@' symbol
};

// Add a new quotation
router.post("/addquotation", async (req, res) => {
  try {
    const {
      QuotationDate,
      QuotationNo,
      CustomerName,
      ContactDetails,
      EmailId,
      ContactNo,
      WorkLocation,
      WorkType,
      Terms,
      Format,
      Items,
      CreatedBy // Added CreatedBy
    } = req.body;

    console.log("Received payload:", req.body);

    if (
      !QuotationDate ||
      !QuotationNo ||
      !CustomerName ||
      !WorkLocation ||
      !WorkType ||
      !Format ||
      !Items
    ) {
      console.log("Validation failed: Missing required fields");
      return res.status(400).json({ message: "Please fill all required fields" });
    }

    const userEmail = CreatedBy || req.headers['user-email'] || 'unknown@pragyavani.com'; // Fallback logic
    const itemsString = JSON.stringify(Items);
    console.log("Items string length:", itemsString.length);

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("QuotationDate", QuotationDate)
      .input("QuotationNo", QuotationNo)
      .input("CustomerName", CustomerName)
      .input("ContactDetails", ContactDetails || null)
      .input("EmailId", EmailId || null)
      .input("ContactNo", ContactNo || null)
      .input("WorkLocation", WorkLocation)
      .input("WorkType", WorkType)
      .input("Terms", Terms || null)
      .input("Format", Format)
      .input("Items", itemsString)
      .input("CreatedBy", userEmail) // Added CreatedBy input
      .query(`
        INSERT INTO quotations (QuotationDate, QuotationNo, CustomerName, ContactDetails, EmailId, ContactNo, WorkLocation, WorkType, Terms, Format, Items, CreatedBy)
        OUTPUT INSERTED.id
        VALUES (@QuotationDate, @QuotationNo, @CustomerName, @ContactDetails, @EmailId, @ContactNo, @WorkLocation, @WorkType, @Terms, @Format, @Items, @CreatedBy)
      `);

    // Email notification with error handling
    try {
      const subject = `New Quotation Added: ${QuotationNo}`;
      const description = `New Quotation Added: ${CustomerName || 'N/A'}\nCreated By: ${getCreatedByName(userEmail) || 'N/A'}`;
      await sendEmailNotification(userEmail, null, subject, description, ['pragya@pragyavani.com', 'manoj@pragyavani.com']);
    } catch (emailError) {
      console.error("Error sending email notification:", emailError.message);
    }

    res.status(201).json({
      message: "Quotation added successfully!",
      data: { id: result.recordset[0].id, CreatedBy: userEmail, ...req.body }, // Included CreatedBy in response
    });
  } catch (error) {
    console.error("Error adding quotation:", error);
    res.status(500).json({ message: "Failed to add quotation", error: error.message });
  }
});

// Get all quotations
router.get("/getAll", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query("SELECT * FROM quotations");
    const parsedQuotations = result.recordset.map((q) => ({
      ...q,
      Items: JSON.parse(q.Items),
    }));
    res.status(200).json({ data: parsedQuotations });
  } catch (error) {
    console.error("Error fetching quotations:", error);
    res.status(500).json({ message: "Failed to fetch quotations", error: error.message });
  }
});

// Get quotations by customer name
router.get("/customer/:customerName", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("customerName", req.params.customerName)
      .query("SELECT * FROM quotations WHERE CustomerName = @customerName");

    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "No quotations found for this customer" });
    }

    const parsedRows = result.recordset.map((r) => ({
      ...r,
      Items: JSON.parse(r.Items),
    }));
    res.status(200).json({ data: parsedRows });
  } catch (error) {
    console.error("Error fetching quotations for customer:", error);
    res.status(500).json({ message: "Failed to fetch quotations", error: error.message });
  }
});

// Update a quotation
router.post("/updateQuotation", async (req, res) => {
  try {
    const {
      id,
      QuotationDate,
      QuotationNo,
      CustomerName,
      ContactDetails,
      EmailId,
      ContactNo,
      WorkLocation,
      WorkType,
      Terms,
      Format,
      Items,
      CreatedBy // Added CreatedBy
    } = req.body;

    // Validate required fields
    if (!id) {
      return res.status(400).json({ message: "Quotation ID is required" });
    }
    if (!QuotationDate || !QuotationNo || !CustomerName || !WorkLocation || !Format || !Items) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const userEmail = CreatedBy || req.headers['user-email'] || 'unknown@pragyavani.com'; // Fallback logic

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("id", id)
      .input("QuotationDate", QuotationDate)
      .input("QuotationNo", QuotationNo)
      .input("CustomerName", CustomerName)
      .input("ContactDetails", ContactDetails || null)
      .input("EmailId", EmailId || null)
      .input("ContactNo", ContactNo || null)
      .input("WorkLocation", WorkLocation)
      .input("WorkType", WorkType || null)
      .input("Terms", Terms || null)
      .input("Format", Format)
      .input("Items", JSON.stringify(Items))
      .input("CreatedBy", userEmail) // Added CreatedBy input
      .query(`
        UPDATE quotations 
        SET QuotationDate = @QuotationDate, 
            QuotationNo = @QuotationNo, 
            CustomerName = @CustomerName,
            ContactDetails = @ContactDetails, 
            EmailId = @EmailId, 
            ContactNo = @ContactNo,
            WorkLocation = @WorkLocation, 
            WorkType = @WorkType, 
            Terms = @Terms, 
            Format = @Format, 
            Items = @Items,
            CreatedBy = @CreatedBy
        WHERE id = @id
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: "Quotation not found" });
    }

    // Email notification with error handling
    try {
      const subject = `Quotation Updated: ${QuotationNo}`;
      const description = `Quotation Updated: ${CustomerName || 'N/A'}\nCreated By: ${getCreatedByName(userEmail) || 'N/A'}`;
      await sendEmailNotification(userEmail, null, subject, description, ['pragya@pragyavani.com', 'manoj@pragyavani.com']);
    } catch (emailError) {
      console.error("Error sending email notification:", emailError.message);
    }

    res.status(200).json({
      message: "Quotation updated successfully!",
      data: { id, CreatedBy: userEmail, ...req.body }, // Included CreatedBy in response
    });
  } catch (error) {
    console.error("Error updating quotation:", error);
    res.status(500).json({ 
      message: "Failed to update quotation", 
      error: error.message 
    });
  }
});

// Delete a quotation
router.post("/deleteQuotation", async (req, res) => {
  try {
    const { id } = req.body;

    if (!id) {
      return res.status(400).json({ message: "Quotation ID is required" });
    }

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("id", id)
      .query("DELETE FROM quotations WHERE id = @id");

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: "Quotation not found" });
    }

    res.status(200).json({ message: "Quotation deleted successfully!" });
  } catch (error) {
    console.error("Error deleting quotation:", error);
    res.status(500).json({ message: "Failed to delete quotation", error: error.message });
  }
});

// Get the latest QuotationNo for auto-generation
router.get("/latestQuotationNo", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .query("SELECT TOP 1 QuotationNo FROM quotations ORDER BY id DESC");

    if (result.recordset.length === 0) {
      return res.status(200).json({ latestQuotationNo: null });
    }

    const latestQuotationNo = result.recordset[0].QuotationNo;
    res.status(200).json({ latestQuotationNo });
  } catch (error) {
    console.error("Error fetching latest quotation number:", error);
    res.status(500).json({ message: "Failed to fetch latest quotation number", error: error.message });
  }
});

module.exports = router;