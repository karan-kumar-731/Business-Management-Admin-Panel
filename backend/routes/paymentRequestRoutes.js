const express = require("express");
const sql = require("mssql");
const poolPromise = require("../models/RaiseRequest");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const { getEmployeeDetails, sendEmailNotification } = require("../email/emailService");
const axios = require("axios");

// Configure multer for file uploads (unchanged)
const storage = multer.diskStorage({
  destination: "./uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5000000 },
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|pdf/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    }
    cb("Error: Images and PDFs only!");
  },
}).single("document");

// Original getVendorDetails function (unchanged)
const getVendorDetails = async (accountId) => {
  try {
    const response = await axios.get("https://backapi.pragyavani.com/Vendor/GetVendor");
    const vendors = response.data.Data || [];
    console.log("Fetched vendors:", vendors);
    console.log("Looking for accountId:", accountId, "Type:", typeof accountId);

    const vendor = vendors.find(v => v.id === parseInt(accountId));
    if (vendor) {
      console.log("Found vendor:", vendor);
      return { 
        vendorCode: vendor.VendorCode || "N/A",
        vendorName: vendor.VendorName || "N/A"
      };
    } else {
      console.log("No vendor found for accountId:", accountId);
      return { vendorCode: "N/A", vendorName: "N/A" };
    }
  } catch (error) {
    console.error("Error fetching vendor details:", error);
    return { vendorCode: "N/A", vendorName: "N/A" };
  }
};

// New getVendorDetailsFromDB function using database directly (unchanged)
const getVendorDetailsFromDB = async (accountId) => {
  try {
    console.log("Fetching vendor from DB - Raw accountId:", accountId, "Type:", typeof accountId);

    const parsedAccountId = parseInt(accountId);
    if (isNaN(parsedAccountId)) {
      console.log("Invalid accountId: Not a number after parsing");
      return { vendorCode: "N/A", vendorName: "N/A" };
    }

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("accountId", sql.Int, parsedAccountId)
      .query(`
        SELECT VendorCode, VendorName 
        FROM vendors 
        WHERE id = @accountId
      `);

    if (result.recordset.length > 0) {
      const vendor = result.recordset[0];
      console.log("Found vendor in DB:", vendor);
      return { 
        vendorCode: vendor.VendorCode || "N/A", 
        vendorName: vendor.VendorName || "N/A" 
      };
    } else {
      console.log("No vendor found in DB for accountId:", parsedAccountId);
      return { vendorCode: "N/A", vendorName: "N/A" };
    }
  } catch (error) {
    console.error("Error fetching vendor from DB:", error);
    return { vendorCode: "N/A", vendorName: "N/A" };
  }
};

// Function to get payment request details (unchanged)
const getPaymentRequestDetails = async (id) => {
  try {
    const response = await axios.get("https://backapi.pragyavani.com/payment/requests");
    const requests = response.data.data || [];
    return requests.find(req => req.id === parseInt(id)) || null;
  } catch (error) {
    console.error("Error fetching payment request details:", error);
    return null;
  }
};

// Function to fetch employee details for reporting manager check
const getAllEmployees = async () => {
  try {
    const response = await axios.get("      http://localhost:8005/employee/getAll");
    return response.data.data || [];
  } catch (error) {
    console.error("Error fetching employee details:", error);
    return [];
  }
};

// Create payment request (updated with reporting manager email logic)
router.post("/raise-request", upload, async (req, res) => {
  try {
    const { type, purpose, projectId, amount, gst, account, createdBy, status } = req.body;
    const userEmail = createdBy || req.headers['user-email'] || 'unknown@pragyavani.com';

    if (!type || !amount || !gst || !account || !req.file || 
        (type === "Miscellaneous" && !purpose) || 
        (type === "Project" && !projectId)) {
      return res.status(400).json({ message: "All required fields must be provided" });
    }

    const pool = await poolPromise;
    let result;

    const paymentRequest = {
      type,
      purpose: type === "Miscellaneous" ? purpose : null,
      projectId: type === "Project" ? projectId : null,
      amount: parseFloat(amount),
      gst,
      accountId: parseInt(account),
      documentPath: req.file.path,
      createdBy: userEmail,
      status: status || "Pending for Approval",
    };

    if (type === "Miscellaneous") {
      result = await pool
        .request()
        .input("purpose", sql.NVarChar, purpose)
        .input("amount", sql.Decimal(10, 2), amount)
        .input("gst", sql.NVarChar, gst)
        .input("accountId", sql.Int, account)
        .input("documentPath", sql.NVarChar, req.file.path)
        .input("createdBy", sql.NVarChar, userEmail)
        .input("status", sql.NVarChar, status || "Pending for Approval")
        .query(`
          INSERT INTO miscellaneous_requests (purpose, amount, gst, accountId, documentPath, createdBy, status)
          OUTPUT INSERTED.id
          VALUES (@purpose, @amount, @gst, @accountId, @documentPath, @createdBy, @status)
        `);
    } else if (type === "Project") {
      result = await pool
        .request()
        .input("projectId", sql.NVarChar, projectId)
        .input("amount", sql.Decimal(10, 2), amount)
        .input("gst", sql.NVarChar, gst)
        .input("accountId", sql.Int, account)
        .input("documentPath", sql.NVarChar, req.file.path)
        .input("createdBy", sql.NVarChar, userEmail)
        .input("status", sql.NVarChar, status || "Pending for Approval")
        .query(`
          INSERT INTO project_requests (projectId, amount, gst, accountId, documentPath, createdBy, status)
          OUTPUT INSERTED.id
          VALUES (@projectId, @amount, @gst, @accountId, @documentPath, @createdBy, @status)
        `);
    } else {
      return res.status(400).json({ message: "Invalid type specified" });
    }

    const requestId = result.recordset[0].id;
    paymentRequest.id = requestId;

    try {
      const { vendorCode, vendorName } = await getVendorDetailsFromDB(account);
      const subject = `PID${paymentRequest.projectId || paymentRequest.purpose} - Amount ${paymentRequest.amount}`;
      const description = `
        PID: ${paymentRequest.projectId || "N/A"}
        Vendor Code: ${vendorCode}
        Vendor Name: ${vendorName}
        Amount: ${paymentRequest.amount}
        Status: ${paymentRequest.status}
      `;
      const employees = await getAllEmployees();
      let toEmail = userEmail;
      let ccEmail = 'pragya@pragyavani.com';

      // Find the employee with the logged-in email
      const loggedInEmployee = employees.find(emp => emp.email === userEmail);
      if (loggedInEmployee && loggedInEmployee.reportingManager) {
        // Find the reporting manager's email
        const reportingManager = employees.find(emp => emp.name === loggedInEmployee.reportingManager);
        if (reportingManager) {
          toEmail = reportingManager.email; // Send to reporting manager's email
          console.log(`User email ${userEmail} has reporting manager ${loggedInEmployee.reportingManager}, sending to ${toEmail}`);
        }
      }

      // Send to current user or reporting manager, pragya, and manoj
      await sendEmailNotification(
        toEmail,
        ccEmail,
        subject,
        description,
        ['manoj@pragyavani.com']
      );
      console.log("Email notification sent successfully to:", toEmail, ccEmail, 'manoj@pragyavani.com');
    } catch (emailError) {
      console.error("Failed to send email notification:", emailError);
    }

    res.status(201).json({
      message: "Payment request raised successfully",
      requestId: requestId,
      type: type
    });
  } catch (error) {
    console.error("Raise Request Error:", error);
    res.status(500).json({ message: "Failed to raise request", error: error.message });
  }
});

// Get all payment requests (unchanged)
router.get("/requests", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT id, 'Miscellaneous' AS type, purpose, NULL AS projectId, amount, gst, accountId, documentPath, createdBy, status, createdAt, updatedAt
      FROM miscellaneous_requests
      UNION ALL
      SELECT id, 'Project' AS type, NULL AS purpose, projectId, amount, gst, accountId, documentPath, createdBy, status, createdAt, updatedAt
      FROM project_requests
      ORDER BY createdAt DESC
    `);
    res.status(200).json({ data: result.recordset });
  } catch (error) {
    console.error("Get Requests Error:", error);
    res.status(500).json({ message: "Failed to fetch requests", error: error.message });
  }
});

// Edit payment request (updated with reporting manager email logic)
router.post("/edit/:id", upload, async (req, res) => {
  try {
    const { type, purpose, projectId, amount, gst, account, status, createdBy } = req.body;
    const pool = await poolPromise;
    const documentPath = req.file ? req.file.path : req.body.existingDocumentPath;
    let result;

    const existingRequest = await getPaymentRequestDetails(req.params.id);
    if (!existingRequest) {
      return res.status(404).json({ message: "Payment request not found" });
    }

    const userEmail = createdBy || existingRequest.createdBy;

    if (type === "Miscellaneous") {
      result = await pool
        .request()
        .input("id", sql.Int, req.params.id)
        .input("purpose", sql.NVarChar, purpose)
        .input("amount", sql.Decimal(10, 2), amount)
        .input("gst", sql.NVarChar, gst)
        .input("accountId", sql.Int, account)
        .input("documentPath", sql.NVarChar, documentPath)
        .input("status", sql.NVarChar, status)
        .input("createdBy", sql.NVarChar, userEmail)
        .query(`
          UPDATE miscellaneous_requests 
          SET purpose = @purpose, 
              amount = @amount, 
              gst = @gst, 
              accountId = @accountId,
              documentPath = @documentPath,
              status = @status,
              createdBy = @createdBy,
              updatedAt = GETDATE()
          WHERE id = @id
        `);
    } else if (type === "Project") {
      result = await pool
        .request()
        .input("id", sql.Int, req.params.id)
        .input("projectId", sql.NVarChar, projectId)
        .input("amount", sql.Decimal(10, 2), amount)
        .input("gst", sql.NVarChar, gst)
        .input("accountId", sql.Int, account)
        .input("documentPath", sql.NVarChar, documentPath)
        .input("status", sql.NVarChar, status)
        .input("createdBy", sql.NVarChar, userEmail)
        .query(`
          UPDATE project_requests 
          SET projectId = @projectId, 
              amount = @amount, 
              gst = @gst, 
              accountId = @accountId,
              documentPath = @documentPath,
              status = @status,
              createdBy = @createdBy,
              updatedAt = GETDATE()
          WHERE id = @id
        `);
    } else {
      return res.status(400).json({ message: "Invalid type specified" });
    }

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: "Payment request not found" });
    }

    const updatedRequest = await getPaymentRequestDetails(req.params.id);
    if (updatedRequest && existingRequest.status !== updatedRequest.status) {
      const { vendorCode, vendorName } = await getVendorDetailsFromDB(account || existingRequest.accountId);
      const subject = `PID${updatedRequest.projectId || updatedRequest.purpose} - Amount ${updatedRequest.amount}`;
      const description = `
        PID: ${updatedRequest.projectId || "N/A"}
        Vendor Code: ${vendorCode}
        Vendor Name: ${vendorName}
        Amount: ${updatedRequest.amount}
        Status: ${updatedRequest.status}
      `;
      const employees = await getAllEmployees();
      let toEmail = userEmail;
      let ccEmail = 'pragya@pragyavani.com';

      // Find the employee with the logged-in email
      const loggedInEmployee = employees.find(emp => emp.email === userEmail);
      if (loggedInEmployee && loggedInEmployee.reportingManager) {
        // Find the reporting manager's email
        const reportingManager = employees.find(emp => emp.name === loggedInEmployee.reportingManager);
        if (reportingManager) {
          toEmail = reportingManager.email; // Send to reporting manager's email
          console.log(`User email ${userEmail} has reporting manager ${loggedInEmployee.reportingManager}, sending to ${toEmail}`);
        }
      }

      // Send to current user or reporting manager, pragya, and manoj
      await sendEmailNotification(
        toEmail,
        ccEmail,
        subject,
        description,
        ['manoj@pragyavani.com']
      );
    }

    res.status(200).json({ message: "Payment request updated successfully" });
  } catch (error) {
    console.error("Edit Request Error:", error);
    res.status(500).json({ message: "Failed to update request", error: error.message });
  }
});

// Delete payment request (updated with reporting manager email logic)
router.post("/delete/:id", async (req, res) => {
  try {
    const pool = await poolPromise;
    const { type } = req.body;

    if (!type || (type !== "Miscellaneous" && type !== "Project")) {
      return res.status(400).json({ message: "Valid type must be provided" });
    }

    const tableName = type === "Miscellaneous" ? "miscellaneous_requests" : "project_requests";
    const result = await pool
      .request()
      .input("id", sql.Int, req.params.id)
      .query(`DELETE FROM ${tableName} WHERE id = @id`);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: "Payment request not found" });
    }

    const existingRequest = await getPaymentRequestDetails(req.params.id);
    if (existingRequest) {
      const { vendorCode, vendorName } = await getVendorDetailsFromDB(existingRequest.accountId);
      const subject = `PID${existingRequest.projectId || existingRequest.purpose} - Deleted`;
      const description = `
        PID: ${existingRequest.projectId || "N/A"}
        Vendor Code: ${vendorCode}
        Vendor Name: ${vendorName}
        Amount: ${existingRequest.amount}
        Status: Deleted
      `;
      const employees = await getAllEmployees();
      let toEmail = existingRequest.createdBy;
      let ccEmail = 'pragya@pragyavani.com';

      // Find the employee with the logged-in email
      const loggedInEmployee = employees.find(emp => emp.email === existingRequest.createdBy);
      if (loggedInEmployee && loggedInEmployee.reportingManager) {
        // Find the reporting manager's email
        const reportingManager = employees.find(emp => emp.name === loggedInEmployee.reportingManager);
        if (reportingManager) {
          toEmail = reportingManager.email; // Send to reporting manager's email
          console.log(`User email ${existingRequest.createdBy} has reporting manager ${loggedInEmployee.reportingManager}, sending to ${toEmail}`);
        }
      }

      // Send to current user or reporting manager, pragya, and manoj
      await sendEmailNotification(
        toEmail,
        ccEmail,
        subject,
        description,
        ['manoj@pragyavani.com']
      );
    }

    res.status(200).json({ message: "Payment request deleted successfully" });
  } catch (error) {
    console.error("Delete Request Error:", error);
    res.status(500).json({ message: "Failed to delete request", error: error.message });
  }
});

// Serve uploaded documents (unchanged)
router.get("/document/:filename", (req, res) => {
  const filePath = path.join(__dirname, "../uploads", req.params.filename);
  res.sendFile(filePath, (err) => {
    if (err) {
      res.status(404).json({ message: "Document not found" });
    }
  });
});

module.exports = router;