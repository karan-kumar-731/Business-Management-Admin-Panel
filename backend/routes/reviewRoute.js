const express = require("express");
const sql = require("mssql");
const poolPromise = require("../models/review");
const router = express.Router();
const { sendEmailNotification } = require("../email/emailService");

// Function to extract name from email
const getCreatedByName = (email) => {
  if (!email) return "N/A";
  return email.split("@")[0]; // Extracts name before "@" symbol
};

// Submit a review
router.post("/submit", async (req, res) => {
  try {
    const {
      employeeId,
      employeeName,
      dateOfJoining,
      department,
      jobTitle,
      reportingManager,
      location,
      reviewFrom,
      reviewTo,
      discipline,
      processImplementation,
      planning,
      taskMonitoring,
      costCutting,
      rulesPolicy,
      clientVendorRelation,
      timeManagement,
      dailyMeeting,
      personalityImprovement,
      totalMarks,
      managerComments,
      nextMonthGoals,
      createdBy,
    } = req.body;

    // Use createdBy from request body or header, fallback to "unknown@pragyavani.com"
    const userEmail = createdBy || req.headers["user-email"] || "unknown@pragyavani.com";
    const createdByName = getCreatedByName(userEmail);

    // Validation
    if (
      !employeeId ||
      !employeeName ||
      !dateOfJoining ||
      !department ||
      !jobTitle ||
      !reportingManager ||
      !location ||
      !reviewFrom ||
      !reviewTo ||
      !discipline.score ||
      !processImplementation.score ||
      !planning.score ||
      !taskMonitoring.score ||
      !costCutting.score ||
      !rulesPolicy.score ||
      !clientVendorRelation.score ||
      !timeManagement.score ||
      !dailyMeeting.score ||
      !personalityImprovement.score ||
      !totalMarks
    ) {
      return res.status(400).json({ message: "Please fill all required fields" });
    }

    const scoreFields = [
      discipline,
      processImplementation,
      planning,
      taskMonitoring,
      costCutting,
      rulesPolicy,
      clientVendorRelation,
      timeManagement,
      dailyMeeting,
      personalityImprovement,
    ];

    for (const field of scoreFields) {
      if (field.score < 0 || field.score > 10) {
        return res.status(400).json({ message: "Scores must be between 0 and 10" });
      }
      if (field.comments && field.comments.length > 200) {
        return res.status(400).json({ message: "Comments must be under 200 characters" });
      }
    }

    if (managerComments && managerComments.length > 500) {
      return res.status(400).json({ message: "Manager comments must be under 500 characters" });
    }
    if (nextMonthGoals && nextMonthGoals.length > 500) {
      return res.status(400).json({ message: "Next month goals must be under 500 characters" });
    }

    if (new Date(reviewFrom) > new Date(reviewTo)) {
      return res.status(400).json({ message: "Review end date must be after start date" });
    }

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("employeeId", sql.NVarChar, employeeId)
      .input("employeeName", sql.NVarChar, employeeName)
      .input("dateOfJoining", sql.NVarChar, dateOfJoining)
      .input("department", sql.NVarChar, department)
      .input("jobTitle", sql.NVarChar, jobTitle)
      .input("reportingManager", sql.NVarChar, reportingManager)
      .input("location", sql.NVarChar, location)
      .input("reviewFrom", sql.NVarChar, reviewFrom)
      .input("reviewTo", sql.NVarChar, reviewTo)
      .input("disciplineScore", sql.Decimal(3, 1), discipline.score)
      .input("disciplineComments", sql.NVarChar, discipline.comments || null)
      .input("processImplementationScore", sql.Decimal(3, 1), processImplementation.score)
      .input("processImplementationComments", sql.NVarChar, processImplementation.comments || null)
      .input("planningScore", sql.Decimal(3, 1), planning.score)
      .input("planningComments", sql.NVarChar, planning.comments || null)
      .input("taskMonitoringScore", sql.Decimal(3, 1), taskMonitoring.score)
      .input("taskMonitoringComments", sql.NVarChar, taskMonitoring.comments || null)
      .input("costCuttingScore", sql.Decimal(3, 1), costCutting.score)
      .input("costCuttingComments", sql.NVarChar, costCutting.comments || null)
      .input("rulesPolicyScore", sql.Decimal(3, 1), rulesPolicy.score)
      .input("rulesPolicyComments", sql.NVarChar, rulesPolicy.comments || null)
      .input("clientVendorRelationScore", sql.Decimal(3, 1), clientVendorRelation.score)
      .input("clientVendorRelationComments", sql.NVarChar, clientVendorRelation.comments || null)
      .input("timeManagementScore", sql.Decimal(3, 1), timeManagement.score)
      .input("timeManagementComments", sql.NVarChar, timeManagement.comments || null)
      .input("dailyMeetingScore", sql.Decimal(3, 1), dailyMeeting.score)
      .input("dailyMeetingComments", sql.NVarChar, dailyMeeting.comments || null)
      .input("personalityImprovementScore", sql.Decimal(3, 1), personalityImprovement.score)
      .input("personalityImprovementComments", sql.NVarChar, personalityImprovement.comments || null)
      .input("totalMarks", sql.Decimal(5, 1), totalMarks)
      .input("managerComments", sql.NVarChar, managerComments || null)
      .input("nextMonthGoals", sql.NVarChar, nextMonthGoals || null)
      .input("createdBy", sql.NVarChar, userEmail)
      .query(`
        INSERT INTO reviews (
          employeeId, employeeName, dateOfJoining, department, jobTitle, reportingManager, location,
          reviewFrom, reviewTo,
          disciplineScore, disciplineComments,
          processImplementationScore, processImplementationComments,
          planningScore, planningComments,
          taskMonitoringScore, taskMonitoringComments,
          costCuttingScore, costCuttingComments,
          rulesPolicyScore, rulesPolicyComments,
          clientVendorRelationScore, clientVendorRelationComments,
          timeManagementScore, timeManagementComments,
          dailyMeetingScore, dailyMeetingComments,
          personalityImprovementScore, personalityImprovementComments,
          totalMarks, managerComments, nextMonthGoals, createdBy
        )
        OUTPUT INSERTED.id
        VALUES (
          @employeeId, @employeeName, @dateOfJoining, @department, @jobTitle, @reportingManager, @location,
          @reviewFrom, @reviewTo,
          @disciplineScore, @disciplineComments,
          @processImplementationScore, @processImplementationComments,
          @planningScore, @planningComments,
          @taskMonitoringScore, @taskMonitoringComments,
          @costCuttingScore, @costCuttingComments,
          @rulesPolicyScore, @rulesPolicyComments,
          @clientVendorRelationScore, @clientVendorRelationComments,
          @timeManagementScore, @timeManagementComments,
          @dailyMeetingScore, @dailyMeetingComments,
          @personalityImprovementScore, @personalityImprovementComments,
          @totalMarks, @managerComments, @nextMonthGoals, @createdBy
        )
      `);

    const reviewId = result.recordset[0].id;

    // Email notification
    const subject = `New Review Submitted for ${employeeName}`;
    const description = `New Review Submitted for ${employeeName}\nEmployee ID: ${employeeId}\nReview Period: ${reviewFrom} to ${reviewTo}\nTotal Marks: ${totalMarks}/100\nCreated By: ${createdByName || "N/A"}`;
    await sendEmailNotification(userEmail, null, subject, description, [
      "pragya@pragyavani.com",
      "manoj@pragyavani.com",
    ]);

    res.status(201).json({
      message: "Review submitted successfully",
      data: { reviewId, employeeId, employeeName, totalMarks, createdBy: createdByName },
    });
  } catch (error) {
    console.error("Submit Review Error:", error);
    res.status(500).json({ message: "Failed to submit review", error: error.message });
  }
});

// Get all reviews
router.get("/getAll", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT 
        id, 
        employeeId, 
        employeeName, 
        dateOfJoining,
        department, 
        jobTitle, 
        reviewFrom, 
        reviewTo, 
        disciplineScore,
        processImplementationScore,
        planningScore,
        taskMonitoringScore,
        costCuttingScore,
        rulesPolicyScore,
        clientVendorRelationScore,
        timeManagementScore,
        dailyMeetingScore,
        personalityImprovementScore,
        totalMarks,
        createdAt
      FROM reviews
      ORDER BY createdAt DESC
    `);
    const data = result.recordset || [];
    res.status(200).json({ data });
  } catch (error) {
    console.error("Get All Reviews Error:", error);
    res.status(500).json({ message: "Failed to fetch reviews", error: error.message });
  }
});

// Get reviews by employee ID
router.get("/getByEmployee/:employeeId", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("employeeId", sql.NVarChar, req.params.employeeId)
      .query(`
        SELECT *
        FROM reviews
        WHERE employeeId = @employeeId
        ORDER BY createdAt DESC
      `);
    const data = result.recordset || [];
    res.status(200).json({ data });
  } catch (error) {
    console.error("Get Reviews by Employee Error:", error);
    res.status(500).json({ message: "Failed to fetch reviews", error: error.message });
  }
});

// Get reviews by manager (userId)
router.get("/getByManager/:userId", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("userId", sql.NVarChar, req.params.userId)
      .query(`
        SELECT r.*
        FROM reviews r
        JOIN employees e ON r.employeeId = e.employeeId
        WHERE e.managerId = @userId
        ORDER BY r.createdAt DESC
      `);
    const data = result.recordset || [];
    res.status(200).json({ data });
  } catch (error) {
    console.error("Get Reviews by Manager Error:", error);
    res.status(500).json({ message: "Failed to fetch reviews", error: error.message });
  }
});

module.exports = router;