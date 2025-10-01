const express = require("express");
const sql = require("mssql");
const poolPromise = require("../models/Employee");
const router = express.Router();

// Define full access permissions
const fullAccessPermissions = {
  "Dashboard": ["view", "edit"],
  "Customers": ["view", "edit"],
  "Vendor": ["view", "edit"],
  "ServiceVendor": ["view", "edit"],
  "MaterialVendor": ["view", "edit"],
  "Quotation": ["view", "edit"],
  "Project": ["view", "edit"],
  "PaymentRequest": ["view", "edit"],
  "CustomerPortal": ["view", "edit"],
  "Account": ["view", "edit"],
  "HR": ["view", "edit"],
  "User": ["view", "edit"],
  "Sales": ["view", "edit"],
  "Purchase": ["view", "edit"],
  "SiteEngineer": ["view", "edit"],
};

// Add employee endpoint
router.post("/addemployee", async (req, res) => {
  try {
    const {
      name,
      email,
      mobileNumber,
      reportingManager,
      empId,
      joiningDate,
      password,
      employeeType,
      department,
      jobTitle,
      accessAllowed,
    } = req.body;

    if (!name || !email || !mobileNumber || !empId || !joiningDate || !password || !employeeType) {
      return res.status(400).json({ message: "Please fill all required fields including employee type" });
    }

    const validTypes = ['Administrator', 'Manager', 'Regular', 'Contractor'];
    if (!validTypes.includes(employeeType)) {
      return res.status(400).json({
        message: "Invalid employee type. Must be one of: Administrator, Manager, Regular, Contractor",
      });
    }

    const finalAccessAllowed = email.toLowerCase() === 'manoj@pragyavani.com' ? fullAccessPermissions : (accessAllowed || {});

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("name", sql.NVarChar, name)
      .input("email", sql.NVarChar, email)
      .input("mobileNumber", sql.NVarChar, mobileNumber)
      .input("reportingManager", sql.NVarChar, reportingManager || null)
      .input("empId", sql.NVarChar, empId)
      .input("joiningDate", sql.Date, joiningDate)
      .input("password", sql.NVarChar, password)
      .input("employeeType", sql.NVarChar, employeeType)
      .input("department", sql.NVarChar, department || null)
      .input("jobTitle", sql.NVarChar, jobTitle || null)
      .input("accessAllowed", sql.NVarChar(sql.MAX), JSON.stringify(finalAccessAllowed))
      .query(`
        INSERT INTO employees (name, email, mobileNumber, reportingManager, empId, joiningDate, password, employeeType, department, jobTitle, accessAllowed)
        OUTPUT INSERTED.id
        VALUES (@name, @email, @mobileNumber, @reportingManager, @empId, @joiningDate, @password, @employeeType, @department, @jobTitle, @accessAllowed)
      `);

    res.status(201).json({
      message: "Employee added successfully",
      data: { id: result.recordset[0].id, ...req.body, accessAllowed: finalAccessAllowed },
    });
  } catch (error) {
    console.error("Add Employee Error:", error.message);
    res.status(500).json({ message: "Failed to add employee", error: error.message });
  }
});

// Login endpoint
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("email", sql.NVarChar, email)
      .input("password", sql.NVarChar, password)
      .query(`
        SELECT id, name, email, empId, joiningDate, reportingManager, mobileNumber, employeeType, department, jobTitle, accessAllowed
        FROM employees
        WHERE email = @email AND password = @password
      `);

    if (result.recordset.length === 0) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const employee = {
      ...result.recordset[0],
      accessAllowed: result.recordset[0].accessAllowed ? JSON.parse(result.recordset[0].accessAllowed) : {},
    };
    res.status(200).json({
      message: "Login successful",
      data: employee,
    });
  } catch (error) {
    console.error("Login Error:", error.message);
    res.status(500).json({ message: "Login failed", error: error.message });
  }
});

// Get all employees
router.get("/getAll", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT id, name, email, mobileNumber, reportingManager, empId, joiningDate, employeeType, department, jobTitle, accessAllowed, createdAt
      FROM employees
    `);

    const employees = result.recordset.map((emp) => ({
      ...emp,
      accessAllowed: emp.accessAllowed ? JSON.parse(emp.accessAllowed) : {},
    }));

    res.status(200).json({
      message: "Employees fetched successfully",
      data: employees,
    });
  } catch (error) {
    console.error("Get Employees Error:", error.message);
    res.status(500).json({ message: "Failed to fetch employees", error: error.message });
  }
});

// Update employee endpoint
router.post("/updateEmployee", async (req, res) => {
  try {
    const {
      id,
      name,
      email,
      mobileNumber,
      reportingManager,
      empId,
      joiningDate,
      password,
      employeeType,
      department,
      jobTitle,
      accessAllowed,
    } = req.body;

    if (!id || !name || !email || !mobileNumber || !empId || !joiningDate || !password || !employeeType) {
      return res.status(400).json({ message: "Please fill all required fields including employee type" });
    }

    const validTypes = ['Administrator', 'Manager', 'Regular', 'Contractor'];
    if (!validTypes.includes(employeeType)) {
      return res.status(400).json({
        message: "Invalid employee type. Must be one of: Administrator, Manager, Regular, Contractor",
      });
    }

    const pool = await poolPromise;

    const checkEmployee = await pool
      .request()
      .input("id", sql.Int, id)
      .query("SELECT * FROM employees WHERE id = @id");

    if (checkEmployee.recordset.length === 0) {
      return res.status(404).json({ message: "Employee not found" });
    }

    const checkEmail = await pool
      .request()
      .input("email", sql.NVarChar, email)
      .input("id", sql.Int, id)
      .query("SELECT * FROM employees WHERE email = @email AND id != @id");

    if (checkEmail.recordset.length > 0) {
      return res.status(400).json({ message: "Email is already in use by another employee" });
    }

    const checkEmpId = await pool
      .request()
      .input("empId", sql.NVarChar, empId)
      .input("id", sql.Int, id)
      .query("SELECT * FROM employees WHERE empId = @empId AND id != @id");

    if (checkEmpId.recordset.length > 0) {
      return res.status(400).json({ message: "Employee ID is already in use by another employee" });
    }

    const finalAccessAllowed = email.toLowerCase() === 'manoj@pragyavani.com' ? fullAccessPermissions : (accessAllowed || {});

    await pool
      .request()
      .input("id", sql.Int, id)
      .input("name", sql.NVarChar, name)
      .input("email", sql.NVarChar, email)
      .input("mobileNumber", sql.NVarChar, mobileNumber)
      .input("reportingManager", sql.NVarChar, reportingManager || null)
      .input("empId", sql.NVarChar, empId)
      .input("joiningDate", sql.Date, joiningDate)
      .input("password", sql.NVarChar, password)
      .input("employeeType", sql.NVarChar, employeeType)
      .input("department", sql.NVarChar, department || null)
      .input("jobTitle", sql.NVarChar, jobTitle || null)
      .input("accessAllowed", sql.NVarChar(sql.MAX), JSON.stringify(finalAccessAllowed))
      .query(`
        UPDATE employees
        SET name = @name,
            email = @email,
            mobileNumber = @mobileNumber,
            reportingManager = @reportingManager,
            mug empId = @empId,
            joiningDate = @joiningDate,
            password = @password,
            employeeType = @employeeType,
            department = @department,
            jobTitle = @jobTitle,
            accessAllowed = @accessAllowed
        WHERE id = @id
      `);

    res.status(200).json({
      message: "Employee updated successfully",
      data: { id, name, email, mobileNumber, reportingManager, empId, joiningDate, password, employeeType, department, jobTitle, accessAllowed: finalAccessAllowed },
    });
  } catch (error) {
    console.error("Update Employee Error:", error.message);
    res.status(500).json({ message: "Failed to update employee", error: error.message });
  }
});

// Delete employee endpoint
router.post("/deleteEmployee", async (req, res) => {
  try {
    const { id } = req.body;

    if (!id) {
      return res.status(400).json({ message: "Employee ID is required" });
    }

    const pool = await poolPromise;

    const checkEmployee = await pool
      .request()
      .input("id", sql.Int, id)
      .query("SELECT * FROM employees WHERE id = @id");

    if (checkEmployee.recordset.length === 0) {
      return res.status(404).json({ message: "Employee not found" });
    }

    await pool
      .request()
      .input("id", sql.Int, id)
      .query("DELETE FROM employees WHERE id = @id");

    res.status(200).json({ message: "Employee deleted successfully" });
  } catch (error) {
    console.error("Delete Employee Error:", error.message);
    res.status(500).json({ message: "Failed to delete employee", error: error.message });
  }
});

module.exports = router;