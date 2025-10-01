const sql = require("mssql");
require("dotenv").config();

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

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then((pool) => {
    console.log('✅ Connected to MSSQL Employee Database');
    return pool;
  })
  .catch((err) => {
    console.error('❌ Employee Database Connection Failed:', err.message);
    throw new Error(`Database connection failed: ${err.message}`);
  });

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

async function initializeTable() {
  try {
    const pool = await poolPromise;
    const createTableQuery = `
      IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'employees')
      BEGIN
        CREATE TABLE employees (
          id INT IDENTITY(1,1) PRIMARY KEY,
          name NVARCHAR(255) NOT NULL,
          email NVARCHAR(255) NOT NULL UNIQUE,
          mobileNumber NVARCHAR(20) NOT NULL,
          reportingManager NVARCHAR(255),
          empId NVARCHAR(50) NOT NULL UNIQUE,
          joiningDate DATE NOT NULL,
          password NVARCHAR(255) NOT NULL,
          employeeType NVARCHAR(50) NOT NULL CHECK (employeeType IN ('Administrator', 'Manager', 'Regular', 'Contractor')),
          department NVARCHAR(100),
          jobTitle NVARCHAR(100),
          accessAllowed NVARCHAR(MAX),
          createdAt DATETIME DEFAULT GETDATE()
        );
        PRINT '✅ Employees table created';
      END
      ELSE
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE Name = N'accessAllowed' AND Object_ID = Object_ID(N'employees'))
        BEGIN
          ALTER TABLE employees ADD accessAllowed NVARCHAR(MAX);
          PRINT '✅ accessAllowed column added';
        END
        IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE Name = N'department' AND Object_ID = Object_ID(N'employees'))
        BEGIN
          ALTER TABLE employees ADD department NVARCHAR(100);
          PRINT '✅ department column added';
        END
        IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE Name = N'jobTitle' AND Object_ID = Object_ID(N'employees'))
        BEGIN
          ALTER TABLE employees ADD jobTitle NVARCHAR(100);
          PRINT '✅ jobTitle column added';
        END
        PRINT '✅ Employees table and columns already exist or updated';
      END
    `;

    await pool.request().query(createTableQuery);

    const insertDefaultAdminQuery = `
      IF NOT EXISTS (SELECT 1 FROM employees WHERE email = 'manoj@pragyavani.com')
      BEGIN
        INSERT INTO employees (name, email, mobileNumber, reportingManager, empId, joiningDate, password, employeeType, department, jobTitle, accessAllowed)
        VALUES ('Manoj', 'manoj@pragyavani.com', '9876543210', NULL, 'EMP0001', '2025-01-01', 'Manoj@2025', 'Administrator', 'Administration', 'Chief Administrator', @accessAllowed);
        PRINT '✅ Default admin user (manoj@pragyavani.com) inserted';
      END
      ELSE
      BEGIN
        UPDATE employees
        SET name = 'Manoj',
            mobileNumber = '9876543210',
            reportingManager = NULL,
            empId = 'EMP0001',
            joiningDate = '2025-01-01',
            password = 'Manoj@2025',
            employeeType = 'Administrator',
            department = 'Administration',
            jobTitle = 'Chief Administrator',
            accessAllowed = @accessAllowed
        WHERE email = 'manoj@pragyavani.com';
        PRINT '✅ Default admin user (manoj@pragyavani.com) updated';
      END
    `;

    await pool
      .request()
      .input("accessAllowed", sql.NVarChar(sql.MAX), JSON.stringify(fullAccessPermissions))
      .query(insertDefaultAdminQuery);
    console.log("✅ Employees table and default user initialization completed");
  } catch (error) {
    console.error("❌ Error initializing employees table or default user:", error.message);
    throw error;
  }
}

initializeTable().catch((err) => console.error("Initialization failed:", err));

module.exports = poolPromise;