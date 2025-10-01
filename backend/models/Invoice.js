const sql = require("mssql");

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

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then((pool) => {
    console.log("Connected to MSSQL for Invoices");
    return pool;
  })
  .catch((err) => console.log("Database Connection Failed: ", err));

async function initializeTable() {
  const createTableQuery = `
    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'invoices')
    BEGIN
      CREATE TABLE invoices (
        id INT IDENTITY(1,1) PRIMARY KEY,
        invoiceNo NVARCHAR(255),
        invoiceDate NVARCHAR(255),
        customer NVARCHAR(255),
        shippingAddress NVARCHAR(255),
        email NVARCHAR(255),
        contact NVARCHAR(255),
        orderNo NVARCHAR(255),
        projectId NVARCHAR(255),
        boqNo NVARCHAR(255),
        materialDetails NVARCHAR(MAX),
        invoiceFormat NVARCHAR(50),
        terms NVARCHAR(MAX),
        items NVARCHAR(MAX),
        CreatedBy NVARCHAR(255) NULL
      )
    END
  `;
  try {
    const pool = await poolPromise;
    await pool.request().query(createTableQuery);
    console.log("Invoices table initialized");
  } catch (error) {
    console.error("Error initializing invoices table:", error);
  }
}

initializeTable();

module.exports = poolPromise;