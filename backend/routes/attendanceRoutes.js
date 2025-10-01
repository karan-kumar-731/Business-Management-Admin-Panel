const express = require("express");
const sql = require("mssql");
const poolPromise = require("../models/Attendance");
const router = express.Router();
const { sendEmailNotification } = require("../email/emailService");

// Function to extract name from email
const getCreatedByName = (email) => {
  if (!email) return 'N/A';
  return email.split('@')[0]; // Extracts name before '@' symbol
};

// Calculate work hours between check-in and check-out
const calculateWorkHours = (checkInTime, checkOutTime) => {
  if (!checkInTime || !checkOutTime) return null;
  const checkIn = new Date(checkInTime);
  const checkOut = new Date(checkOutTime);
  const diffMs = checkOut - checkIn;
  return (diffMs / (1000 * 60 * 60)).toFixed(2); // Convert milliseconds to hours, rounded to 2 decimals
};

// Submit check-in
router.post("/checkin", async (req, res) => {
  try {
    const { employeeId, employeeName } = req.body;
    const userEmail = req.headers['user-email'] || 'unknown@pragyavani.com';
    const createdByName = getCreatedByName(userEmail);

    if (!employeeId || !employeeName) {
      return res.status(400).json({ message: "Employee ID and Name are required" });
    }

    const pool = await poolPromise;
    const checkInTime = new Date();

    const result = await pool
      .request()
      .input("EmployeeId", sql.NVarChar, employeeId)
      .input("EmployeeName", sql.NVarChar, employeeName)
      .input("CheckInTime", sql.DateTimeOffset, checkInTime)
      .input("CreatedBy", sql.NVarChar, userEmail)
      .query(`
        INSERT INTO attendance (EmployeeId, EmployeeName, CheckInTime, CreatedBy)
        OUTPUT INSERTED.id
        VALUES (@EmployeeId, @EmployeeName, @CheckInTime, @CreatedBy)
      `);

    const attendanceId = result.recordset[0].id;

    // Email notification
    const subject = `Check-In Recorded: ${employeeName}`;
    const description = `Employee: ${employeeName}\nCheck-In Time: ${checkInTime.toLocaleString()}\nCreated By: ${createdByName}`;
    await sendEmailNotification(userEmail, null, subject, description, ['pragya@pragyavani.com', 'manoj@pragyavani.com']);

    res.status(201).json({
      message: "Check-in recorded successfully",
      data: { id: attendanceId, employeeId, employeeName, checkInTime },
    });
  } catch (error) {
    console.error("Check-In Error:", error);
    res.status(500).json({ message: "Failed to record check-in", error: error.message });
  }
});

// Submit check-out
router.post("/checkout", async (req, res) => {
  try {
    const { employeeId } = req.body;
    const userEmail = req.headers['user-email'] || 'unknown@pragyavani.com';
    const createdByName = getCreatedByName(userEmail);

    if (!employeeId) {
      return res.status(400).json({ message: "Employee ID is required" });
    }

    const pool = await poolPromise;
    const checkOutTime = new Date();

    // Find the latest check-in record for the employee without a check-out time
    const latestRecord = await pool
      .request()
      .input("EmployeeId", sql.NVarChar, employeeId)
      .query(`
        SELECT TOP 1 * FROM attendance 
        WHERE EmployeeId = @EmployeeId AND CheckOutTime IS NULL
        ORDER BY CheckInTime DESC
      `);

    if (!latestRecord.recordset || latestRecord.recordset.length === 0) {
      return res.status(404).json({ message: "No active check-in found for this employee" });
    }

    const record = latestRecord.recordset[0];
    const workHours = calculateWorkHours(record.CheckInTime, checkOutTime);

    // Update the record with check-out time and work hours
    const result = await pool
      .request()
      .input("id", sql.Int, record.id)
      .input("CheckOutTime", sql.DateTimeOffset, checkOutTime)
      .input("WorkHours", sql.Float, workHours)
      .query(`
        UPDATE attendance 
        SET CheckOutTime = @CheckOutTime, WorkHours = @WorkHours
        WHERE id = @id
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: "Failed to update check-out" });
    }

    // Email notification
    const subject = `Check-Out Recorded: ${record.EmployeeName}`;
    const description = `Employee: ${record.EmployeeName}\nCheck-Out Time: ${checkOutTime.toLocaleString()}\nWork Hours: ${workHours}\nCreated By: ${createdByName}`;
    await sendEmailNotification(userEmail, null, subject, description, ['pragya@pragyavani.com', 'manoj@pragyavani.com']);

    res.status(200).json({
      message: "Check-out recorded successfully",
      data: { employeeId, checkOutTime, workHours },
    });
  } catch (error) {
    console.error("Check-Out Error:", error);
    res.status(500).json({ message: "Failed to record check-out", error: error.message });
  }
});

// Get attendance records
router.post("/get", async (req, res) => {
  try {
    const { userEmail } = req.body;
    if (!userEmail) {
      return res.status(400).json({ message: "User email is required" });
    }

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("CreatedBy", sql.NVarChar, userEmail)
      .query(`
        SELECT * FROM attendance 
        WHERE CreatedBy = @CreatedBy
        ORDER BY CreatedAt DESC
      `);

    const attendance = result.recordset || [];
    res.status(200).json({ attendance });
  } catch (error) {
    console.error("Get Attendance Error:", error);
    res.status(500).json({ message: "Failed to fetch attendance records", error: error.message });
  }
});

module.exports = router;