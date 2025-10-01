// routes/preSaleRoutes.js
const express = require("express");
const sql = require("mssql");
const poolPromise = require("../models/PreSale");
const router = express.Router();

// Add PreSale data
router.post("/add", async (req, res) => {
  try {
    const {
      source,
      companyName,
      personName,
      mailId,
      mobileNumber,
      designation,
      location,
      dealIn,
      requirementDetails,
      lastDiscussionDetails,
      lastDiscussionByPS,
      discussionDateTime,
      possibilityPercentage,
      nextCallSchedule,
      status,
      createdBy
    } = req.body;

    const userEmail = createdBy || req.headers['user-email'] || 'unknown@pragyavani.com';

    // Validation
    if (!companyName || !personName || !mailId || !mobileNumber || !designation || !location) {
      return res.status(400).json({ message: "Please fill all required fields" });
    }

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("Source", sql.NVarChar, source || null)
      .input("CompanyName", sql.NVarChar, companyName)
      .input("PersonName", sql.NVarChar, personName)
      .input("MailId", sql.NVarChar, mailId)
      .input("MobileNumber", sql.NVarChar, mobileNumber)
      .input("Designation", sql.NVarChar, designation)
      .input("Location", sql.NVarChar, location)
      .input("DealIn", sql.NVarChar, dealIn || null)
      .input("RequirementDetails", sql.NVarChar, requirementDetails || null)
      .input("LastDiscussionDetails", sql.NVarChar, lastDiscussionDetails || null)
      .input("LastDiscussionByPS", sql.NVarChar, lastDiscussionByPS || null)
      .input("DiscussionDateTime", sql.DateTime, discussionDateTime || null)
      .input("PossibilityPercentage", sql.NVarChar, possibilityPercentage || null)
      .input("NextCallSchedule", sql.DateTime, nextCallSchedule || null)
      .input("Status", sql.NVarChar, status || null)
      .input("CreatedBy", sql.NVarChar, userEmail)
      .query(`
        INSERT INTO presale_data (
          Source, CompanyName, PersonName, MailId, MobileNumber, Designation, Location,
          DealIn, RequirementDetails, LastDiscussionDetails, LastDiscussionByPS,
          DiscussionDateTime, PossibilityPercentage, NextCallSchedule, Status, CreatedBy
        )
        OUTPUT INSERTED.FormattedPreSaleId AS PreSaleID
        VALUES (
          @Source, @CompanyName, @PersonName, @MailId, @MobileNumber, @Designation, @Location,
          @DealIn, @RequirementDetails, @LastDiscussionDetails, @LastDiscussionByPS,
          @DiscussionDateTime, @PossibilityPercentage, @NextCallSchedule, @Status, @CreatedBy
        )
      `);

    res.status(201).json({
      message: "PreSale data added successfully",
      data: { 
        PreSaleID: result.recordset[0].PreSaleID, 
        CreatedBy: userEmail, 
        ...req.body 
      },
    });
  } catch (error) {
    console.error("Add PreSale Error:", error);
    res.status(500).json({ message: "Failed to add PreSale data", error: error.message });
  }
});

// Get all PreSale data
router.get("/getAll", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query("SELECT * FROM presale_data");
    const data = result.recordset || [];
    res.status(200).json({ data });
  } catch (error) {
    console.error("Get All PreSale Error:", error);
    res.status(500).json({ message: "Failed to fetch PreSale data", error: error.message });
  }
});

// Update PreSale data
router.post("/update", async (req, res) => {
  try {
    const {
      id,
      source,
      companyName,
      personName,
      mailId,
      mobileNumber,
      designation,
      location,
      dealIn,
      requirementDetails,
      lastDiscussionDetails,
      lastDiscussionByPS,
      discussionDateTime,
      possibilityPercentage,
      nextCallSchedule,
      status,
      assignedTo
    } = req.body;

    if (!id) {
      return res.status(400).json({ message: "PreSale ID is required for update" });
    }

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("id", sql.Int, id)
      .input("Source", sql.NVarChar, source || null)
      .input("CompanyName", sql.NVarChar, companyName)
      .input("PersonName", sql.NVarChar, personName)
      .input("MailId", sql.NVarChar, mailId)
      .input("MobileNumber", sql.NVarChar, mobileNumber)
      .input("Designation", sql.NVarChar, designation)
      .input("Location", sql.NVarChar, location)
      .input("DealIn", sql.NVarChar, dealIn || null)
      .input("RequirementDetails", sql.NVarChar, requirementDetails || null)
      .input("LastDiscussionDetails", sql.NVarChar, lastDiscussionDetails || null)
      .input("LastDiscussionByPS", sql.NVarChar, lastDiscussionByPS || null)
      .input("DiscussionDateTime", sql.DateTime, discussionDateTime || null)
      .input("PossibilityPercentage", sql.NVarChar, possibilityPercentage || null)
      .input("NextCallSchedule", sql.DateTime, nextCallSchedule || null)
      .input("Status", sql.NVarChar, status || null)
      .input("AssignedTo", sql.NVarChar, assignedTo || 'Unassigned')
      .query(`
        UPDATE presale_data 
        SET Source = @Source,
            CompanyName = @CompanyName,
            PersonName = @PersonName,
            MailId = @MailId,
            MobileNumber = @MobileNumber,
            Designation = @Designation,
            Location = @Location,
            DealIn = @DealIn,
            RequirementDetails = @RequirementDetails,
            LastDiscussionDetails = @LastDiscussionDetails,
            LastDiscussionByPS = @LastDiscussionByPS,
            DiscussionDateTime = @DiscussionDateTime,
            PossibilityPercentage = @PossibilityPercentage,
            NextCallSchedule = @NextCallSchedule,
            Status = @Status,
            AssignedTo = @AssignedTo
        WHERE id = @id
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: "PreSale record not found" });
    }

    res.status(200).json({ message: "PreSale data updated successfully" });
  } catch (error) {
    console.error("Update PreSale Error:", error);
    res.status(500).json({ message: "Failed to update PreSale data", error: error.message });
  }
});

// Delete PreSale data
router.post("/delete/:id", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("id", sql.Int, req.params.id)
      .query("DELETE FROM presale_data WHERE id = @id");

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: "PreSale record not found" });
    }

    res.status(200).json({ message: "PreSale data deleted successfully" });
  } catch (error) {
    console.error("Delete PreSale Error:", error);
    res.status(500).json({ message: "Failed to delete PreSale data", error: error.message });
  }
});

// Assign PreSale data to Sales Executive
router.post("/assign", async (req, res) => {
  try {
    const { ids, assignedTo } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0 || !assignedTo) {
      return res.status(400).json({ message: "Valid IDs and assignee are required" });
    }

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("AssignedTo", sql.NVarChar, assignedTo)
      .query(`
        UPDATE presale_data 
        SET AssignedTo = @AssignedTo
        WHERE id IN (${ids.join(',')})
      `);

    res.status(200).json({ 
      message: `Successfully assigned ${result.rowsAffected[0]} records`
    });
  } catch (error) {
    console.error("Assign PreSale Error:", error);
    res.status(500).json({ message: "Failed to assign PreSale data", error: error.message });
  }
});

module.exports = router;