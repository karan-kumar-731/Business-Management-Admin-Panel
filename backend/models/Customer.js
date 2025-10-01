const sql = require("mssql");
require("dotenv").config();

// Database Config
const config = {
  user: process.env.DB_USER || "sa",
  password: process.env.DB_PASSWORD || "1234",
  server: process.env.DB_SERVER || "DESKTOP-LAPSF7O\\SQLEXPRESS",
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
    console.log("✅ Connected to MSSQL Database");
    return pool;
  })
  .catch((err) => {
    console.error("❌ Database Connection Failed: ", err);
    throw err;
  });

// Initialize Customers Table
async function initializeTable() {
  const createTableQuery = `
    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'customers')
    BEGIN
      CREATE TABLE customers (
        id INT IDENTITY(1,1) PRIMARY KEY,
        CustomerName NVARCHAR(255) NOT NULL,
        CustomerAddress NVARCHAR(255) NOT NULL,
        POCName NVARCHAR(255) NULL,
        ContactNo NVARCHAR(50) NOT NULL,
        EmailId NVARCHAR(255) NOT NULL, -- Required but no format validation
        GSTNumber NVARCHAR(15) NULL,
        CreatedBy NVARCHAR(255) NOT NULL,
        FormattedCustomerId AS ('PSC' + RIGHT('000' + CAST(id AS NVARCHAR(10)), 3)) PERSISTED
      )
    END
  `;

  try {
    const pool = await poolPromise;
    await pool.request().query(createTableQuery);
    console.log("✅ Customers table initialized");
  } catch (error) {
    console.error("❌ Error initializing table:", error);
    throw error;
  }
}

// Call initializeTable
initializeTable();

// Export connection
module.exports = poolPromise;