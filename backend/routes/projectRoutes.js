const express = require("express");
const poolPromise = require("../models/Project");
const router = express.Router();
const { getEmployeeDetails, sendEmailNotification } = require("../email/emailService");
const sql = require('mssql');

// Function to extract name from email
const getCreatedByName = (email) => {
  if (!email) return 'N/A';
  return email.split('@')[0]; // Extracts name before '@' symbol
};

router.post("/addproject", async (req, res) => {
  try {
    const {
      clientId, quotationNo, executorName, status, workDetails, workAddress,
      vendorCode, vendorName, contactNo, budget, budgetStatus, createdBy,
      startDate, endDate, pincode
    } = req.body;

    // Validate connection before proceeding
    const pool = await poolPromise;
    if (!pool) throw new Error("Database connection pool is not initialized");

    // Basic date validation
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
        return res.status(400).json({ message: "Invalid date range: End date must be after start date" });
      }
    }

    // Generate new projectID
    const projectIdResult = await pool.request()
      .query("SELECT ISNULL(MAX(CAST(SUBSTRING(projectID, 4, 4) AS INT)), 430) + 1 AS count FROM projects WHERE projectID LIKE 'PID%'");
    const count = projectIdResult.recordset[0].count;
    const newProjectID = `PID${String(count).padStart(4, '0')}`;

    // Insert into database
    const result = await pool.request()
      .input('projectID', sql.NVarChar, newProjectID)
      .input('clientId', sql.NVarChar, clientId || null)
      .input('quotationNo', sql.NVarChar, quotationNo || null)
      .input('executorName', sql.NVarChar, executorName || null)
      .input('status', sql.NVarChar, status || null)
      .input('workDetails', sql.NVarChar, workDetails || null)
      .input('workAddress', sql.NVarChar, workAddress || null)
      .input('vendorCode', sql.NVarChar, vendorCode || null)
      .input('vendorName', sql.NVarChar, vendorName || null)
      .input('contactNo', sql.NVarChar, contactNo || null)
      .input('budget', sql.NVarChar, budget || null)
      .input('budgetStatus', sql.NVarChar, budgetStatus || null)
      .input('createdBy', sql.NVarChar, createdBy || null)
      .input('startDate', sql.Date, startDate || null)
      .input('endDate', sql.Date, endDate || null)
      .input('pincode', sql.NVarChar, pincode || null)
      .query(`
        INSERT INTO projects (
          projectID, clientId, quotationNo, executorName, status, workDetails,
          workAddress, vendorCode, vendorName, contactNo, budget, budgetStatus,
          createdBy, startDate, endDate, pincode
        )
        OUTPUT INSERTED.id, INSERTED.projectID
        VALUES (
          @projectID, @clientId, @quotationNo, @executorName, @status, @workDetails,
          @workAddress, @vendorCode, @vendorName, @contactNo, @budget, @budgetStatus,
          @createdBy, @startDate, @endDate, @pincode
        )
      `);

    const projectID = result.recordset[0].projectID;

    // Email notification
    const userEmail = createdBy ? `${createdBy.toLowerCase().replace(/ /g, '.')}@pragyavani.com` : 'unknown@pragyavani.com';
    const subject = `New Project Added: ${clientId || 'N/A'}`;
    const description = `New Project Added: ${clientId || 'N/A'}\nCreated By: ${getCreatedByName(userEmail) || 'N/A'}`;
    await sendEmailNotification(userEmail, null, subject, description, ['pragya@pragyavani.com', 'manoj@pragyavani.com']);

    res.status(201).json({ 
      message: "Project added successfully!", 
      data: { id: result.recordset[0].id, projectID: result.recordset[0].projectID, ...req.body }
    });
  } catch (error) {
    console.error("Error adding project:", error.stack);
    res.status(500).json({ message: "Failed to add project", error: error.stack });
  }
});

router.get("/getAll", async (req, res) => {
  try {
    const pool = await poolPromise;
    if (!pool) throw new Error("Database connection pool is not initialized");
    const result = await pool.request().query("SELECT * FROM projects");
    res.status(200).json({ data: result.recordset });
  } catch (error) {
    console.error("Error fetching projects:", error.stack);
    res.status(500).json({ message: "Failed to fetch projects", error: error.stack });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const pool = await poolPromise;
    if (!pool) throw new Error("Database connection pool is not initialized");
    const result = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query("SELECT * FROM projects WHERE id = @id");
    if (result.recordset.length === 0) {
      return res.status(404).json({ message: "Project not found" });
    }
    res.status(200).json({ data: result.recordset[0] });
  } catch (error) {
    console.error("Error fetching project:", error.stack);
    res.status(500).json({ message: "Failed to fetch project", error: error.stack });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const {
      clientId, quotationNo, executorName, status, workDetails, workAddress,
      vendorCode, vendorName, contactNo, budget, budgetStatus, createdBy,
      startDate, endDate, pincode
    } = req.body;

    const pool = await poolPromise;
    if (!pool) throw new Error("Database connection pool is not initialized");

    const result = await pool.request()
      .input('clientId', sql.NVarChar, clientId || null)
      .input('quotationNo', sql.NVarChar, quotationNo || null)
      .input('executorName', sql.NVarChar, executorName || null)
      .input('status', sql.NVarChar, status || null)
      .input('workDetails', sql.NVarChar, workDetails || null)
      .input('workAddress', sql.NVarChar, workAddress || null)
      .input('vendorCode', sql.NVarChar, vendorCode || null)
      .input('vendorName', sql.NVarChar, vendorName || null)
      .input('contactNo', sql.NVarChar, contactNo || null)
      .input('budget', sql.NVarChar, budget || null)
      .input('budgetStatus', sql.NVarChar, budgetStatus || null)
      .input('createdBy', sql.NVarChar, createdBy || null)
      .input('startDate', sql.Date, startDate || null)
      .input('endDate', sql.Date, endDate || null)
      .input('pincode', sql.NVarChar, pincode || null)
      .input('id', sql.Int, req.params.id)
      .query(`
        UPDATE projects 
        SET clientId = @clientId, quotationNo = @quotationNo, executorName = @executorName,
            status = @status, workDetails = @workDetails, workAddress = @workAddress,
            vendorCode = @vendorCode, vendorName = @vendorName, contactNo = @contactNo,
            budget = @budget, budgetStatus = @budgetStatus, createdBy = @createdBy,
            startDate = @startDate, endDate = @endDate, pincode = @pincode
        WHERE id = @id
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: "Project not found" });
    }

    // Email notification
    const userEmail = createdBy ? `${createdBy.toLowerCase().replace(/ /g, '.')}@pragyavani.com` : 'unknown@pragyavani.com';
    const subject = `Project Updated: ${clientId || 'N/A'}`;
    const description = `Project Updated: ${clientId || 'N/A'}\nCreated By: ${getCreatedByName(userEmail) || 'N/A'}`;
    await sendEmailNotification(userEmail, null, subject, description, ['pragya@pragyavani.com', 'manoj@pragyavani.com']);

    res.status(200).json({ 
      message: "Project updated successfully!", 
      data: { id: req.params.id, ...req.body }
    });
  } catch (error) {
    console.error("Error updating project:", error.stack);
    res.status(500).json({ message: "Failed to update project", error: error.stack });
  }
});

router.post("/:id/delete", async (req, res) => {
  try {
    const pool = await poolPromise;
    if (!pool) throw new Error("Database connection pool is not initialized");
    const result = await pool.request()
      .input('id', sql.Int, req.params.id)
      .query("DELETE FROM projects WHERE id = @id");
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: "Project not found" });
    }
    res.status(200).json({ message: "Project deleted successfully!" });
  } catch (error) {
    console.error("Error deleting project:", error.stack);
    res.status(500).json({ message: "Failed to delete project", error: error.stack });
  }
});

module.exports = router;