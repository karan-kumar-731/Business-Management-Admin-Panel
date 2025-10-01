const express = require("express");
const sql = require("mssql");
const poolPromise = require("../models/service");
const router = express.Router();
const multer = require("multer");
const { sendEmailNotification } = require("../email/emailService");

// Function to extract name from email
const getCreatedByName = (email) => {
  if (!email) return 'N/A';
  return email.split('@')[0]; // Extracts name before '@' symbol
};

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Validate email format
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Generate VendorCode (e.g., PSV001)
async function generateVendorCode(pool) {
  const result = await pool
    .request()
    .query("SELECT MAX(id) as maxId FROM vendors");
  const maxId = result.recordset[0].maxId || 0;
  return `PSV${String(maxId + 1).padStart(3, "0")}`;
}

// Get all vendors or specific vendor by VendorCode
router.get("/GetVendor", async (req, res) => {
  try {
    const { VendorCode } = req.query;
    const pool = await poolPromise;
    let query = `
      SELECT v.*, 
             vd.DocumentId, vd.DocumentName, vd.UploadDate, dt.DocumentTypeName,
             df.FileId, df.FileSize, df.FileExtension
      FROM vendors v
      LEFT JOIN vendor_documents vd ON v.VendorCode = vd.VendorCode
      LEFT JOIN document_types dt ON vd.DocumentTypeId = dt.DocumentTypeId
      LEFT JOIN document_files df ON vd.DocumentId = df.DocumentId
    `;
    if (VendorCode) {
      query += " WHERE v.VendorCode = @VendorCode";
    }

    const result = await pool
      .request()
      .input("VendorCode", sql.NVarChar, VendorCode || null)
      .query(query);

    res.status(200).json({
      Success: true,
      Data: result.recordset || [],
      Message: "Vendors fetched successfully",
    });
  } catch (error) {
    console.error("Get Vendors Error:", error);
    res.status(500).json({
      Success: false,
      Message: "Failed to fetch vendors",
      Error: error.message,
    });
  }
});

// Add new vendor
router.post("/AddVendor", async (req, res) => {
  try {
    const {
      VendorName,
      VendorAddress,
      PinCode,
      PocName,
      PocContact,
      GstNumber,
      ServiceType,
      AccountNo,
      IfscCode,
      AccountHolderName,
      BankName,
      CreatedBy
    } = req.body;

    // Use CreatedBy from request body or header, fallback to 'unknown@pragyavani.com'
    let userEmail = CreatedBy || req.headers['user-email'] || 'unknown@pragyavani.com';
    if (!isValidEmail(userEmail)) {
      console.warn(`Invalid email format for CreatedBy: ${userEmail}, using fallback`);
      userEmail = 'unknown@pragyavani.com';
    }

    if (!VendorName || !VendorAddress || !PinCode) {
      return res.status(400).json({
        Success: false,
        Message: "Vendor Name, Address, and Pin Code are required",
      });
    }

    // Validate and parse PinCode
    const pinCodeInt = parseInt(PinCode, 10);
    if (isNaN(pinCodeInt) || !/^\d{6}$/.test(PinCode)) {
      return res.status(400).json({
        Success: false,
        Message: "Pin Code must be a 6-digit number",
      });
    }

    const pool = await poolPromise;
    const vendorCode = await generateVendorCode(pool);

    const result = await pool
      .request()
      .input("VendorCode", sql.NVarChar, vendorCode)
      .input("VendorName", sql.NVarChar, VendorName)
      .input("VendorAddress", sql.NVarChar, VendorAddress)
      .input("PinCode", sql.Int, pinCodeInt)
      .input("PocName", sql.NVarChar, PocName || null)
      .input("PocContact", sql.NVarChar, PocContact || null)
      .input("GstNumber", sql.NVarChar, GstNumber || null)
      .input("ServiceType", sql.NVarChar, ServiceType || null)
      .input("AccountNo", sql.NVarChar, AccountNo || null)
      .input("IfscCode", sql.NVarChar, IfscCode || null)
      .input("AccountHolderName", sql.NVarChar, AccountHolderName || null)
      .input("BankName", sql.NVarChar, BankName || null)
      .input("CreatedBy", sql.NVarChar, userEmail)
      .query(`
        INSERT INTO vendors (
          VendorCode, VendorName, VendorAddress, PinCode, PocName, PocContact, GstNumber,
          ServiceType, AccountNo, IfscCode, AccountHolderName, BankName, CreatedBy
        )
        OUTPUT INSERTED.VendorCode
        VALUES (
          @VendorCode, @VendorName, @VendorAddress, @PinCode, @PocName, @PocContact, @GstNumber,
          @ServiceType, @AccountNo, @IfscCode, @AccountHolderName, @BankName, @CreatedBy
        )
      `);

    // Email notification with error handling
    try {
      const subject = `New Vendor Added: ${VendorName}`;
      const description = `New Vendor Added: ${VendorName}\nCreated By: ${getCreatedByName(userEmail) || 'N/A'}`;
      await sendEmailNotification(userEmail, null, subject, description, ['pragya@pragyavani.com', 'manoj@pragyavani.com']);
    } catch (emailError) {
      console.error("Error sending email notification:", emailError.message);
    }

    res.status(201).json({
      Success: true,
      Message: "Vendor added successfully",
      Data: { VendorCode: result.recordset[0].VendorCode, CreatedBy: userEmail, ...req.body },
    });
  } catch (error) {
    console.error("Add Vendor Error:", error);
    res.status(500).json({
      Success: false,
      Message: "Failed to add vendor",
      Error: error.message,
    });
  }
});

// Update vendor
router.post("/UpdateVendor", async (req, res) => {
  try {
    const {
      VendorCode,
      VendorName,
      VendorAddress,
      PinCode,
      PocName,
      PocContact,
      GstNumber,
      ServiceType,
      AccountNo,
      IfscCode,
      AccountHolderName,
      BankName,
      CreatedBy
    } = req.body;

    // Use CreatedBy from request body or header, fallback to 'unknown@pragyavani.com'
    let userEmail = CreatedBy || req.headers['user-email'] || 'unknown@pragyavani.com';
    if (!isValidEmail(userEmail)) {
      console.warn(`Invalid email format for CreatedBy: ${userEmail}, using fallback`);
      userEmail = 'unknown@pragyavani.com';
    }

    if (!VendorCode) {
      return res.status(400).json({
        Success: false,
        Message: "VendorCode is required for update",
      });
    }

    // Validate and parse PinCode
    const pinCodeInt = parseInt(PinCode, 10);
    if (isNaN(pinCodeInt) || !/^\d{6}$/.test(PinCode)) {
      return res.status(400).json({
        Success: false,
        Message: "Pin Code must be a 6-digit number",
      });
    }

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("VendorCode", sql.NVarChar, VendorCode)
      .input("VendorName", sql.NVarChar, VendorName)
      .input("VendorAddress", sql.NVarChar, VendorAddress)
      .input("PinCode", sql.Int, pinCodeInt)
      .input("PocName", sql.NVarChar, PocName || null)
      .input("PocContact", sql.NVarChar, PocContact || null)
      .input("GstNumber", sql.NVarChar, GstNumber || null)
      .input("ServiceType", sql.NVarChar, ServiceType || null)
      .input("AccountNo", sql.NVarChar, AccountNo || null)
      .input("IfscCode", sql.NVarChar, IfscCode || null)
      .input("AccountHolderName", sql.NVarChar, AccountHolderName || null)
      .input("BankName", sql.NVarChar, BankName || null)
      .input("CreatedBy", sql.NVarChar, userEmail)
      .query(`
        UPDATE vendors 
        SET VendorName = @VendorName,
            VendorAddress = @VendorAddress,
            PinCode = @PinCode,
            PocName = @PocName,
            PocContact = @PocContact,
            GstNumber = @GstNumber,
            ServiceType = @ServiceType,
            AccountNo = @AccountNo,
            IfscCode = @IfscCode,
            AccountHolderName = @AccountHolderName,
            BankName = @BankName,
            CreatedBy = @CreatedBy
        WHERE VendorCode = @VendorCode
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({
        Success: false,
        Message: "Vendor not found",
      });
    }

    // Email notification with error handling
    try {
      const subject = `Vendor Updated: ${VendorName}`;
      const description = `Vendor Updated: ${VendorName}\nCreated By: ${getCreatedByName(userEmail) || 'N/A'}`;
      await sendEmailNotification(userEmail, null, subject, description, ['pragya@pragyavani.com', 'manoj@pragyavani.com']);
    } catch (emailError) {
      console.error("Error sending email notification:", emailError.message);
    }

    res.status(200).json({
      Success: true,
      Message: "Vendor updated successfully",
      Data: { CreatedBy: userEmail }
    });
  } catch (error) {
    console.error("Update Vendor Error:", error);
    res.status(500).json({
      Success: false,
      Message: "Failed to update vendor",
      Error: error.message,
    });
  }
});

// Delete vendor
router.post("/DeleteVendor", async (req, res) => {
  try {
    const { VendorCode } = req.body;
    if (!VendorCode) {
      return res.status(400).json({
        Success: false,
        Message: "VendorCode is required",
      });
    }

    const pool = await poolPromise;
    const transaction = new sql.Transaction(pool);
    try {
      await transaction.begin();

      await transaction.request()
        .input("VendorCode", sql.NVarChar, VendorCode)
        .query(`
          DELETE df 
          FROM document_files df
          INNER JOIN vendor_documents vd ON df.DocumentId = vd.DocumentId
          WHERE vd.VendorCode = @VendorCode
        `);

      await transaction.request()
        .input("VendorCode", sql.NVarChar, VendorCode)
        .query("DELETE FROM vendor_documents WHERE VendorCode = @VendorCode");

      const result = await transaction.request()
        .input("VendorCode", sql.NVarChar, VendorCode)
        .query("DELETE FROM vendors WHERE VendorCode = @VendorCode");

      if (result.rowsAffected[0] === 0) {
        throw new Error("Vendor not found");
      }

      await transaction.commit();
      res.status(200).json({
        Success: true,
        Message: "Vendor and associated documents deleted successfully",
      });
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  } catch (error) {
    console.error("Delete Vendor Error:", error);
    res.status(500).json({
      Success: false,
      Message: "Failed to delete vendor",
      Error: error.message,
    });
  }
});

// Upload vendor document
router.post("/UploadDocument", upload.single("file"), async (req, res) => {
  try {
    const { VendorCode, DocumentTypeId, UploadedBy } = req.body;
    const file = req.file;

    if (!VendorCode || !DocumentTypeId || !file) {
      return res.status(400).json({
        Success: false,
        Message: "VendorCode, DocumentTypeId, and file are required",
      });
    }

    const pool = await poolPromise;
    const transaction = new sql.Transaction(pool);
    try {
      await transaction.begin();

      const documentResult = await transaction.request()
        .input("VendorCode", sql.NVarChar, VendorCode)
        .input("DocumentTypeId", sql.Int, DocumentTypeId)
        .input("DocumentName", sql.NVarChar, file.originalname)
        .input("UploadedBy", sql.NVarChar, UploadedBy || null)
        .query(`
          INSERT INTO vendor_documents (VendorCode, DocumentTypeId, DocumentName, UploadedBy)
          OUTPUT INSERTED.DocumentId
          VALUES (@VendorCode, @DocumentTypeId, @DocumentName, @UploadedBy)
        `);

      const documentId = documentResult.recordset[0].DocumentId;

      await transaction.request()
        .input("DocumentId", sql.Int, documentId)
        .input("FileContent", sql.VarBinary(sql.MAX), file.buffer)
        .input("FileSize", sql.BigInt, file.size)
        .input("FileExtension", sql.NVarChar, file.originalname.split('.').pop())
        .query(`
          INSERT INTO document_files (DocumentId, FileContent, FileSize, FileExtension)
          VALUES (@DocumentId, @FileContent, @FileSize, @FileExtension)
        `);

      await transaction.commit();
      res.status(201).json({
        Success: true,
        Message: "Document uploaded successfully",
        Data: { DocumentId: documentId },
      });
    } catch (err) {
      await transaction.rollback();
      throw err;
    }
  } catch (error) {
    console.error("Upload Document Error:", error);
    res.status(500).json({
      Success: false,
      Message: "Failed to upload document",
      Error: error.message,
    });
  }
});

// Get document types
router.get("/GetDocumentTypes", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query("SELECT * FROM document_types");

    res.status(200).json({
      Success: true,
      Data: result.recordset || [],
      Message: "Document types fetched successfully",
    });
  } catch (error) {
    console.error("Get Document Types Error:", error);
    res.status(500).json({
      Success: false,
      Message: "Failed to fetch document types",
      Error: error.message,
    });
  }
});

module.exports = router;