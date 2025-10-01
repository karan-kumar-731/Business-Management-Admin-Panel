const express = require("express");
const poolPromise = require("../models/Invoice.js"); // Adjust path as needed
const router = express.Router();
const { sendEmailNotification } = require("../email/emailService.js");

// Function to extract name from email
const getCreatedByName = (email) => {
  if (!email) return "N/A";
  return email.split("@")[0]; // Extracts name before "@" symbol
};

// Add a new invoice
router.post("/addInvoice", async (req, res) => {
  try {
    const {
      invoiceNo,
      invoiceDate,
      customer,
      shippingAddress,
      email,
      contact,
      orderNo,
      projectId,
      boqNo,
      materialDetails,
      invoiceFormat,
      terms,
      items,
      CreatedBy,
    } = req.body;

    console.log("Received payload:", req.body);

    if (
      !invoiceNo ||
      !invoiceDate ||
      !customer ||
      !shippingAddress ||
      !orderNo ||
      !projectId ||
      !boqNo ||
      !invoiceFormat ||
      !items
    ) {
      console.log("Validation failed: Missing required fields");
      return res.status(400).json({ message: "Please fill all required fields" });
    }

    const userEmail = CreatedBy || req.headers["user-email"] || "unknown@pragyavani.com";
    const itemsString = JSON.stringify(items);
    console.log("Items string length:", itemsString.length);

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("invoiceNo", invoiceNo)
      .input("invoiceDate", invoiceDate)
      .input("customer", customer)
      .input("shippingAddress", shippingAddress)
      .input("email", email || null)
      .input("contact", contact || null)
      .input("orderNo", orderNo)
      .input("projectId", projectId)
      .input("boqNo", boqNo)
      .input("materialDetails", materialDetails || null)
      .input("invoiceFormat", invoiceFormat)
      .input("terms", terms || null)
      .input("items", itemsString)
      .input("CreatedBy", userEmail)
      .query(`
        INSERT INTO invoices (
          invoiceNo, invoiceDate, customer, shippingAddress, email, contact,
          orderNo, projectId, boqNo, materialDetails, invoiceFormat, terms, items, CreatedBy
        )
        OUTPUT INSERTED.id
        VALUES (
          @invoiceNo, @invoiceDate, @customer, @shippingAddress, @email, @contact,
          @orderNo, @projectId, @boqNo, @materialDetails, @invoiceFormat, @terms, @items, @CreatedBy
        )
      `);

    // Email notification with error handling
    try {
      const subject = `New Invoice Added: ${invoiceNo}`;
      const description = `New Invoice Added: ${customer || "N/A"}\nCreated By: ${getCreatedByName(userEmail) || "N/A"}`;
      await sendEmailNotification(userEmail, null, subject, description, [
        "pragya@pragyavani.com",
        "manoj@pragyavani.com",
      ]);
    } catch (emailError) {
      console.error("Error sending email notification:", emailError.message);
    }

    res.status(201).json({
      message: "Invoice added successfully!",
      data: { id: result.recordset[0].id, CreatedBy: userEmail, ...req.body },
    });
  } catch (error) {
    console.error("Error adding invoice:", error);
    res.status(500).json({ message: "Failed to add invoice", error: error.message });
  }
});

// Get all invoices
router.get("/getAll", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query("SELECT * FROM invoices");
    const parsedInvoices = result.recordset.map((i) => ({
      ...i,
      items: JSON.parse(i.items),
    }));
    res.status(200).json({ Success: true, Data: parsedInvoices });
  } catch (error) {
    console.error("Error fetching invoices:", error);
    res.status(500).json({ Success: false, Message: "Failed to fetch invoices", Error: error.message });
  }
});

// Get invoices by customer name
router.get("/customer/:customerName", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("customerName", req.params.customerName)
      .query("SELECT * FROM invoices WHERE customer = @customerName");

    if (result.recordset.length === 0) {
      return res.status(404).json({ Success: false, Message: "No invoices found for this customer" });
    }

    const parsedRows = result.recordset.map((r) => ({
      ...r,
      items: JSON.parse(r.items),
    }));
    res.status(200).json({ Success: true, Data: parsedRows });
  } catch (error) {
    console.error("Error fetching invoices for customer:", error);
    res.status(500).json({ Success: false, Message: "Failed to fetch invoices", Error: error.message });
  }
});

// Update an invoice
router.post("/updateInvoice", async (req, res) => {
  try {
    const {
      id,
      invoiceNo,
      invoiceDate,
      customer,
      shippingAddress,
      email,
      contact,
      orderNo,
      projectId,
      boqNo,
      materialDetails,
      invoiceFormat,
      terms,
      items,
      CreatedBy,
    } = req.body;

    if (!id) {
      return res.status(400).json({ Success: false, Message: "Invoice ID is required" });
    }
    if (
      !invoiceNo ||
      !invoiceDate ||
      !customer ||
      !shippingAddress ||
      !orderNo ||
      !projectId ||
      !boqNo ||
      !invoiceFormat ||
      !items
    ) {
      return res.status(400).json({ Success: false, Message: "Missing required fields" });
    }

    const userEmail = CreatedBy || req.headers["user-email"] || "unknown@pragyavani.com";

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("id", id)
      .input("invoiceNo", invoiceNo)
      .input("invoiceDate", invoiceDate)
      .input("customer", customer)
      .input("shippingAddress", shippingAddress)
      .input("email", email || null)
      .input("contact", contact || null)
      .input("orderNo", orderNo)
      .input("projectId", projectId)
      .input("boqNo", boqNo)
      .input("materialDetails", materialDetails || null)
      .input("invoiceFormat", invoiceFormat)
      .input("terms", terms || null)
      .input("items", JSON.stringify(items))
      .input("CreatedBy", userEmail)
      .query(`
        UPDATE invoices
        SET invoiceNo = @invoiceNo,
            invoiceDate = @invoiceDate,
            customer = @customer,
            shippingAddress = @shippingAddress,
            email = @email,
            contact = @contact,
            orderNo = @orderNo,
            projectId = @projectId,
            boqNo = @boqNo,
            materialDetails = @materialDetails,
            invoiceFormat = @invoiceFormat,
            terms = @terms,
            items = @items,
            CreatedBy = @CreatedBy
        WHERE id = @id
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ Success: false, Message: "Invoice not found" });
    }

    // Email notification with error handling
    try {
      const subject = `Invoice Updated: ${invoiceNo}`;
      const description = `Invoice Updated: ${customer || "N/A"}\nCreated By: ${getCreatedByName(userEmail) || "N/A"}`;
      await sendEmailNotification(userEmail, null, subject, description, [
        "pragya@pragyavani.com",
        "manoj@pragyavani.com",
      ]);
    } catch (emailError) {
      console.error("Error sending email notification:", emailError.message);
    }

    res.status(200).json({
      Success: true,
      Message: "Invoice updated successfully!",
      Data: { id, CreatedBy: userEmail, ...req.body },
    });
  } catch (error) {
    console.error("Error updating invoice:", error);
    res.status(500).json({ Success: false, Message: "Failed to update invoice", Error: error.message });
  }
});

// Delete an invoice
router.post("/deleteInvoice", async (req, res) => {
  try {
    const { id } = req.body;

    if (!id) {
      return res.status(400).json({ Success: false, Message: "Invoice ID is required" });
    }

    const pool = await poolPromise;
    const result = await pool.request().input("id", id).query("DELETE FROM invoices WHERE id = @id");

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ Success: false, Message: "Invoice not found" });
    }

    res.status(200).json({ Success: true, Message: "Invoice deleted successfully!" });
  } catch (error) {
    console.error("Error deleting invoice:", error);
    res.status(500).json({ Success: false, Message: "Failed to delete invoice", Error: error.message });
  }
});

// Get the latest InvoiceNo for auto-generation
router.get("/latestInvoiceNo", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .query("SELECT TOP 1 invoiceNo FROM invoices ORDER BY id DESC");

    if (result.recordset.length === 0) {
      return res.status(200).json({ latestInvoiceNo: null });
    }

    const latestInvoiceNo = result.recordset[0].invoiceNo;
    res.status(200).json({ latestInvoiceNo });
  } catch (error) {
    console.error("Error fetching latest invoice number:", error);
    res.status(500).json({ Success: false, Message: "Failed to fetch latest invoice number", Error: error.message });
  }
});

module.exports = router;