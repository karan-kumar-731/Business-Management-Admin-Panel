// models/PreSale.js
const sql = require("mssql");
require("dotenv").config();

// Database Config (same as Customer model)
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
    console.log("✅ Connected to MSSQL Database for PreSale");
    return pool;
  })
  .catch((err) => {
    console.error("❌ PreSale Database Connection Failed: ", err);
    throw err;
  });

// Initialize PreSale Table
async function initializeTable() {
  const createTableQuery = `
    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'presale_data')
    BEGIN
      CREATE TABLE presale_data (
        id INT IDENTITY(1,1) PRIMARY KEY,
        Source NVARCHAR(100),
        CompanyName NVARCHAR(255) NOT NULL,
        PersonName NVARCHAR(255) NOT NULL,
        MailId NVARCHAR(255) NOT NULL,
        MobileNumber NVARCHAR(50) NOT NULL,
        Designation NVARCHAR(100) NOT NULL,
        Location NVARCHAR(255) NOT NULL,
        DealIn NVARCHAR(255),
        RequirementDetails NVARCHAR(MAX),
        LastDiscussionDetails NVARCHAR(MAX),
        LastDiscussionByPS NVARCHAR(255),
        DiscussionDateTime DATETIME,
        PossibilityPercentage NVARCHAR(10),
        NextCallSchedule DATETIME,
        Status NVARCHAR(100),
        AssignedTo NVARCHAR(255) DEFAULT 'Unassigned',
        CreatedBy NVARCHAR(255) NOT NULL,
        FormattedPreSaleId AS ('PSS' + RIGHT('0000' + CAST(id AS NVARCHAR(10)), 4)) PERSISTED
      )
    END
  `;

  try {
    const pool = await poolPromise;
    await pool.request().query(createTableQuery);
    console.log("✅ PreSale table initialized");
  } catch (error) {
    console.error("❌ Error initializing PreSale table:", error);
  }
}

// Call initializeTable
initializeTable();

module.exports = poolPromise;