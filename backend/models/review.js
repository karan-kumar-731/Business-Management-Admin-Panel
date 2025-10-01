const sql = require("mssql");
require("dotenv").config();

// Database Config
const config = {
  user: process.env.DB_USER || "sa",
  password: process.env.DB_PASSWORD || "1234",
  server: process.env.DB_SERVER || "DESKTOP-LAPSF7O\SQLEXPRESS",
  database: process.env.DB_NAME || "pragyavani",
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  },
  options: {
    encrypt: false,
    trustServerCertificate: true,
  },
};

// Create Connection Pool
const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then((pool) => {
    console.log("✅ Connected to MSSQL Database for Reviews");
    return pool;
  })
  .catch((err) => {
    console.error("❌ Database Connection Failed for Reviews: ", err);
    throw err;
  });

// Initialize Reviews Table
async function initializeTable() {
  const createTableQuery = `
    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'reviews')
    BEGIN
      CREATE TABLE reviews (
        id INT IDENTITY(1,1) PRIMARY KEY,
        employeeId NVARCHAR(50) NOT NULL,
        employeeName NVARCHAR(255) NOT NULL,
        dateOfJoining NVARCHAR(50) NOT NULL,
        department NVARCHAR(255) NOT NULL,
        jobTitle NVARCHAR(255) NOT NULL,
        reportingManager NVARCHAR(255) NOT NULL,
        location NVARCHAR(255) NOT NULL,
        reviewFrom NVARCHAR(50) NOT NULL,
        reviewTo NVARCHAR(50) NOT NULL,
        disciplineScore DECIMAL(3,1) NOT NULL,
        disciplineComments NVARCHAR(200) NULL,
        processImplementationScore DECIMAL(3,1) NOT NULL,
        processImplementationComments NVARCHAR(200) NULL,
        planningScore DECIMAL(3,1) NOT NULL,
        planningComments NVARCHAR(200) NULL,
        taskMonitoringScore DECIMAL(3,1) NOT NULL,
        taskMonitoringComments NVARCHAR(200) NULL,
        costCuttingScore DECIMAL(3,1) NOT NULL,
        costCuttingComments NVARCHAR(200) NULL,
        rulesPolicyScore DECIMAL(3,1) NOT NULL,
        rulesPolicyComments NVARCHAR(200) NULL,
        clientVendorRelationScore DECIMAL(3,1) NOT NULL,
        clientVendorRelationComments NVARCHAR(200) NULL,
        timeManagementScore DECIMAL(3,1) NOT NULL,
        timeManagementComments NVARCHAR(200) NULL,
        dailyMeetingScore DECIMAL(3,1) NOT NULL,
        dailyMeetingComments NVARCHAR(200) NULL,
        personalityImprovementScore DECIMAL(3,1) NOT NULL,
        personalityImprovementComments NVARCHAR(200) NULL,
        totalMarks DECIMAL(5,1) NOT NULL,
        managerComments NVARCHAR(500) NULL,
        nextMonthGoals NVARCHAR(500) NULL,
        createdBy NVARCHAR(255) NOT NULL,
        createdAt DATETIME DEFAULT GETDATE()
      )
    END
  `;

  try {
    const pool = await poolPromise;
    await pool.request().query(createTableQuery);
    console.log("✅ Reviews table initialized");
  } catch (error) {
    console.error("❌ Error initializing reviews table:", error);
  }
}

// Call initializeTable
initializeTable();

// Export connection
module.exports = poolPromise;