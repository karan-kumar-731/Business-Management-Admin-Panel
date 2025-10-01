const express = require("express");
const bodyParser = require("body-parser");
const dotenv = require("dotenv");
const cors = require("cors");
const path = require("path");

dotenv.config();

const customerRoutes = require("./routes/customerRoutes");
const projectRoutes = require("./routes/projectRoutes");
const quotationRoutes = require("./routes/quotationRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const vendorRoutes = require("./routes/serviceRoute");
const paymentRequestRoutes = require("./routes/paymentRequestRoutes");
const preSaleRoutes = require("./routes/preSaleRoutes");
const projectExecutionRoutes = require("./routes/projectExecutionRoutes");
const taskAttendanceRoutes = require("./routes/taskAttendanceRoutes");
const reviewRoutes = require("./routes/reviewRoute");
const attendance = require("./routes/attendanceRoutes");
const invoiceRoutes = require("./routes/invoiceRoutes"); // Corrected to match filename invoiceRoutes.js

const app = express();
const PORT = process.env.PORT || 8005;

// Updated CORS configuration
app.use(cors({
  origin: ["https://admin.pragyacode.com", "http://localhost:3000", "http://localhost:8081", "http://192.168.1.95:80", "http://192.168.1.95:8081","http://122.176.222.220:8081"],
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"], 
  allowedHeaders: ["Content-Type", "Authorization", "User-Email"],
  credentials: true,
  preflightContinue: false,
  optionsSuccessStatus: 204
}));

// Handle preflight requests explicitly
app.options("*", cors());

app.use(express.json());
app.use(bodyParser.json());

// Serve static files from uploads directory
app.use("/uploads", express.static(path.join(__dirname, "Uploads")));

// Routes
app.use("/customer", customerRoutes);
app.use("/project", projectRoutes);
app.use("/quotation", quotationRoutes);
app.use("/employee", employeeRoutes);
app.use("/Vendor", vendorRoutes);
app.use("/payment", paymentRequestRoutes);
app.use("/presale", preSaleRoutes);
app.use("/project_execution", projectExecutionRoutes);
app.use("/api", taskAttendanceRoutes);
app.use("/reviewtask", reviewRoutes);
app.use("/api/attendance", attendance);
app.use("/invoice", invoiceRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Something went wrong!", error: err.message });
});

app.listen(PORT, () => {
  console.log(`✅ HTTP Server running on port ${PORT}`);
});

module.exports = app;