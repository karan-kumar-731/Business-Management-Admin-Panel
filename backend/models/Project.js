const sql = require("mssql");

const config = {
  user: process.env.DB_USER || "sa",
  password: process.env.DB_PASSWORD || "1234",
  server: process.env.DB_SERVER || "DESKTOP-LAPSF7O\SQLEXPRESS",
  database: process.env.DB_NAME || "pragyavani",
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  },
  options: {
    encrypt: false,
    trustServerCertificate: true
  }
};

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then(pool => {
    console.log('Connected to MSSQL');
    return pool;
  })
  .catch(err => console.log('Database Connection Failed: ', err));

async function initializeTable() {
  const createTableQuery = `
    IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'projects')
    BEGIN
      CREATE TABLE projects (
        id INT IDENTITY(1,1) PRIMARY KEY,
        projectID NVARCHAR(255) UNIQUE NOT NULL,
        clientId NVARCHAR(255),
        quotationNo NVARCHAR(255),
        executorName NVARCHAR(255),
        status NVARCHAR(255),
        workDetails NVARCHAR(MAX),
        workAddress NVARCHAR(MAX),
        vendorCode NVARCHAR(255),
        vendorName NVARCHAR(255),
        contactNo NVARCHAR(255),
        budget NVARCHAR(255),
        budgetStatus NVARCHAR(255),
        createdBy NVARCHAR(255),
        startDate DATE,
        endDate DATE,
        pincode NVARCHAR(6)
      )
    END
    ELSE
    BEGIN
      IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'projects' AND COLUMN_NAME = 'projectID')
      BEGIN
        ALTER TABLE projects ADD projectID NVARCHAR(255) UNIQUE NOT NULL DEFAULT 'PID0500';
        WITH NumberedProjects AS (
          SELECT id, 
                 'PID' + RIGHT('0000' + CAST(ROW_NUMBER() OVER (ORDER BY id) + 499 AS NVARCHAR), 4) AS newProjectID
          FROM projects
          WHERE projectID IS NULL OR projectID NOT LIKE 'PID%'
        )
        UPDATE p
        SET projectID = np.newProjectID
        FROM projects p
        INNER JOIN NumberedProjects np ON p.id = np.id;
      END
      IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'projects' AND COLUMN_NAME = 'budgetStatus')
      BEGIN
        ALTER TABLE projects ADD budgetStatus NVARCHAR(255);
      END
      IF NOT EXISTS (SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'projects' AND COLUMN_NAME = 'createdBy')
      BEGIN
        ALTER TABLE projects ADD createdBy NVARCHAR(255);
      END
    END
  `;
  
  try {
    const pool = await poolPromise;
    await pool.request().query(createTableQuery);
    console.log("Projects table initialized");
  } catch (error) {
    console.error("Error initializing table:", error);
  }
}

initializeTable();

module.exports = poolPromise;